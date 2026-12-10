import React, { useCallback, useEffect, useState } from 'react';
import { Alert, alpha, Box, Chip, Paper, Skeleton, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';

type SeatStatus = 'available' | 'reserved' | 'sold' | 'used' | 'cancelled' | 'refunded';

interface Seat {
  seat: number;
  ticketId: number;
  status: SeatStatus;
}

interface TierMap {
  slotId: string;
  name: string;
  tier: number;
  price: number | string;
  capacity: number;
  seats: Seat[];
}

// Three colours only: green = available, red = occupied, grey = checked in.
const AVAILABLE_COLOR = '#2e7d32';
const OCCUPIED_COLOR = '#d32f2f';
const CHECKED_IN_COLOR = '#757575';
const TAKEN_COLORS: Record<Exclude<SeatStatus, 'available'>, string> = {
  reserved: OCCUPIED_COLOR,
  sold: OCCUPIED_COLOR,
  used: CHECKED_IN_COLOR,
  cancelled: OCCUPIED_COLOR,
  refunded: OCCUPIED_COLOR,
};

const LABELS: Record<SeatStatus, string> = {
  available: 'Available',
  reserved: 'Occupied (being paid)',
  sold: 'Occupied',
  used: 'Checked in',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

const TIER_META: Record<number, { accent: string; badge: string; viewNote: string }> = {
  2: {
    accent: '#ffb300',
    badge: 'VIP · FRONT & RUNWAY PIT',
    viewNote: 'Closest to the main stage and extended runway with front-row artist view.',
  },
  1: {
    accent: '#ab47bc',
    badge: 'PREMIUM · LOWER BOWL (LEFT / CENTER / RIGHT)',
    viewNote: 'Elevated wrap-around lower bowl seats surrounding the VIP pit.',
  },
  0: {
    accent: '#26c6da',
    badge: 'GENERAL ADMISSION · UPPER ARENA RING',
    viewNote: 'Full panoramic U-shaped upper tier overlooking the entire arena.',
  },
};

interface SeatMapProps {
  sessionId: string;
  autoRefreshMs?: number;
  onSelectSeat?: (slotId: string, ticketId: number, seatLabel: string) => void;
}

const SeatMap: React.FC<SeatMapProps> = ({ sessionId, autoRefreshMs, onSelectSeat }) => {
  const theme = useTheme();
  const { accessToken, isAuthenticated } = useAuth();
  const [tiers, setTiers] = useState<TierMap[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedTier, setSelectedTier] = useState<number>(2);

  const load = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res: any = await apiRequest(`/sessions/${sessionId}/seat-map`, { method: 'GET', token: accessToken });
      setTiers(res.tiers);
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load the seat map');
    }
  }, [sessionId, accessToken]);

  useEffect(() => {
    load();
    if (!autoRefreshMs) return;
    const timer = setInterval(load, autoRefreshMs);
    return () => clearInterval(timer);
  }, [load, autoRefreshMs]);

  if (!isAuthenticated) return <Alert severity="info">Log in to see the seat map.</Alert>;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!tiers) return <Skeleton variant="rounded" height={320} />;

  const normalizeStatus = (status: SeatStatus): SeatStatus => {
    // A cancelled or refunded seat can be bought again, so it shows as available for everyone.
    if (status === 'cancelled' || status === 'refunded') {
      return 'available';
    }
    return status;
  };

  const getTier = (tierNum: number) => tiers.find((t) => t.tier === tierNum);
  const vip = getTier(2);
  const premium = getTier(1);
  const general = getTier(0);

  // Large tiers (hundreds of seats) use smaller seat buttons and more columns.
  const wingCols = (n: number, min: number) => Math.min(8, Math.max(min, Math.ceil(n / 10)));
  const renderSeatButton = (s: Seat, slotId: string, tierNum: number, tierName: string, _tierAccent: string, dense = false) => {
    const status = normalizeStatus(s.status);
    const isAvailable = status === 'available';
    const bg = isAvailable ? AVAILABLE_COLOR : TAKEN_COLORS[status];
    const textColor = '#fff';
    const prefix = ['GEN', 'PRE', 'VIP'][tierNum] ?? 'SEAT';
    const seatLabel = `${prefix}-${String(s.seat).padStart(2, '0')}`;

    return (
      <Tooltip
        key={s.ticketId}
        title={isAvailable ? `${tierName} · ${seatLabel} — Click to buy this seat` : `${tierName} · ${seatLabel} (${LABELS[status]})`}
      >
        <Box
          onClick={(e) => {
            if (!isAvailable || !onSelectSeat) return;
            e.stopPropagation();
            onSelectSeat(slotId, s.ticketId, seatLabel);
          }}
          sx={{
            bgcolor: bg,
            color: textColor,
            fontSize: dense ? 8 : 10,
            fontWeight: 700,
            textAlign: 'center',
            borderRadius: 0.75,
            py: 0.45,
            px: 0.25,
            minWidth: dense ? 18 : 26,
            cursor: isAvailable && onSelectSeat ? 'pointer' : 'default',
            opacity: isAvailable ? 1 : 0.72,
            boxShadow: isAvailable ? `0 1px 4px ${alpha('#000', 0.35)}` : 'none',
            transition: 'transform 0.12s ease',
            '&:hover': isAvailable && onSelectSeat ? { transform: 'scale(1.18)', zIndex: 2 } : undefined,
          }}
        >
          {s.seat}
        </Box>
      </Tooltip>
    );
  };
  const splitWings = (seats: Seat[]) => {
    const third = Math.ceil(seats.length / 3);
    return {
      left: seats.slice(0, third),
      center: seats.slice(third, third * 2),
      right: seats.slice(third * 2),
    };
  };

  const activeMeta = TIER_META[selectedTier] ?? TIER_META[2];
  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 1.5, sm: 3 },
        borderRadius: 3,
        bgcolor: alpha(theme.palette.background.default, 0.65),
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
      }}
    >
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          border: 1,
          borderColor: alpha(activeMeta.accent, 0.55),
          bgcolor: alpha(activeMeta.accent, 0.1),
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <VisibilityIcon sx={{ color: activeMeta.accent }} />
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 800, color: activeMeta.accent, display: 'block' }}>
            STAGE VIEW PREVIEW · {activeMeta.badge}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.82rem' }}>
            {activeMeta.viewNote}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ overflowX: 'auto', pb: 1 }}>
        <Box sx={{ minWidth: 520, maxWidth: 760, mx: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.75 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
            <Box
              sx={{
                width: '54%',
                py: 1,
                textAlign: 'center',
                color: '#fff',
                fontWeight: 800,
                letterSpacing: 3,
                borderRadius: '8px 8px 0 0',
                background: 'linear-gradient(90deg, #3f51b5 0%, #e91e63 50%, #3f51b5 100%)',
                boxShadow: `0 6px 20px ${alpha('#e91e63', 0.35)}`,
              }}
            >
              <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 3 }}>
                MAIN STAGE
              </Typography>
            </Box>
            <Box
              sx={{
                width: '18%',
                height: 22,
                bgcolor: alpha('#e91e63', 0.85),
                borderRadius: '0 0 12px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Typography variant="caption" sx={{ fontSize: 9, fontWeight: 700, color: '#fff', letterSpacing: 1 }}>
                RUNWAY
              </Typography>
            </Box>
          </Box>

          {vip && (
            <Box
              onClick={() => setSelectedTier(2)}
              sx={{
                width: '62%',
                p: 1.5,
                borderRadius: 3,
                cursor: 'pointer',
                border: 2,
                borderColor: selectedTier === 2 ? '#ffb300' : alpha('#ffb300', 0.45),
                bgcolor: alpha('#ffb300', 0.08),
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="caption" fontWeight={800} sx={{ color: '#ffb300' }}>
                  VIP PIT · {vip.price} ETH
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {vip.seats.filter((s) => normalizeStatus(s.status) === 'available').length}/{vip.capacity} left
                </Typography>
              </Stack>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 0.5 }}>
                {vip.seats.map((s) => renderSeatButton(s, vip.slotId, 2, vip.name, '#ffb300'))}
              </Box>
            </Box>
          )}

          {premium && (() => {
            const wings = splitWings(premium.seats);
            return (
              <Box
                onClick={() => setSelectedTier(1)}
                sx={{
                  width: '82%',
                  p: 1.5,
                  borderRadius: '16px 16px 36px 36px',
                  cursor: 'pointer',
                  border: 2,
                  borderColor: selectedTier === 1 ? '#ab47bc' : alpha('#ab47bc', 0.45),
                  bgcolor: alpha('#ab47bc', 0.08),
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" fontWeight={800} sx={{ color: '#ce93d8' }}>
                    PREMIUM LOWER BOWL · {premium.price} ETH
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {premium.seats.filter((s) => normalizeStatus(s.status) === 'available').length}/{premium.capacity} left
                  </Typography>
                </Stack>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 1.5, alignItems: 'start' }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${wingCols(wings.left.length, 5)}, 1fr)`, gap: 0.4, transform: 'rotate(6deg)' }}>
                    {wings.left.map((s) => renderSeatButton(s, premium.slotId, 1, premium.name, '#ab47bc', premium.seats.length > 100))}
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${wingCols(wings.center.length, 5)}, 1fr)`, gap: 0.4, mt: 1 }}>
                    {wings.center.map((s) => renderSeatButton(s, premium.slotId, 1, premium.name, '#ab47bc', premium.seats.length > 100))}
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${wingCols(wings.right.length, 5)}, 1fr)`, gap: 0.4, transform: 'rotate(-6deg)' }}>
                    {wings.right.map((s) => renderSeatButton(s, premium.slotId, 1, premium.name, '#ab47bc', premium.seats.length > 100))}
                  </Box>
                </Box>
              </Box>
            );
          })()}

          {general && (() => {
            const wings = splitWings(general.seats);
            return (
              <Box
                onClick={() => setSelectedTier(0)}
                sx={{
                  width: '100%',
                  p: 1.5,
                  borderRadius: '20px 20px 56px 56px',
                  cursor: 'pointer',
                  border: 2,
                  borderColor: selectedTier === 0 ? '#26c6da' : alpha('#26c6da', 0.45),
                  bgcolor: alpha('#26c6da', 0.08),
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" fontWeight={800} sx={{ color: '#4dd0e1' }}>
                    GENERAL ADMISSION UPPER RING · {general.price} ETH
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {general.seats.filter((s) => normalizeStatus(s.status) === 'available').length}/{general.capacity} left
                  </Typography>
                </Stack>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr 1fr', gap: 1.5, alignItems: 'start' }}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${wingCols(wings.left.length, 5)}, 1fr)`, gap: 0.4, transform: 'rotate(8deg)' }}>
                    {wings.left.map((s) => renderSeatButton(s, general.slotId, 0, general.name, '#26c6da', general.seats.length > 100))}
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${wingCols(wings.center.length, 6)}, 1fr)`, gap: 0.4, mt: 1.5 }}>
                    {wings.center.map((s) => renderSeatButton(s, general.slotId, 0, general.name, '#26c6da', general.seats.length > 100))}
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${wingCols(wings.right.length, 5)}, 1fr)`, gap: 0.4, transform: 'rotate(-8deg)' }}>
                    {wings.right.map((s) => renderSeatButton(s, general.slotId, 0, general.name, '#26c6da', general.seats.length > 100))}
                  </Box>
                </Box>
              </Box>
            );
          })()}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', justifyContent: 'center', pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
        <Chip size="small" label="Available" sx={{ bgcolor: AVAILABLE_COLOR, color: '#fff', fontWeight: 700, fontSize: '0.7rem' }} />
        <Chip size="small" label="Occupied" sx={{ bgcolor: OCCUPIED_COLOR, color: '#fff', fontWeight: 700, fontSize: '0.7rem' }} />
        <Chip size="small" label="Checked in" sx={{ bgcolor: CHECKED_IN_COLOR, color: '#fff', fontWeight: 700, fontSize: '0.7rem' }} />
      </Box>
    </Paper>
  );
};

export default SeatMap;
