const express = require('express');
const cors = require('cors');
require('dotenv').config();
const contract = require('./contracts');
const { getEventContract } = require('./relayerContract');
const { enqueueRelayer } = require('./relayerQueue');
const supabase = require('./supabaseClient');
const authRoutes = require('./routes/auth');
const slotRoutes = require('./routes/slots');
const eventRoutes = require('./routes/events');
const ticketRoutes = require('./routes/tickets');
const dashboardRoutes = require('./routes/dashboard');
const reportRoutes = require('./routes/reports');
const notificationRoutes = require('./routes/notifications');
const { notify } = require('./notify');
const { clearSeatMapCache } = require('./seatMapCache');
const { startReminderJob } = require('./reminders');
const { requireAuth, requireRole } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Any request that changes data (purchase, cancel, transfer, check-in) clears the seat-map cache,
// so the next seat map shows the new situation right away.
app.use((req, res, next) => {
  if (req.method !== 'GET') res.on('finish', clearSeatMapCache);
  next();
});
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api', slotRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Blockchain Ticketing System API is running!' });
});

app.get('/api/contract-info', async (req, res) => {
  try {
    const organizer = await contract.organizer();
    const eventName = await contract.eventName();
    res.json({ organizer, eventName, contractAddress: process.env.CONTRACT_ADDRESS });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Organizer/admin only: issue tickets on-chain for an event
app.post('/api/events/:eventId/issue-tickets', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  const { eventId } = req.params;
  const { count, tier } = req.body;

  if (!count || ![0, 1, 2].includes(Number(tier))) {
    return res.status(400).json({ error: 'count and tier (0, 1 or 2) are required' });
  }

  try {
    // Confirm the event exists
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, name')
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Call the smart contract to issue tickets on-chain
    const tx = await contract.issueTickets(Number(tier), count);
    const receipt = await tx.wait();

    res.json({
      message: `${count} tickets issued on-chain for "${event.name}"`,
      txHash: tx.hash,
      blockNumber: receipt.blockNumber,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// 2. Check-in endpoint - staff/admin only, marks a ticket 'used'
app.post('/api/tickets/check-in', requireAuth, requireRole('staff', 'admin'), async (req, res) => {
  const { qrCode } = req.body;

  if (!qrCode) {
    return res.status(400).json({ error: 'qrCode is required' });
  }

  try {
        const { data: ticket, error: findError } = await supabase
      .from('tickets')
      .select('*')
      .eq('qr_code', qrCode)
      .single();

    if (findError || !ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Block entry if the event was cancelled
    const { data: evRow } = await supabase
      .from('events').select('name, cancelled_at, contract_address').eq('id', ticket.event_id).maybeSingle();
    if (evRow?.cancelled_at) {
      return res.status(409).json({ error: 'This event was cancelled. Entry is not allowed.' });
    }

    if (ticket.status === 'used') {
      return res.status(409).json({ error: 'Ticket already checked in' });
    }
    if (ticket.status !== 'sold') {
      return res.status(409).json({ error: `Ticket is not valid for check-in (status: ${ticket.status})` });
    }

    // Only flip sold -> used. If two scans race, exactly one of them updates a row.
    const checkedInAt = new Date().toISOString();
    const { error: updateError, count } = await supabase
      .from('tickets')
      .update({ status: 'used', checked_in_at: checkedInAt }, { count: 'exact' })
      .eq('id', ticket.id)
      .eq('status', 'sold');

    if (updateError) throw updateError;
    if (!count) {
      return res.status(409).json({ error: 'Ticket already checked in' });
    }
    const updated = { ...ticket, status: 'used', checked_in_at: checkedInAt };

    // Tell the ticket holder they were checked in (fire-and-forget, never blocks the scan)
    notify(ticket.owner_id, {
      type: 'check_in',
      title: 'Checked in',
      message: `Ticket #${ticket.onchain_ticket_id} was scanned at the gate. Enjoy the show!`,
    });

    // Mirror the check-in on the blockchain (best effort, in the background so the gate scan stays fast)
    // Uses the contract of THIS ticket's event (not only the default one) and the relayer queue.
    enqueueRelayer(async () => {
      const tx = await getEventContract(evRow?.contract_address).validateTicket(updated.onchain_ticket_id);
      return tx.wait();
    })
      .then(() => console.log(`Ticket ${updated.onchain_ticket_id} marked Used on-chain`))
      .catch((err) => console.error('On-chain validateTicket failed:', err.reason || err.message));

    // Show staff who the ticket belongs to, so they can match the person at the gate.
    const { data: holderRow } = await supabase
      .from('users').select('full_name').eq('id', ticket.owner_id).maybeSingle();

    res.json({
      message: 'Ticket checked in successfully!',
      ticket: updated,
      holder: {
        name: holderRow?.full_name ?? null,
        seatLabel: ticket.seat_label ?? null,
        eventName: evRow?.name ?? null,
      },
    });
  } catch (error) {
    console.error('[POST /tickets/check-in]', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startReminderJob();
});
