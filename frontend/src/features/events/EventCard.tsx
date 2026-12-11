import React, { useState } from 'react';
import { Box, Button, Card, Chip, Collapse, Divider, LinearProgress, Stack, Typography } from '@mui/material';
import EventSeatIcon from '@mui/icons-material/EventSeat';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { EventItem, Tier } from './types';
import { formatDateTime, formatEth } from '../../lib/format';
import SeatMap from '../seats/SeatMap';
import PaymentMethodModal, { PaymentMethod } from './PaymentMethodModal';
import { useWallet } from '../wallet/WalletProvider';

interface EventCardProps {
  event: EventItem;
  buyingTierId: string | null;
  onBuy: (
    tierId: string,
    method?: PaymentMethod,
    referenceNo?: string,
    preferredTicketId?: number,
    contractAddress?: string | null
  ) => Promise<boolean> | void;
}

function getEventBannerGradient(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('acoustic') || lower.includes('sunset')) {
    return 'linear-gradient(120deg, #b45309 0%, #db2777 100%)';
  }
  if (lower.includes('rock') || lower.includes('indie') || lower.includes('fest')) {
    return 'linear-gradient(120deg, #0f766e 0%, #6d28d9 100%)';
  }
  if (lower.includes('manila') || lower.includes('night')) {
    return 'linear-gradient(120deg, #3b45c4 0%, #d6004f 100%)';
  }
  const FALLBACKS = [
    'linear-gradient(120deg, #1d4ed8 0%, #9333ea 100%)',
    'linear-gradient(120deg, #047857 0%, #0284c7 100%)',
    'linear-gradient(120deg, #be123c 0%, #ea580c 100%)',
  ];
  const hash = Array.from(title).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return FALLBACKS[hash % FALLBACKS.length];
}

function availabilityLabel(tier: Tier): { text: string; soldOut: boolean } {
  if (tier.available === null) return { text: 'Availability unknown', soldOut: false };
  if (tier.available <= 0) return { text: 'Sold out', soldOut: true };
  return { text: `${tier.available} of ${tier.capacity} left`, soldOut: false };
}

const TierRow: React.FC<{ tier: Tier; busy: boolean; locked: boolean; onSelect: () => void }> = ({
  tier,
  busy,
  locked,
  onSelect,
}) => {
  const { text, soldOut } = availabilityLabel(tier);
  const taken = tier.available === null ? 0 : tier.capacity - tier.available;
  const percent = tier.capacity > 0 ? Math.min((taken / tier.capacity) * 100, 100) : 0;

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr auto' }, gap: 2, alignItems: 'center', py: 1.5 }}>
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Typography sx={{ fontWeight: 600 }}>{tier.slot_name}</Typography>
          <Chip size="small" variant="outlined" label={formatEth(tier.price)} />
          <Typography variant="body2" color={soldOut ? 'error' : 'text.secondary'}>
            {text}
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={percent}
          color={soldOut ? 'error' : 'secondary'}
          sx={{ mt: 1, height: 6, borderRadius: 3 }}
        />
      </Box>
      <Button variant="contained" color="secondary" disabled={soldOut || locked} onClick={onSelect}>
        {busy ? 'Processing…' : 'Buy ticket'}
      </Button>
    </Box>
  );
};

const EventCard: React.FC<EventCardProps> = ({ event, buyingTierId, onBuy }) => {
  const { isConnected } = useWallet();
  const [selectedTier, setSelectedTier] = useState<Tier | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<{ ticketId: number; label: string } | null>(null);
  const [seatsOpen, setSeatsOpen] = useState(false);
  const [seatRefresh, setSeatRefresh] = useState(0);

  const eventTitle = event.name ?? event.title ?? 'Event';

  const handleConfirmPayment = async (method: PaymentMethod, referenceNo?: string) => {
    if (!selectedTier) return;
    const ok = await onBuy(
      selectedTier.id,
      method,
      referenceNo,
      selectedSeat?.ticketId,
      event.contract_address
    );
    // reload the seat map right away, so the bought (or just taken) seat shows correctly
    setSeatRefresh((n) => n + 1);
    if (ok !== false) {
      setSelectedTier(null);
      setSelectedSeat(null);
    }
  };

  return (
    <Card>
      <Box
        sx={{
          p: 3,
          color: '#fff',
          background: getEventBannerGradient(eventTitle),
        }}
      >
        <Typography variant="h5">{eventTitle}</Typography>
        {event.description && (
          <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
            {event.description}
          </Typography>
        )}
      </Box>

      <Box sx={{ px: 3, py: 1 }}>
        {event.sessions.length === 0 && (
          <Typography color="text.secondary" sx={{ py: 2 }}>
            No sessions scheduled yet.
          </Typography>
        )}
        {event.sessions.map((session, index) => (
          <Box key={session.id}>
            {index > 0 && <Divider />}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ sm: 'center' }}
              spacing={1.5}
              sx={{ pt: 2 }}
            >
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {session.session_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatDateTime(session.starts_at)}
                </Typography>
              </Box>
              <Button
                size="small"
                variant={seatsOpen ? 'contained' : 'outlined'}
                color="secondary"
                startIcon={<EventSeatIcon />}
                endIcon={seatsOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                onClick={() => setSeatsOpen((prev) => !prev)}
                sx={{ fontWeight: 700, alignSelf: { xs: 'flex-start', sm: 'center' } }}
              >
                {seatsOpen ? 'Hide seats' : 'Seats'}
              </Button>
            </Stack>

            {session.slots.map((tier) => (
              <TierRow
                key={tier.id}
                tier={tier}
                busy={buyingTierId === tier.id}
                locked={buyingTierId !== null}
                onSelect={() => {
                  setSelectedSeat(null);
                  setSelectedTier(tier);
                }}
              />
            ))}

            <Collapse in={seatsOpen} unmountOnExit>
              <Box sx={{ pb: 2, pt: 1 }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Seat map (Click any available seat to buy directly)
                </Typography>
                <SeatMap
                  sessionId={session.id}
                  autoRefreshMs={15000}
                  refreshSignal={seatRefresh}
                  onSelectSeat={(slotId, ticketId, seatLabel) => {
                    const matchedTier = session.slots.find((s) => s.id === slotId);
                    if (matchedTier) {
                      setSelectedSeat({ ticketId, label: seatLabel });
                      setSelectedTier(matchedTier);
                    }
                  }}
                />
              </Box>
            </Collapse>
          </Box>
        ))}
      </Box>

      <PaymentMethodModal
        open={selectedTier !== null}
        tier={selectedTier}
        selectedSeatLabel={selectedSeat?.label}
        busy={buyingTierId !== null}
        walletConnected={isConnected}
        onClose={() => {
          setSelectedTier(null);
          setSelectedSeat(null);
        }}
        onConfirm={handleConfirmPayment}
      />
    </Card>
  );
};

export default EventCard;
