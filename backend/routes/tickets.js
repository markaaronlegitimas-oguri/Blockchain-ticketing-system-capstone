// routes/tickets.js
// Verifies an on-chain purchase and records it in Supabase.

const express = require('express');
const { ethers } = require('ethers');
const supabase = require('../supabaseClient');
const { requireAuth, requireRole } = require('../middleware/auth');
const contractArtifact = require('../EventTicket.json');
const { notify } = require('../notify');

const router = express.Router();

const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
const iface = new ethers.Interface(contractArtifact.abi);

const sameAddress = (a, b) =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase();

// POST /api/tickets/verify-purchase
router.post('/verify-purchase', requireAuth, async (req, res) => {
  const { txHash, bookingId } = req.body;
  const userId = req.user.id;

  if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return res.status(400).json({ error: 'A valid txHash is required' });
  }
  if (!bookingId) {
    return res.status(400).json({ error: 'bookingId is required' });
  }

  try {
    const { data: userRow, error: userError } = await supabase
      .from('users')
      .select('wallet_address')
      .eq('id', userId)
      .single();
    if (userError || !userRow?.wallet_address) {
      return res.status(400).json({ error: 'No wallet linked to this account. Connect your wallet first.' });
    }

    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, user_id, slot_id, status, expires_at')
      .eq('id', bookingId)
      .single();
    if (bookingError || !booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.user_id !== userId) {
      return res.status(403).json({ error: 'This booking does not belong to you' });
    }

    const { data: slot, error: slotError } = await supabase
      .from('slots')
      .select('id, session_id, tier')
      .eq('id', booking.slot_id)
      .single();
    if (slotError || !slot) throw slotError || new Error('Slot not found');

    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, event_id')
      .eq('id', slot.session_id)
      .single();
    if (sessionError || !session) throw sessionError || new Error('Session not found');

    const { data: evRow } = await supabase
      .from('events').select('contract_address').eq('id', session.event_id).single();
    const targetContract = evRow?.contract_address || CONTRACT_ADDRESS;

    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return res.status(404).json({ error: 'Transaction not found or not yet mined. Try again shortly.' });
    }
    if (receipt.status !== 1) {
      return res.status(400).json({ error: 'Transaction failed on-chain' });
    }

    let purchased = null;
    for (const log of receipt.logs) {
      if (!sameAddress(log.address, targetContract)) continue;
      try {
        const parsed = iface.parseLog({ topics: [...log.topics], data: log.data });
        if (parsed && parsed.name === 'TicketPurchased') {
          purchased = parsed;
          break;
        }
      } catch (_) {}
    }
    if (!purchased) {
      return res.status(400).json({ error: 'No TicketPurchased event in this transaction' });
    }

    const onchainTicketId = Number(purchased.args.ticketId);
    const buyer = purchased.args.buyer;

    const chainTicket = await new ethers.Contract(targetContract, contractArtifact.abi, provider)
      .getTicket(onchainTicketId);
    const ticketTier = Number(chainTicket.tier);
    const ticketSeat = Number(chainTicket.seat);
    if (slot.tier !== null && slot.tier !== undefined && ticketTier !== slot.tier) {
      return res.status(400).json({ error: 'The purchased ticket does not match the reserved tier' });
    }
    const seatLabel = `${['GEN', 'PRE', 'VIP'][ticketTier]}-${String(ticketSeat).padStart(2, '0')}`;

    if (!sameAddress(buyer, userRow.wallet_address)) {
      return res.status(403).json({ error: 'The buyer wallet does not match your linked wallet' });
    }

    const { data: existing } = await supabase
      .from('tickets')
      .select('*')
      .eq('event_id', session.event_id)
      .eq('onchain_ticket_id', onchainTicketId)
      .maybeSingle();

    if (existing) {
      if (existing.owner_id === userId) {
        return res.json({ message: 'Ticket already recorded', ticket: existing });
      }
      return res.status(409).json({ error: 'This on-chain ticket is already recorded for another user' });
    }

    if (booking.status !== 'pending') {
      return res.status(409).json({ error: `Booking is already ${booking.status}` });
    }
    if (new Date(booking.expires_at) < new Date()) {
      return res.status(409).json({ error: 'Booking expired before the purchase was verified' });
    }

    const qrCode = `TICKET-${onchainTicketId}-${userId}-${Date.now()}`;
    const { data: ticket, error: insertError } = await supabase
      .from('tickets')
      .insert({
        onchain_ticket_id: onchainTicketId,
        event_id: session.event_id,
        session_id: session.id,
        owner_id: userId,
        status: 'sold',
        qr_code: qrCode,
        purchase_tx: txHash,
        tier: ticketTier,
        seat: ticketSeat,
        seat_label: seatLabel,
      })
      .select()
      .single();

    if (insertError) {
      if (insertError.code === '23505') {
        return res.status(409).json({ error: 'This ticket was already recorded' });
      }
      throw insertError;
    }

    const { data: eventRow } = await supabase
      .from('events').select('name').eq('id', session.event_id).maybeSingle();
    notify(userId, {
      type: 'ticket_confirmation',
      title: 'Ticket confirmed',
      message: `Your ticket #${onchainTicketId} for ${eventRow?.name ?? 'the event'} is confirmed. Open My Tickets to show your entry QR.`,
    });

    res.status(201).json({ message: 'Purchase verified', ticket });
  } catch (error) {
    console.error('[POST /verify-purchase]', error.message);
    res.status(500).json({ error: error.message });
  }
});
// POST /api/tickets/fiat-purchase
router.post('/fiat-purchase', requireAuth, async (req, res) => {
  const { bookingId, paymentMethod, referenceNo, preferredTicketId } = req.body || {};
  const userId = req.user.id;

  if (!bookingId) {
    return res.status(400).json({ error: 'bookingId is required' });
  }
  if (!['gcash', 'maya', 'qrph'].includes(String(paymentMethod).toLowerCase())) {
    return res.status(400).json({ error: 'Invalid payment method. Choose GCash, Maya, or QRPh.' });
  }
  if (!process.env.SEPOLIA_PRIVATE_KEY) {
    return res.status(500).json({ error: 'Relayer wallet is not configured on the server.' });
  }

  try {
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, user_id, slot_id, status, expires_at')
      .eq('id', bookingId)
      .single();
    if (bookingError || !booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.user_id !== userId) return res.status(403).json({ error: 'This booking does not belong to you' });
    if (booking.status !== 'pending') return res.status(409).json({ error: `Booking is already ${booking.status}` });
    if (new Date(booking.expires_at) < new Date()) return res.status(409).json({ error: 'Booking expired' });

    const { data: slot, error: slotError } = await supabase
      .from('slots')
      .select('id, session_id, tier')
      .eq('id', booking.slot_id)
      .single();
    if (slotError || !slot) throw slotError || new Error('Slot not found');

    const { data: session, error: sessionError } = await supabase
      .from('sessions')
      .select('id, event_id')
      .eq('id', slot.session_id)
      .single();
    if (sessionError || !session) throw sessionError || new Error('Session not found');

    const { data: evRow } = await supabase
      .from('events').select('contract_address').eq('id', session.event_id).single();
    const targetContract = evRow?.contract_address || CONTRACT_ADDRESS;

    const relayer = new ethers.Wallet(process.env.SEPOLIA_PRIVATE_KEY, provider);
    const chainWithSigner = new ethers.Contract(targetContract, contractArtifact.abi, relayer);
    const allTickets = await chainWithSigner.getAllTickets();

    let availableTicket = null;
    if (preferredTicketId !== undefined && preferredTicketId !== null) {
      availableTicket = allTickets.find(
        (t) =>
          Number(t.id) === Number(preferredTicketId) &&
          Number(t.status) === 0 &&
          Number(t.tier) === Number(slot.tier)
      );
      if (!availableTicket) {
        return res.status(409).json({ error: 'The selected seat is no longer available. Please choose another seat.' });
      }
    } else {
      availableTicket = allTickets.find(
        (t) => Number(t.status) === 0 && Number(t.tier) === Number(slot.tier)
      );
    }

    if (!availableTicket) {
      return res.status(409).json({ error: 'No available seats remaining in this tier.' });
    }

    const onchainTicketId = Number(availableTicket.id);
    const ticketTier = Number(availableTicket.tier);
    const ticketSeat = Number(availableTicket.seat);
    const tierPrices = await chainWithSigner.getTierPrices();
    const priceWei = tierPrices[ticketTier];

    const tx = await chainWithSigner.purchaseTicket(onchainTicketId, { value: priceWei });
    const receipt = await tx.wait();
    const txHash = receipt.hash;

    const seatLabel = `${['GEN', 'PRE', 'VIP'][ticketTier]}-${String(ticketSeat).padStart(2, '0')}`;
    const qrCode = `TICKET-${onchainTicketId}-${userId}-${Date.now()}`;

    const { data: ticket, error: insertError } = await supabase
      .from('tickets')
      .insert({
        onchain_ticket_id: onchainTicketId,
        event_id: session.event_id,
        session_id: session.id,
        owner_id: userId,
        status: 'sold',
        qr_code: qrCode,
        purchase_tx: txHash,
        tier: ticketTier,
        seat: ticketSeat,
        seat_label: seatLabel,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    const { data: eventRow } = await supabase
      .from('events').select('name').eq('id', session.event_id).maybeSingle();
    const methodLabel = String(paymentMethod).toUpperCase();
    notify(userId, {
      type: 'ticket_confirmation',
      title: `Ticket confirmed (${methodLabel})`,
      message: `Your ${methodLabel} payment (Ref: ${referenceNo || 'SANDBOX'}) is confirmed! Ticket #${onchainTicketId} (${seatLabel}) for ${eventRow?.name ?? 'the event'} is ready in My Tickets.`,
    });

    res.status(201).json({ message: 'Fiat purchase verified & minted on-chain', ticket, txHash });
  } catch (error) {
    console.error('[POST /fiat-purchase]', error.message);
    res.status(500).json({ error: error.reason || error.message || 'Fiat checkout failed' });
  }
});

// POST /api/tickets/sync-transfer
router.post('/sync-transfer', requireAuth, async (req, res) => {
  try {
    const { txHash } = req.body || {};
    if (!/^0x[0-9a-fA-F]{64}$/.test(txHash || '')) {
      return res.status(400).json({ error: 'A valid txHash is required' });
    }

    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return res.status(404).json({ error: 'Transaction not found yet, retry in a few seconds' });
    }
    if (receipt.status !== 1) {
      return res.status(400).json({ error: 'Transaction failed on-chain' });
    }

    let parsed = null;
    let matchedAddr = null;
    for (const log of receipt.logs) {
      try {
        const p = iface.parseLog({ topics: [...log.topics], data: log.data });
        if (p && p.name === 'TicketTransferred') {
          parsed = p;
          matchedAddr = log.address;
          break;
        }
      } catch (_) {}
    }
    if (!parsed) {
      return res.status(400).json({ error: 'No TicketTransferred event found' });
    }

    const pick = (name, idx) => {
      try { return parsed.args.getValue(name); } catch (_) { return parsed.args[idx]; }
    };
    const onchainTicketId = pick('ticketId', 0).toString();
    const newOwnerWallet = pick('to', 2);

    const { data: ev } = await supabase
      .from('events').select('id')
      .ilike('contract_address', matchedAddr).maybeSingle();
    if (!ev) {
      return res.status(500).json({ error: 'Event contract not found' });
    }

    const { data: ticket } = await supabase
      .from('tickets').select('id, owner_id, last_transfer_block')
      .eq('event_id', ev.id).eq('onchain_ticket_id', onchainTicketId).maybeSingle();
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found in database' });
    }

    if (ticket.last_transfer_block && receipt.blockNumber <= Number(ticket.last_transfer_block)) {
      return res.json({ synced: true, note: 'Already up to date' });
    }

    const { data: newUser } = await supabase
      .from('users').select('id')
      .ilike('wallet_address', newOwnerWallet).maybeSingle();
    if (!newUser) {
      return res.status(202).json({
        synced: false,
        reason: 'Recipient wallet is not linked to an account yet.',
      });
    }

    const newQr = `TICKET-${onchainTicketId}-${newUser.id}-${Date.now()}`;
    const { error: updErr } = await supabase
      .from('tickets')
      .update({
        owner_id: newUser.id,
        qr_code: newQr,
        last_transfer_tx: txHash,
        last_transfer_block: receipt.blockNumber,
      })
      .eq('id', ticket.id);
    if (updErr) throw updErr;

    notify(newUser.id, {
      type: 'transfer',
      title: 'Ticket received',
      message: `Ticket #${onchainTicketId} was transferred to you. It is now in My Tickets.`,
    });
    notify(ticket.owner_id, {
      type: 'transfer',
      title: 'Ticket transferred',
      message: `Ticket #${onchainTicketId} was transferred to another account.`,
    });

    return res.json({ synced: true, ticketId: ticket.id, newOwnerId: newUser.id });
  } catch (err) {
    console.error('sync-transfer error:', err);
    return res.status(500).json({ error: 'Failed to sync transfer' });
  }
});
// GET /api/tickets/my-tickets
router.get('/my-tickets', requireAuth, async (req, res) => {
  const userId = req.user.id;

  try {
    const { data: activeEvents } = await supabase
      .from('events')
      .select('id')
      .is('cancelled_at', null);
    const activeIds = (activeEvents || []).map((e) => e.id);

    let query = supabase
      .from('tickets')
      .select(`
        id,
        onchain_ticket_id,
        seat_label,
        tier,
        status,
        sessions ( session_name, starts_at, events ( name ) )
      `)
      .eq('owner_id', userId)
      .order('created_at', { ascending: false });

    if (activeIds.length > 0) {
      query = query.in('event_id', activeIds);
    }

    const { data, error } = await query;
    if (error) throw error;

    const tickets = (data || []).map((row) => ({
      dbId: row.id,
      onchainTicketId: row.onchain_ticket_id,
      eventName: row.sessions?.events?.name ?? null,
      sessionDate: row.sessions?.starts_at ?? null,
      seatLabel: row.seat_label ?? null,
      tier: row.tier ?? null,
      status: row.status ?? 'sold',
    }));

    res.json({ tickets });
  } catch (error) {
    console.error('[GET /my-tickets]', error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/tickets/my-tickets/:onchainTicketId/qr
const QRCode = require('qrcode');
router.get('/my-tickets/:onchainTicketId/qr', requireAuth, async (req, res) => {
  try {
    const { data: activeEvents } = await supabase
      .from('events')
      .select('id')
      .is('cancelled_at', null);
    const activeIds = (activeEvents || []).map((e) => e.id);

    let query = supabase
      .from('tickets')
      .select('qr_code, status')
      .eq('onchain_ticket_id', req.params.onchainTicketId)
      .eq('owner_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(1);

    if (activeIds.length > 0) {
      query = query.in('event_id', activeIds);
    }

    const { data: rows, error } = await query;
    if (error) throw error;
    const ticket = rows?.[0];

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found for your account' });
    }

    const qrImage = await QRCode.toDataURL(ticket.qr_code, { width: 320, margin: 2 });
    res.json({ qrImage, qrCode: ticket.qr_code, status: ticket.status });
  } catch (error) {
    console.error('[GET /my-tickets/:id/qr]', error.message);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/tickets/sync-refund
router.post('/sync-refund', requireAuth, async (req, res) => {
  try {
    const { txHash } = req.body || {};
    if (!/^0x[0-9a-fA-F]{64}$/.test(txHash || '')) {
      return res.status(400).json({ error: 'A valid txHash is required' });
    }
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return res.status(404).json({ error: 'Transaction not found yet, retry in a few seconds' });
    }
    if (receipt.status !== 1) {
      return res.status(400).json({ error: 'Transaction failed on-chain' });
    }

    let parsed = null;
    let matchedAddr = null;
    for (const log of receipt.logs) {
      try {
        const p = iface.parseLog({ topics: [...log.topics], data: log.data });
        if (p && p.name === 'TicketCancelled') {
          parsed = p;
          matchedAddr = log.address;
          break;
        }
      } catch (_) {}
    }
    if (!parsed) {
      return res.status(400).json({ error: 'No refund event in this transaction' });
    }
    const onchainTicketId = Number(parsed.args[0]);
    const ownerWallet = parsed.args[1];
    const refundAmount = parsed.args[2];

    const { data: me } = await supabase
      .from('users').select('wallet_address').eq('id', req.user.id).single();
    if (!sameAddress(me?.wallet_address, ownerWallet)) {
      return res.status(403).json({ error: 'This refund was not paid to your linked wallet' });
    }

    const chain = new ethers.Contract(matchedAddr, contractArtifact.abi, provider);
    const onchain = await chain.getTicket(onchainTicketId);
    const code = Number(onchain.status);
    const dbStatus = code === 4 ? 'refunded' : code === 3 ? 'cancelled' : null;
    if (!dbStatus) {
      return res.status(400).json({ error: 'Ticket is not refunded on-chain' });
    }

    const { data: ev } = await supabase
      .from('events').select('id')
      .ilike('contract_address', matchedAddr).maybeSingle();
    if (!ev) return res.status(500).json({ error: 'Event contract not found' });

    const { data: ticket } = await supabase
      .from('tickets').select('id, owner_id, status')
      .eq('event_id', ev.id).eq('onchain_ticket_id', onchainTicketId).maybeSingle();
    if (!ticket) return res.status(404).json({ error: 'Ticket not found in database' });
    if (ticket.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'This ticket does not belong to you' });
    }
    if (ticket.status === dbStatus) {
      return res.json({ synced: true, note: 'Already up to date' });
    }

    const { error: updErr } = await supabase
      .from('tickets').update({ status: dbStatus }).eq('id', ticket.id);
    if (updErr) throw updErr;

    notify(req.user.id, {
      type: 'refund',
      title: dbStatus === 'refunded' ? 'Refund received' : 'Ticket cancelled',
      message: `Ticket #${onchainTicketId} was ${dbStatus}. ${ethers.formatEther(refundAmount)} ETH was returned to your wallet.`,
    });

    res.json({ synced: true, status: dbStatus });
  } catch (err) {
    console.error('[POST /sync-refund]', err.message);
    res.status(500).json({ error: 'Failed to sync refund' });
  }
});

// POST /api/tickets/sync-event-cancel
router.post('/sync-event-cancel', requireAuth, requireRole('organizer', 'admin'), async (req, res) => {
  try {
    const { txHash } = req.body || {};
    if (!/^0x[0-9a-fA-F]{64}$/.test(txHash || '')) {
      return res.status(400).json({ error: 'A valid txHash is required' });
    }
    const receipt = await provider.getTransactionReceipt(txHash);
    if (!receipt) {
      return res.status(404).json({ error: 'Transaction not found yet, retry in a few seconds' });
    }
    if (receipt.status !== 1) {
      return res.status(400).json({ error: 'Transaction failed on-chain' });
    }

    let matchedAddr = null;
    for (const log of receipt.logs) {
      try {
        const p = iface.parseLog({ topics: [...log.topics], data: log.data });
        if (p && p.name === 'EventCancelledAndRefunded') {
          matchedAddr = log.address;
          break;
        }
      } catch (_) {}
    }
    if (!matchedAddr) {
      return res.status(400).json({ error: 'No event cancellation in this transaction' });
    }

    const { data: ev } = await supabase
      .from('events').select('id, name, cancelled_at')
      .ilike('contract_address', matchedAddr).maybeSingle();
    if (!ev) return res.status(500).json({ error: 'Event contract not found' });
    if (ev.cancelled_at) return res.json({ synced: true, note: 'Already marked as cancelled' });

    const { error: updErr } = await supabase
      .from('events').update({ cancelled_at: new Date().toISOString() }).eq('id', ev.id);
    if (updErr) throw updErr;

    const { data: holders } = await supabase
      .from('tickets').select('owner_id, onchain_ticket_id')
      .eq('event_id', ev.id).eq('status', 'sold');
    for (const h of holders || []) {
      notify(h.owner_id, {
        type: 'event_cancelled',
        title: 'Event cancelled',
        message: `${ev.name} was cancelled. Open My Tickets and claim your refund for ticket #${h.onchain_ticket_id}.`,
      });
    }
    res.json({ synced: true, notified: (holders || []).length });
  } catch (err) {
    console.error('[POST /sync-event-cancel]', err.message);
    res.status(500).json({ error: 'Failed to sync event cancellation' });
  }
});

module.exports = router;
