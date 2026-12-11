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

  const renderSeatButton = (s: Seat, slotId: string, tierNum: number, tierName: string, dense = false) => {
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
            fontSize: dense ? 9 : 10,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 0.75,
            width: dense ? 22 : 26,
            height: dense ? 22 : 26,
            flexShrink: 0,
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
  const TIER_UI: Record<number, { title: string; accent: string; titleColor: string }> = {
    2: { title: 'VIP PIT', accent: '#ffb300', titleColor: '#ffb300' },
    1: { title: 'PREMIUM LOWER BOWL', accent: '#ab47bc', titleColor: '#ce93d8' },
    0: { title: 'GENERAL ADMISSION UPPER RING', accent: '#26c6da', titleColor: '#4dd0e1' },
  };
  const rowLabel = (index: number) => {
    let label = '';
    let n = index;
    do {
      label = String.fromCharCode(65 + (n % 26)) + label;
      n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return label;
  };

  // One tier drawn as labelled rows (A, B, C ...), each row split into left | centre | right blocks.
  const renderTier = (tierNum: number) => {
    const t = getTier(tierNum);
    if (!t) return null;
    const ui = TIER_UI[tierNum];
    const n = t.seats.length;
    const perRow = n <= 60 ? 10 : n <= 160 ? 15 : 20;
    const side = Math.round(perRow * 0.3);
    const dense = n > 100;
    const cell = (dense ? 22 : 26) + 4; // seat width + gap
    const rows: Seat[][] = [];
    for (let i = 0; i < n; i += perRow) rows.push(t.seats.slice(i, i + perRow));
    const block = (seats: Seat[], width: number) => (
      <Box sx={{ display: 'flex', gap: '4px', width: width * cell, justifyContent: 'flex-start' }}>
        {seats.map((s) => renderSeatButton(s, t.slotId, tierNum, t.name, dense))}
      </Box>
    );
    return (
      <Box
        key={tierNum}
        onClick={() => setSelectedTier(tierNum)}
        sx={{
          width: '100%',
          p: { xs: 1, sm: 2 },
          borderRadius: 3,
          cursor: 'pointer',
          border: 2,
          borderColor: selectedTier === tierNum ? ui.accent : alpha(ui.accent, 0.45),
          bgcolor: alpha(ui.accent, 0.08),
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="caption" fontWeight={800} sx={{ color: ui.titleColor }}>
            {ui.title} · {t.price} ETH
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {t.seats.filter((s) => normalizeStatus(s.status) === 'available').length}/{t.capacity} left
          </Typography>
        </Stack>
        <Box sx={{ overflowX: 'auto', pb: 0.5 }}>
          <Box sx={{ width: 'max-content', mx: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {rows.map((row, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="caption" color="text.secondary" sx={{ width: 22, textAlign: 'right', fontWeight: 700 }}>
                  {rowLabel(i)}
                </Typography>
                {block(row.slice(0, side), side)}
                {block(row.slice(side, perRow - side), perRow - 2 * side)}
                {block(row.slice(perRow - side), side)}
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    );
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
        <Box sx={{ width: '100%', maxWidth: 820, mx: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.75 }}>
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

          {[2, 1, 0].map((n) => renderTier(n))}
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
