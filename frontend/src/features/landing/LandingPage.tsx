import { alpha, Box, Button, Card, CardContent, Chip, Container, Divider, Stack, Typography, useTheme } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import EventSeatIcon from '@mui/icons-material/EventSeat';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import CurrencyExchangeIcon from '@mui/icons-material/CurrencyExchange';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import BoltIcon from '@mui/icons-material/Bolt';
import WalletOnboardingSteps from './WalletOnboardingSteps';
import HelpDeskWidget from './HelpDeskWidget';

const FEATURES = [
  {
    title: 'Pick your seat',
    text: 'Choose General, Premium or VIP from a live seat map.',
    icon: <EventSeatIcon />,
    color: '#7c4dff',
  },
  {
    title: 'Safe payment',
    text: 'Payment is held in escrow by a smart contract on the Sepolia test network.',
    icon: <VerifiedUserIcon />,
    color: '#00e676',
  },
  {
    title: 'QR tickets',
    text: 'Each ticket has a unique QR code that works only once at the gate.',
    icon: <QrCode2Icon />,
    color: '#ff4081',
  },
  {
    title: 'Cancel and refund',
    text: 'Cancel a ticket before the event ends and get your refund from the escrow.',
    icon: <CurrencyExchangeIcon />,
    color: '#40c4ff',
  },
];

export default function LandingPage() {
  const theme = useTheme();

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 5 } }}>
      {/* Hero Banner with Concert Glow & Interactive Digital Pass Showcase */}
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 4,
          p: { xs: 3, sm: 4, md: 6 },
          mb: 6,
          border: 1,
          borderColor: alpha(theme.palette.secondary.main, 0.3),
          background: `radial-gradient(circle at 85% 20%, ${alpha('#e91e63', 0.25)}, transparent 45%),
                       radial-gradient(circle at 15% 80%, ${alpha('#5e35b1', 0.3)}, transparent 50%),
                       ${alpha(theme.palette.background.paper, 0.7)}`,
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 4, md: 5 },
            gridTemplateColumns: { xs: '1fr', md: '1.2fr 0.8fr' },
            alignItems: 'center',
          }}
        >
          {/* Left Column: Headline & CTA */}
          <Stack spacing={2.5} alignItems="flex-start">
            <Chip
              icon={<BoltIcon sx={{ color: '#ff4081 !important' }} />}
              label="Powered by Ethereum Sepolia Smart Contracts"
              variant="outlined"
              sx={{
                borderColor: alpha('#ff4081', 0.5),
                bgcolor: alpha('#ff4081', 0.08),
                fontWeight: 600,
              }}
            />

            <Typography
              variant="h3"
              sx={{
                fontSize: { xs: '2rem', sm: '2.5rem', md: '3.1rem' },
                fontWeight: 800,
                lineHeight: 1.15,
              }}
            >
              Secure digital tickets for{' '}
              <Box
                component="span"
                sx={{
                  background: 'linear-gradient(90deg, #8c9eff 0%, #ff4081 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Progressive Music Philippines
              </Box>
            </Typography>

            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 560, lineHeight: 1.6 }}>
              Buy, view, and validate concert tickets with tamper-proof blockchain ownership. Say goodbye to screenshot scams and duplicate QR entries.
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ width: { xs: '100%', sm: 'auto' }, pt: 1 }}>
              <Button
                size="large"
                variant="contained"
                color="secondary"
                component={RouterLink}
                to="/events"
                sx={{ fontWeight: 700, px: 3 }}
              >
                Browse events
              </Button>
              <Button size="large" variant="outlined" href="#get-started" sx={{ px: 3 }}>
                How to get started
              </Button>
            </Stack>
          </Stack>

          {/* Right Column: Visual Digital Concert Pass Mockup */}
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Box
              sx={{
                width: '100%',
                maxWidth: 340,
                borderRadius: 3,
                overflow: 'hidden',
                border: 1,
                borderColor: alpha('#ff4081', 0.45),
                bgcolor: alpha('#0f1021', 0.92),
                boxShadow: `0 20px 50px ${alpha('#e91e63', 0.25)}`,
                transform: { md: 'rotate(-1.5deg)' },
                transition: 'transform 0.25s ease',
                '&:hover': { transform: 'rotate(0deg) translateY(-4px)' },
              }}
            >
              <Box
                sx={{
                  p: 2.5,
                  background: 'linear-gradient(135deg, #3f51b5 0%, #e91e63 100%)',
                  color: '#fff',
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" sx={{ letterSpacing: 1.2, fontWeight: 700, opacity: 0.9 }}>
                    OFFICIAL DIGITAL PASS
                  </Typography>
                  <ConfirmationNumberIcon fontSize="small" />
                </Stack>
                <Typography variant="h6" fontWeight={800}>
                  OPM Live Showcase
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.85 }}>
                  Progressive Music Philippines · VIP Tier
                </Typography>
              </Box>

              <Box sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      SEAT
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      VIP - 01
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      STATUS
                    </Typography>
                    <Chip size="small" label="Verified On-Chain" color="success" sx={{ height: 22, fontSize: '0.7rem' }} />
                  </Box>
                </Stack>

                <Divider sx={{ borderStyle: 'dashed', my: 2 }} />

                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">
                      GATE ENTRY
                    </Typography>
                    <Typography variant="caption" fontWeight={600}>
                      One-Time Dynamic QR
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      p: 1,
                      borderRadius: 1.5,
                      bgcolor: '#fff',
                      color: '#0f1021',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <QrCode2Icon sx={{ fontSize: 44 }} />
                  </Box>
                </Stack>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Feature Cards with Colored Icon Badges */}
      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, mb: 8 }}>
        {FEATURES.map((f) => (
          <Card
            key={f.title}
            variant="outlined"
            sx={{
              borderRadius: 3,
              transition: 'transform 0.2s ease, border-color 0.2s ease',
              '&:hover': { transform: 'translateY(-4px)', borderColor: f.color },
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 2,
                  bgcolor: alpha(f.color, 0.14),
                  color: f.color,
                }}
              >
                {f.icon}
              </Box>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                {f.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {f.text}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Tutorial Video + 3-Step Onboarding */}
      <Box id="get-started" sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Tutorial video
          </Typography>
          <Box
            component="video"
            controls
            preload="metadata"
            poster="/tutorial-poster.png"
            sx={{ width: '100%', borderRadius: 3, bgcolor: 'black', aspectRatio: '16 / 9' }}
          >
            <source src="/tutorial.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </Box>
        </Box>
                <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Get started in 3 steps
          </Typography>
          <WalletOnboardingSteps />
        </Box>
      </Box>

      <HelpDeskWidget />
    </Container>
  );
}
