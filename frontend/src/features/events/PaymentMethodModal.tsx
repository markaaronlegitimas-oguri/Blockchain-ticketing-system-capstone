import React, { useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  LinearProgress,
  Radio,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid';
import { Tier } from './types';
import { formatEth } from '../../lib/format';

export type PaymentMethod = 'gcash' | 'maya' | 'qrph' | 'metamask';

interface PaymentMethodModalProps {
  open: boolean;
  tier: Tier | null;
  selectedSeatLabel?: string | null;
  busy: boolean;
  walletConnected: boolean;
  onClose: () => void;
  onConfirm: (method: PaymentMethod, referenceNo?: string) => void;
}

const PHP_EQUIVALENT: Record<number, number> = {
  0: 500,
  1: 1000,
  2: 1500,
};

const METHODS: { id: PaymentMethod; label: string; subtitle: string; badge: string; color: string }[] = [
  {
    id: 'gcash',
    label: 'GCash',
    subtitle: 'Instant e-wallet payment · No crypto wallet required',
    badge: 'FREE TEST MODE',
    color: '#007dfe',
  },
  {
    id: 'maya',
    label: 'Maya',
    subtitle: 'Pay with Maya wallet or QR · Auto-minted on-chain',
    badge: 'FREE TEST MODE',
    color: '#00b463',
  },
  {
    id: 'qrph',
    label: 'QRPh (Bank / E-Wallet QR)',
    subtitle: 'Scan via BPI, BDO, UnionBank, GCash, or Maya',
    badge: 'FREE TEST MODE',
    color: '#e91e63',
  },
  {
    id: 'metamask',
    label: 'MetaMask (Sepolia ETH)',
    subtitle: 'Optional direct Web3 wallet payment on Ethereum Sepolia',
    badge: 'OPTIONAL WEB3',
    color: '#f6851b',
  },
];

const PaymentMethodModal: React.FC<PaymentMethodModalProps> = ({
  open,
  tier,
  selectedSeatLabel,
  busy,
  walletConnected,
  onClose,
  onConfirm,
}) => {
  const [selected, setSelected] = useState<PaymentMethod>('gcash');
  const [mobileOrRef, setMobileOrRef] = useState('0917-123-4567');

  if (!tier) return null;

  const tierIndex =
    (tier as any).tier ??
    (tier.slot_name.toLowerCase().includes('vip')
      ? 2
      : tier.slot_name.toLowerCase().includes('premium')
      ? 1
      : 0);
  const phpAmount = PHP_EQUIVALENT[tierIndex] ?? 500;
  const isFiat = selected !== 'metamask';

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 800 }}>Choose Payment Method</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          {busy && (
            <Box
              sx={{
                p: 1.75,
                borderRadius: 2,
                bgcolor: alpha('#3b45c4', 0.12),
                border: 1,
                borderColor: 'primary.main',
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                <CircularProgress size={20} color="secondary" />
                <Box>
                  <Typography variant="subtitle2" fontWeight={800}>
                    Confirming on Sepolia blockchain (~15s)...
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Minting your tamper-proof QR ticket on-chain. Please do not close this window.
                  </Typography>
                </Box>
              </Stack>
              <LinearProgress color="secondary" sx={{ borderRadius: 2 }} />
            </Box>
          )}

          <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2" fontWeight={700}>
                {tier.slot_name}
              </Typography>
              {selectedSeatLabel && (
                <Chip size="small" color="secondary" label={`Seat ${selectedSeatLabel}`} sx={{ fontWeight: 700 }} />
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Amount: <strong>₱{phpAmount.toLocaleString()} PHP</strong> (or {formatEth(tier.price)})
            </Typography>
          </Box>

          <Stack spacing={1}>
            {METHODS.map((m) => {
              const active = selected === m.id;
              return (
                <Box
                  key={m.id}
                  onClick={() => !busy && setSelected(m.id)}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    cursor: busy ? 'default' : 'pointer',
                    opacity: busy && !active ? 0.55 : 1,
                    border: 1.5,
                    borderColor: active ? m.color : 'divider',
                    bgcolor: active ? alpha(m.color, 0.08) : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Radio checked={active} disabled={busy} size="small" sx={{ p: 0.5 }} />
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        {m.label}
                      </Typography>
                      <Chip
                        size="small"
                        label={m.badge}
                        sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, bgcolor: alpha(m.color, 0.16), color: m.color }}
                      />
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {m.subtitle}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Stack>

          {isFiat ? (
            <>
              <Divider />
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: '#fff', color: '#111', display: 'flex' }}>
                  <QrCode2Icon sx={{ fontSize: 52 }} />
                </Box>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="caption" fontWeight={700} display="block">
                    Simulated {selected.toUpperCase()} Express Checkout
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    No real money is charged. Your blockchain ticket is minted automatically upon confirmation.
                  </Typography>
                </Box>
              </Stack>
              <TextField
                size="small"
                fullWidth
                label="Mobile Number / Reference No. (Test)"
                value={mobileOrRef}
                onChange={(e) => setMobileOrRef(e.target.value)}
                disabled={busy}
                InputProps={{
                  startAdornment: <PhoneAndroidIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
                }}
              />
            </>
          ) : (
            !walletConnected && (
              <Alert severity="warning" icon={<AccountBalanceWalletIcon fontSize="small" />}>
                Please connect your MetaMask wallet on the Sepolia network first to use direct crypto payment.
              </Alert>
            )
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="secondary"
          disabled={busy || (!isFiat && !walletConnected)}
          onClick={() => onConfirm(selected, mobileOrRef)}
          sx={{ fontWeight: 700 }}
        >
          {busy
            ? 'Confirming (~15s)...'
            : isFiat
            ? `Pay ₱${phpAmount.toLocaleString()} via ${selected.toUpperCase()}`
            : `Pay ${formatEth(tier.price)} via MetaMask`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PaymentMethodModal;
