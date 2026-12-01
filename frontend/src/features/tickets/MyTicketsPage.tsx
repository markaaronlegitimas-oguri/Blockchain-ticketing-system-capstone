import React, { useState } from 'react';
import { Alert, Box, Skeleton, Typography } from '@mui/material';
import TicketCard from './TicketCard';
import TransferDialog from './TransferDialog';
import { useMyTickets } from './useMyTickets';
import { useAuth } from '../auth/AuthContext';
import { useWallet } from '../wallet/WalletProvider';
import { syncTransfer } from '../../lib/chain/syncTransfer';
import { TicketStatus } from '../../lib/chain/ticketTypes';

const MyTicketsPage: React.FC = () => {
  const { contract } = useWallet();
  const { accessToken, isAuthenticated } = useAuth();
  const { tickets, loading, error, refresh } = useMyTickets();

  const [transferId, setTransferId] = useState<number | null>(null);
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const closeTransfer = () => {
    setTransferId(null);
    setTransferError(null);
  };

  const confirmTransfer = async (recipient: string) => {
    if (!contract || transferId === null) {
      setTransferError('Connect your MetaMask wallet on Sepolia to transfer an on-chain ticket.');
      return;
    }
    const ticket = tickets.find((t) => t.id === transferId);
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h4">My tickets</Typography>
        <Typography color="text.secondary">
          Your purchased tickets (via GCash, Maya, QRPh, or MetaMask) and one-time entry QR codes.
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

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 3 }}>
        {tickets.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} onTransfer={setTransferId} />
        ))}
      </Box>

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
