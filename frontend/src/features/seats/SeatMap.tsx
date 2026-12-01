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

const COLORS: Record<SeatStatus, string> = {
  available: 'success.main',
  reserved: 'warning.main',
  sold: 'primary.main',
  used: 'grey.600',
  cancelled: 'error.main',
  refunded: 'error.light',
};

const LABELS: Record<SeatStatus, string> = {
  available: 'Available',
  reserved: 'Reserved (being paid)',
  sold: 'Sold',
  used: 'Checked in',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

const TIER_META: Record<number, { accent: string; badge: string; viewNote: string; widthPct: { xs: string; md: string } }> = {
  2: {
    accent: '#ffb300',
    badge: 'FRONT STAGE · ZONE A',
    viewNote: 'Closest to the main stage with unobstructed front-row artist view and priority entry.',
    widthPct: { xs: '100%', md: '72%' },
  },
  1: {
    accent: '#9c27b0',
    badge: 'MID-HALL · ZONE B',
    viewNote: 'Centered mid-arena perspective with balanced acoustics and full stage sightline.',
    widthPct: { xs: '100%', md: '86%' },
  },
  0: {
    accent: '#00acc1',
    badge: 'UPPER / REAR · ZONE C',
    viewNote: 'Wide panoramic view of the entire concert arena and light production.',
    widthPct: { xs: '100%', md: '100%' },
  },
};

interface SeatMapProps {
  sessionId: string;
  autoRefreshMs?: number;
}

const SeatMap: React.FC<SeatMapProps> = ({ sessionId, autoRefreshMs }) => {
  const theme = useTheme();
  const { accessToken, isAuthenticated, user } = useAuth();
  const [tiers, setTiers] = useState<TierMap[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedTier, setSelectedTier] = useState<number>(2);

  const isPrivilegedViewer = user?.role === 'organizer' || user?.role === 'admin' || user?.role === 'staff';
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
  if (!tiers) return <Skeleton variant="rounded" height={240} />;

  const normalizeStatus = (status: SeatStatus): SeatStatus => {
    if (!isPrivilegedViewer && (status === 'cancelled' || status === 'refunded')) {
      return 'available';
    }
    return status;
  };

  const sortedTiers = [...tiers].sort((a, b) => b.tier - a.tier);
  const activeMeta = TIER_META[selectedTier] ?? TIER_META;
  const visibleStatuses: SeatStatus[] = isPrivilegedViewer
    ? ['available', 'reserved', 'sold', 'used', 'cancelled', 'refunded']
    : ['available', 'reserved', 'sold', 'used'];

  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 3,
        bgcolor: alpha(theme.palette.background.default, 0.55),
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
      }}
    >
      {/* Curved Concert Stage Graphic */}
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box
          sx={{
            width: { xs: '85%', sm: '60%' },
            py: 1.25,
            px: 2,
            textAlign: 'center',
            color: '#fff',
            fontWeight: 800,
            letterSpacing: 3,
            borderRadius: '0 0 48px 48px',
            background: 'linear-gradient(90deg, #3f51b5 0%, #e91e63 50%, #3f51b5 100%)',
            boxShadow: `0 8px 24px ${alpha('#e91e63', 0.35)}`,
          }}
        >
          <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: 3, fontSize: '0.8rem' }}>
            MAIN STAGE
          </Typography>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75 }}>
          Click any tier section below to preview the stage perspective
        </Typography>
      </Box>

      {/* Stage Perspective / View Preview Banner */}
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          border: 1,
          borderColor: alpha(activeMeta.accent, 0.5),
          bgcolor: alpha(activeMeta.accent, 0.08),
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

      {/* Tiered Arena Seating Sections (VIP Front -> Premium Mid -> General Back) */}
      <Stack spacing={2} alignItems="center">
        {sortedTiers.map((t) => {
          const meta = TIER_META[t.tier] ?? TIER_META;
          const isSelected = selectedTier === t.tier;
          const displaySeats = t.seats.map((s) => ({ ...s, displayStatus: normalizeStatus(s.status) }));
          const availCount = displaySeats.filter((s) => s.displayStatus === 'available').length;

          return (
            <Box
              key={t.slotId}
              onClick={() => setSelectedTier(t.tier)}
              sx={{
                width: meta.widthPct,
                p: { xs: 1.5, sm: 2 },
                borderRadius: 2.5,
                cursor: 'pointer',
                border: 1.5,
                borderColor: isSelected ? meta.accent : alpha(meta.accent, 0.35),
                bgcolor: isSelected ? alpha(meta.accent, 0.06) : 'background.paper',
                transition: 'all 0.2s ease',
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap={1}
                sx={{ mb: 1.25 }}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: meta.accent }} />
                  <Typography variant="subtitle2" fontWeight={700}>
                    {t.name} · {t.price} ETH
                  </Typography>
                </Stack>
                <Chip
                  size="small"
                  label={`${availCount} of ${t.capacity} available`}
                  sx={{ fontSize: '0.72rem', fontWeight: 600 }}
                />
              </Stack>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(32px, 1fr))',
                  gap: 0.6,
                }}
              >
                {displaySeats.map((s) => (
                  <Tooltip key={s.ticketId} title={`${t.name} · Seat ${s.seat} (${LABELS[s.displayStatus]})`}>
                    <Box
                      sx={{
                        bgcolor: COLORS[s.displayStatus],
                        color: '#fff',
                        fontSize: 11,
                        fontWeight: 600,
                        textAlign: 'center',
                        borderRadius: 0.75,
                        py: 0.5,
                        boxShadow: s.displayStatus === 'available' ? `0 1px 3px ${alpha('#000', 0.25)}` : 'none',
                      }}
                    >
                      {s.seat}
                    </Box>
                  </Tooltip>
                ))}
              </Box>
            </Box>
          );
        })}
      </Stack>

      {/* Status Legend (Hides Cancelled/Refunded for regular Attendees) */}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center', pt: 1, borderTop: 1, borderColor: 'divider' }}>
        {visibleStatuses.map((k) => (
          <Chip key={k} size="small" label={LABELS[k]} sx={{ bgcolor: COLORS[k], color: '#fff', fontSize: '0.72rem' }} />
        ))}
      </Box>
    </Paper>
  );
};

export default SeatMap;
