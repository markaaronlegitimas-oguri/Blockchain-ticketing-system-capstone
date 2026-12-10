import { useState } from 'react';
import { alpha, Box, Button, Card, CardContent, Chip, Divider, Stack, Tab, Tabs, Typography, useTheme } from '@mui/material';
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
    title: 'Flexible & safe payment',
    text: 'Pay via GCash, Maya, QRPh (simulated in this prototype) or MetaMask. MetaMask payments are held in the Ethereum Sepolia smart contract escrow.',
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
    text: 'Cancel a ticket before the event ends. MetaMask payments are refunded from the contract escrow; e-wallet refunds are simulated.',
    icon: <CurrencyExchangeIcon />,
    color: '#40c4ff',
  },
];

export default function LandingPage() {
  const theme = useTheme();
  const [videoTab, setVideoTab] = useState<'gcash' | 'metamask'>('gcash');


  return (
    <Box sx={{ width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 4,
          p: { xs: 2.5, sm: 4, md: 6 },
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
          <Stack spacing={2.5} alignItems="flex-start" sx={{ minWidth: 0 }}>
            <Chip
              icon={<BoltIcon sx={{ color: '#ff4081 !important' }} />}
              label="Pay via GCash, Maya, QRPh, or MetaMask · Secured on Ethereum Sepolia"
              variant="outlined"
              sx={{
                height: 'auto',
                py: 0.5,
                maxWidth: '100%',
                borderColor: alpha('#ff4081', 0.5),
                bgcolor: alpha('#ff4081', 0.08),
                fontWeight: 600,
                '& .MuiChip-label': {
                  display: 'block',
                  whiteSpace: 'normal',
                  lineHeight: 1.3,
                },
              }}
            />

            <Typography
              variant="h3"
              sx={{
                fontSize: { xs: '1.85rem', sm: '2.5rem', md: '3.1rem' },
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
              Buy, view, and validate concert tickets with tamper-proof blockchain ownership. Each ticket can be scanned only once at the gate.
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ width: { xs: '100%', sm: 'auto' }, pt: 1 }}>
              <Button size="large" variant="contained" color="secondary" component={RouterLink} to="/events" sx={{ fontWeight: 700, px: 3 }}>
                Browse events
              </Button>
              <Button size="large" variant="outlined" href="#get-started" sx={{ px: 3 }}>
                How to get started
              </Button>
            </Stack>
          </Stack>
          <Box sx={{ display: 'flex', justifyContent: 'center', minWidth: 0 }}>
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
             transform: { md: 'rotate(2deg)' },
             transition: 'transform 0.3s ease, box-shadow 0.3s ease',
             '&:hover': {
               transform: 'translateY(-8px) rotate(0deg) scale(1.02)',
               boxShadow: `0 28px 60px ${alpha('#e91e63', 0.42)}`,
             },
           }}
            >
              <Box sx={{ p: 2.5, background: 'linear-gradient(135deg, #3f51b5 0%, #e91e63 100%)', color: '#fff' }}>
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
                      Single-Use QR
                    </Typography>
                  </Box>
                  <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: '#fff', color: '#0f1021', display: 'flex' }}>
                    <QrCode2Icon sx={{ fontSize: 44 }} />
                  </Box>
                </Stack>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, mb: 8 }}>
        {FEATURES.map((f) => (
                 <Card
         key={f.title}
         variant="outlined"
         sx={{
           borderRadius: 3,
           transition: 'transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease',
           '&:hover': {
             transform: 'translateY(-6px)',
             borderColor: f.color,
             boxShadow: `0 12px 28px ${alpha(f.color, 0.22)}`,
           },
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

            <Box id="get-started" sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" fontWeight={700} gutterBottom sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
            Tutorial videos
          </Typography>
          <Tabs
            value={videoTab}
            onChange={(_, val) => setVideoTab(val)}
            textColor="secondary"
            indicatorColor="secondary"
            sx={{ mb: 1.5 }}
          >
            <Tab value="gcash" label="1. GCash / Maya / QRPh" sx={{ fontWeight: 700, textTransform: 'none' }} />
            <Tab value="metamask" label="2. MetaMask (Optional)" sx={{ fontWeight: 700, textTransform: 'none' }} />
          </Tabs>
          <Box
            key={videoTab}
            component="video"
            controls
            preload="metadata"
            sx={{ width: '100%', borderRadius: 3, bgcolor: 'black', aspectRatio: '16 / 9' }}
          >
            <source
              src={videoTab === 'gcash' ? '/tutorial-gcash.webm' : '/tutorial-metamask.webm'}
              type="video/webm"
            />
            Your browser does not support the video tag.
          </Box>
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" fontWeight={700} gutterBottom sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
            Get started in 3 steps
          </Typography>
          <WalletOnboardingSteps />
        </Box>
      </Box>

            {/* How Our Blockchain Ticketing Works */}
      <Box sx={{ mt: 8, mb: 6 }}>
        <Typography variant="h4" fontWeight={800} gutterBottom sx={{ fontSize: { xs: '1.5rem', md: '2.125rem' } }}>
          How our ticketing works
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3, maxWidth: 680 }}>
          Every ticket goes through four transparent, tamper-proof stages from seat selection to venue entry.
        </Typography>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
          {[
            {
              step: 'STEP 01',
              title: 'Select Concert & Exact Seat',
              desc: 'Pick an upcoming show and click your preferred seat from our wrap-around arena map.',
            },
            {
              step: 'STEP 02',
              title: 'Flexible Checkout',
              desc: 'Pay via GCash, Maya, QRPh (simulated in this prototype) or MetaMask. MetaMask payments are held in Sepolia smart contract escrow.',
            },
            {
              step: 'STEP 03',
              title: 'Account-Bound QR',
              desc: 'Your verified pass appears in My Tickets with a unique QR code tied to your account. It works for one entry.',
            },
            {
              step: 'STEP 04',
              title: 'Single-Scan Gate Entry',
              desc: 'Staff scan your QR at the gate. Each ticket can be scanned only once, and any copy scanned afterwards is rejected.',
            },
          ].map((item) => (
            <Card key={item.step} variant="outlined" sx={{ borderRadius: 3 }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="caption" color="secondary" fontWeight={800} letterSpacing={1}>
                  {item.step}
                </Typography>
                <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 0.5, mb: 0.75 }}>
                  {item.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {item.desc}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
      </Box>

            {/* About Us & Contact Us */}
      <Box
        id="about-contact"
        sx={{
          mt: 4,
          mb: 4,
          p: { xs: 2.5, sm: 4 },
          borderRadius: 4,
          border: 1,
          borderColor: 'divider',
          bgcolor: alpha(theme.palette.background.paper, 0.65),
          display: 'grid',
          gap: 4,
          gridTemplateColumns: { xs: '1fr', md: '1.35fr 0.65fr' },
        }}
      >
        <Box>
          <Typography variant="overline" color="secondary" fontWeight={800} letterSpacing={1.5}>
            ABOUT US · WHY OUR SYSTEM IS BETTER
          </Typography>
          <Typography variant="h5" fontWeight={800} gutterBottom>
            Progressive Music Philippines
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, mb: 2 }}>
            Progressive Music Philippines is an independent live music and concert production platform built to empower Filipino artists and protect live audiences. Unlike traditional ticketing sites that issue static PDF or screenshot-prone QR tickets and hold refunds manually, our hybrid blockchain architecture guarantees transparent, fan-first ticketing:
          </Typography>

          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              • <strong>Tamper-Proof Ownership vs. Fake Tickets:</strong> Every pass is backed by an Ethereum Sepolia smart contract, preventing duplicated or counterfeit tickets.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • <strong>Single-Use Gate QR:</strong> Each ticket QR is bound to your account and is rejected after its first gate scan.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • <strong>Smart Contract Escrow vs. Delayed Refunds:</strong> MetaMask payments are held in the smart contract until the event concludes, enabling rule-based refunds if cancelled. GCash, Maya and QRPh payments are simulated in this prototype.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • <strong>Mainstream E-Wallets + Web3 Freedom:</strong> Pay effortlessly via GCash, Maya, or QRPh with zero crypto setup, or connect MetaMask for full on-chain self-custody.
            </Typography>
          </Stack>
        </Box>

        <Box sx={{ borderLeft: { md: 1 }, borderColor: { md: 'divider' }, pl: { md: 4 } }}>
          <Typography variant="overline" color="secondary" fontWeight={800} letterSpacing={1.5}>
            CONTACT & SUPPORT
          </Typography>
          <Typography variant="h6" fontWeight={700} gutterBottom>
            Need help with your tickets?
          </Typography>
          <Stack spacing={1} sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>
            <Typography variant="body2">
              <strong>Email:</strong> support@progressivemusic.ph
            </Typography>
            <Typography variant="body2">
              <strong>Venue Operations:</strong> Metro Manila, Philippines
            </Typography>
            <Typography variant="body2">
              <strong>Support Hours:</strong> Mon – Sun, 9:00 AM – 9:00 PM (PHT)
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ pt: 0.5 }}>
              You can also click the floating <strong>Need Help?</strong> button at the bottom-right corner for instant step-by-step answers.
            </Typography>
          </Stack>
        </Box>
      </Box>
      <HelpDeskWidget />
    </Box>
  );
}
