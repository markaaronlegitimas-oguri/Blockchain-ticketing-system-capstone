import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  alpha,
  Box,
  Chip,
  InputAdornment,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LocalActivityIcon from '@mui/icons-material/LocalActivity';
import { ethers } from 'ethers';
import EventCard from './EventCard';
import { useEvents } from './useEvents';
import { usePurchase } from './usePurchase';
import { useWallet } from '../wallet/WalletProvider';
import ConnectPrompt from '../wallet/ConnectPrompt';
import { formatEth } from '../../lib/format';

type EventCategory = 'all' | 'live' | 'acoustic' | 'rock';

const CATEGORIES: { id: EventCategory; label: string }[] = [
  { id: 'all', label: 'All Events' },
  { id: 'live', label: 'Live Night' },
  { id: 'acoustic', label: 'Acoustic & Indie' },
  { id: 'rock', label: 'Rock & Festival' },
];

function matchesCategory(title: string, desc: string, cat: EventCategory): boolean {
  if (cat === 'all') return true;
  const text = `${title} ${desc}`.toLowerCase();
  if (cat === 'live') return text.includes('manila') || text.includes('live night');
  if (cat === 'acoustic') return text.includes('acoustic') || text.includes('sunset');
  if (cat === 'rock') return text.includes('rock') || text.includes('indie') || text.includes('fest');
  return true;
}

const EventsPage: React.FC = () => {
  const { events, loading, error, reload } = useEvents();
  const { buy, buyingTierId, notice, clearNotice } = usePurchase(() => reload(true));
  const { getContract, isConnected } = useWallet();
  const priceAddress = events.find((e) => e.contract_address)?.contract_address ?? null;
  const [onchainPrices, setOnchainPrices] = useState<string[] | null>(null);
  const [category, setCategory] = useState<EventCategory>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const c = isConnected ? getContract(priceAddress) : null;
    if (!c) {
      setOnchainPrices(null);
      return;
    }
    let cancelled = false;
    c
      .getTierPrices()
      .then((wei: ethers.BigNumber[]) => {
        if (!cancelled) setOnchainPrices(wei.map((w) => ethers.utils.formatEther(w)));
      })
      .catch(() => {
        if (!cancelled) setOnchainPrices(null);
      });
    return () => {
      cancelled = true;
    };
  }, [getContract, isConnected, priceAddress]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const title = ev.name ?? ev.title ?? '';
      const desc = ev.description ?? '';
      if (!matchesCategory(title, desc, category)) return false;
      if (!q) return true;
      return `${title} ${desc}`.toLowerCase().includes(q);
    });
  }, [events, category, search]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Upcoming events
          </Typography>
          <Typography color="text.secondary">
            Browse concerts by category, pick your exact arena seat, and pay via GCash, Maya, QRPh, or MetaMask.
          </Typography>
        </Box>
        {onchainPrices && (
          <Chip
            color="secondary"
            variant="outlined"
            label={`On-chain: General ${formatEth(onchainPrices[0])} · Premium ${formatEth(onchainPrices[1])} · VIP ${formatEth(onchainPrices[2])} + gas`}
          />
        )}
      </Box>

      {/* SM Tickets-Style Category & Search Bar */}
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 3,
          bgcolor: (theme) => alpha(theme.palette.background.paper, 0.7),
          display: 'flex',
          flexDirection: 'column',
          gap: 1.75,
        }}
      >
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }} justifyContent="space-between">
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <Chip
                  key={c.id}
                  icon={c.id === 'all' ? <LocalActivityIcon fontSize="small" /> : undefined}
                  label={c.label}
                  clickable
                  color={active ? 'secondary' : 'default'}
                  variant={active ? 'filled' : 'outlined'}
                  onClick={() => setCategory(c.id)}
                  sx={{ fontWeight: 700 }}
                />
              );
            })}
          </Stack>

          <TextField
            size="small"
            placeholder="Search concert or venue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: '100%', md: 280 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            }}
          />
        </Stack>

        {!loading && !error && (
          <Typography variant="caption" color="text.secondary">
            Showing <strong>{filteredEvents.length}</strong> of <strong>{events.length}</strong> active concert events
          </Typography>
        )}
      </Paper>

      {!isConnected && <ConnectPrompt />}

      {notice && (
        <Alert severity={notice.severity} onClose={clearNotice}>
          {notice.text}
        </Alert>
      )}

      {loading && (
        <>
          <Skeleton variant="rounded" height={200} />
          <Skeleton variant="rounded" height={200} />
        </>
      )}

      {error && <Alert severity="error">Could not load events: {error}</Alert>}

      {!loading && !error && filteredEvents.length === 0 && (
        <Alert severity="info">
          No events match your current filter. Click <strong>All Events</strong> or clear the search box.
        </Alert>
      )}

      {filteredEvents.map((event) => (
        <EventCard key={event.id} event={event} buyingTierId={buyingTierId} onBuy={buy} />
      ))}
    </Box>
  );
};

export default EventsPage;
