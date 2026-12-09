import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import CancelIcon from '@mui/icons-material/Cancel';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Ticket, TicketStatus } from '../../lib/chain/ticketTypes';
import TicketQrDialog from './TicketQrDialog';
import RefundButton from './RefundButton';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import { useWallet } from '../wallet/WalletProvider';

interface TicketCardProps {
  ticket: Ticket;
  onTransfer: (ticketId: number, contractAddress?: string | null) => void;
  onChanged?: () => void;
}

const STATUS: Record<number, { label: string; color: 'success' | 'default' | 'error' | 'warning'; band: string }> = {
  [TicketStatus.Unsold]: { label: 'Unsold', color: 'default', band: 'grey.500' },
  [TicketStatus.Sold]: { label: 'Valid', color: 'success', band: 'success.main' },
  [TicketStatus.Used]: { label: 'Used', color: 'default', band: 'grey.500' },
  [TicketStatus.Cancelled]: { label: 'Cancelled', color: 'error', band: 'error.main' },
  [TicketStatus.Refunded]: { label: 'Refunded', color: 'warning', band: 'warning.main' },
};

const TicketCard: React.FC<TicketCardProps> = ({ ticket, onTransfer, onChanged }) => {
  const { accessToken, user } = useAuth();
  const { isConnected } = useWallet();
  const [qrOpen, setQrOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const baseStatus = STATUS[ticket.status] ?? { label: 'Unknown', color: 'default' as const, band: 'grey.500' };
  const status =
    ticket.status === TicketStatus.Refunded && ticket.refundPending
      ? { ...baseStatus, label: 'Refund Pending' }
      : baseStatus;
  const active = ticket.status === TicketStatus.Sold;

  const handleFiatCancel = async () => {
    if (!accessToken) return;
    if (!window.confirm('Cancel this e-wallet ticket? Status will be marked Refund Pending (PHP sandbox, simulated).')) {
      return;
    }
    setCancelBusy(true);
    setCancelError(null);
    try {
      await apiRequest('/tickets/fiat-cancel', {
        method: 'POST',
        token: accessToken,
        body: { dbId: ticket.dbId, onchainTicketId: ticket.id },
      });
      onChanged?.();
    } catch (err: any) {
      setCancelError(err?.message || 'Could not cancel e-wallet ticket.');
    } finally {
      setCancelBusy(false);
    }
  };

  return (
    <Card sx={{ display: 'flex', opacity: active ? 1 : 0.78 }}>
      <Box sx={{ width: 10, flexShrink: 0, bgcolor: status.band }} />
      <Box sx={{ p: 2.5, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
          <Typography variant="h6" sx={{ lineHeight: 1.25 }}>
            {ticket.eventName ?? `Ticket #${ticket.id}`}
          </Typography>
          <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
            {ticket.seatLabel && <Chip size="small" variant="outlined" label={`Seat ${ticket.seatLabel}`} />}
            <Chip size="small" color={status.color} label={status.label} />
          </Box>
        </Box>
        {ticket.sessionDate && (
          <Typography variant="body2" color="text.secondary">
            {ticket.sessionDate}
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary">
          Ticket #{ticket.id}
        </Typography>

        {cancelError && (
          <Alert severity="error" onClose={() => setCancelError(null)} sx={{ py: 0.5 }}>
            {cancelError}
          </Alert>
        )}

        <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
          {active && (
            <Button size="small" variant="contained" startIcon={<QrCode2Icon />} onClick={() => setQrOpen(true)}>
              Show QR
            </Button>
          )}
          <Button size="small" variant="outlined" startIcon={<ReceiptLongIcon />} onClick={() => setReceiptOpen(true)}>
            Receipt
          </Button>
          {active && isConnected && (
            <>
              <Button size="small" variant="outlined" startIcon={<SwapHorizIcon />} onClick={() => onTransfer(ticket.id, ticket.contractAddress)}>
                Transfer
              </Button>
              <RefundButton ticketId={ticket.id} status={ticket.status} contractAddress={ticket.contractAddress} />
            </>
          )}
          {active && !isConnected && (
            <Button
              size="small"
              variant="outlined"
              color="warning"
              startIcon={<CancelIcon />}
              disabled={cancelBusy}
              onClick={handleFiatCancel}
            >
              {cancelBusy ? 'Cancelling…' : 'Cancel (PHP Sandbox)'}
            </Button>
          )}
        </Box>
      </Box>

      <TicketQrDialog open={qrOpen} onClose={() => setQrOpen(false)} ticketId={ticket.id} eventName={ticket.eventName} />

      <Dialog open={receiptOpen} onClose={() => setReceiptOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Official Digital Ticket Receipt</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            <Box>
              <Typography variant="caption" color="text.secondary">EVENT</Typography>
              <Typography variant="subtitle1" fontWeight={700}>{ticket.eventName ?? 'Progressive Music Philippines'}</Typography>
            </Box>
            {ticket.sessionDate && (
              <Box>
                <Typography variant="caption" color="text.secondary">DATE & TIME</Typography>
                <Typography variant="body2">{ticket.sessionDate}</Typography>
              </Box>
            )}
            <Stack direction="row" justifyContent="space-between">
              <Box>
                <Typography variant="caption" color="text.secondary">TICKET ID</Typography>
                <Typography variant="body2" fontWeight={700}>#{ticket.id}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">SEAT</Typography>
                <Typography variant="body2" fontWeight={700}>{ticket.seatLabel ?? 'General'}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">STATUS</Typography>
                <Typography variant="body2" fontWeight={700}>{status.label}</Typography>
              </Box>
            </Stack>
            <Divider />
            <Box>
              <Typography variant="caption" color="text.secondary">REGISTERED HOLDER</Typography>
              <Typography variant="body2">{user?.email ?? 'Verified Account'}</Typography>
            </Box>
            {ticket.purchaseTx && (
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">
                  SEPOLIA BLOCKCHAIN TX HASH
                </Typography>
                <Typography variant="caption" sx={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>
                  {ticket.purchaseTx}
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Link
                    href={`https://sepolia.etherscan.io/tx/${ticket.purchaseTx}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="hover"
                    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: '0.8rem', fontWeight: 600 }}
                  >
                    Verify on Sepolia Etherscan <OpenInNewIcon sx={{ fontSize: 14 }} />
                  </Link>
                </Box>
              </Box>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => window.print()}>Print / Save</Button>
          <Button variant="contained" color="secondary" onClick={() => setReceiptOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default TicketCard;
