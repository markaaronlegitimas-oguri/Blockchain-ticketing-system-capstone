import React, { useMemo, useState } from 'react';
import { Alert, Box, Chip, Divider, Skeleton, Stack, Typography } from '@mui/material';
import TicketCard from './TicketCard';
import TransferDialog from './TransferDialog';
import { useMyTickets } from './useMyTickets';
import { useAuth } from '../auth/AuthContext';
import { useWallet } from '../wallet/WalletProvider';
import { syncTransfer } from '../../lib/chain/syncTransfer';
import { TicketStatus } from '../../lib/chain/ticketTypes';

const TIER_SECTIONS: { tier: number; label: string; accent: string; textColor: string }[] = [
  { tier: 2, label: 'VIP Tickets', accent: '#ffb300', textColor: '#111' },
  { tier: 1, label: 'Premium Tickets', accent: '#ab47bc', textColor: '#fff' },
  { tier: 0, label: 'General Admission Tickets', accent: '#26c6da', textColor: '#fff' },
];

const MyTicketsPage: React.FC = () => {
  const { getContract } = useWallet();
  const { accessToken, isAuthenticated } = useAuth();
  const { tickets, loading, error, refresh } = useMyTickets();

  const [transferId, setTransferId] = useState<number | null>(null);
  const [transferAddr, setTransferAddr] = useState<string | null>(null);
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const groupedByTier = useMemo(() => {
    return TIER_SECTIONS.map((sec) => {
      const items = tickets.filter((t) => {
        if (t.tier !== null && t.tier !== undefined) return Number(t.tier) === sec.tier;
        const lbl = (t.seatLabel || '').toUpperCase();
        if (sec.tier === 2) return lbl.startsWith('VIP');
        if (sec.tier === 1) return lbl.startsWith('PRE');
        return lbl.startsWith('GEN') || !lbl;
      });
      return { ...sec, items };
    }).filter((sec) => sec.items.length > 0);
  }, [tickets]);

  const closeTransfer = () => {
    setTransferId(null);
    setTransferAddr(null);
    setTransferError(null);
  };

  const confirmTransfer = async (recipient: string) => {
    const contract = getContract(transferAddr);
    if (!contract || transferId === null) {
      setTransferError('Connect your MetaMask wallet on Sepolia to transfer an on-chain ticket.');
      return;
    }
    const ticket = tickets.find(
      (t) => t.id === transferId && (t.contractAddress ?? null) === (transferAddr ?? null)
    );
    if (ticket?.status !== TicketStatus.Sold) {
      setTransferError('Only valid, unused tickets can be transferred.');
      return;
    }

    setTransferBusy(true);
    setTransferError(null);
    try {
      const tx = await contract.transferTicket(transferId, recipient);
      await tx.wait();

      if (accessToken) {
        try {
          await syncTransfer(tx.hash, accessToken);
        } catch (e) {
          console.warn('Ownership sync failed:', e);
        }
      }

      setNotice(`Ticket #${transferId} was transferred.`);
      closeTransfer();
      refresh();
    } catch (e: any) {
      setTransferError(e?.reason || e?.message || 'The transfer failed.');
    } finally {
      setTransferBusy(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Typography variant="h4">My tickets</Typography>
        <Alert severity="info">Please log in to view your purchased tickets and QR codes.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
      <Box>
        <Typography variant="h4" fontWeight={800}>
          My tickets
        </Typography>
        <Typography color="text.secondary">
          Your purchased tickets (via GCash, Maya, QRPh, or MetaMask) grouped by ticket tier.
        </Typography>
      </Box>

      {notice && (
        <Alert severity="success" onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error && <Alert severity="error">{error}</Alert>}

      {loading && <Skeleton variant="rounded" height={160} />}

      {!loading && !error && tickets.length === 0 && (
        <Alert severity="info">You do not own any tickets yet. Buy one from the Events page.</Alert>
      )}

      {!loading &&
        !error &&
        groupedByTier.map((section, idx) => (
          <Box key={section.tier} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {idx > 0 && <Divider sx={{ mb: 1 }} />}
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Chip
                size="small"
                label={section.label}
                sx={{
                  bgcolor: section.accent,
                  color: section.textColor,
                  fontWeight: 800,
                  letterSpacing: 0.5,
                }}
              />
              <Typography variant="body2" color="text.secondary" fontWeight={600}>
                {section.items.length} {section.items.length === 1 ? 'ticket' : 'tickets'}
              </Typography>
            </Stack>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 3 }}>
              {section.items.map((ticket, i) => (
                <TicketCard
                  key={`${ticket.id}-${ticket.seatLabel ?? i}`}
                  ticket={ticket}
                  onTransfer={(id, addr) => {
                    setTransferId(id);
                    setTransferAddr(addr ?? null);
                  }}
                  onChanged={refresh}
                />
              ))}
            </Box>
          </Box>
        ))}

      <TransferDialog
        open={transferId !== null}
        ticketId={transferId}
        busy={transferBusy}
        error={transferError}
        onClose={closeTransfer}
        onConfirm={confirmTransfer}
      />
    </Box>
  );
};

export default MyTicketsPage;