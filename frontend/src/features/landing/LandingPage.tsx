import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import WalletOnboardingSteps from './WalletOnboardingSteps';
import HelpDeskWidget from './HelpDeskWidget';

const FEATURES = [
  { title: 'Pick your seat', text: 'Choose General, Premium or VIP from a live seat map.' },
  { title: 'Safe payment', text: 'Payment is held in escrow by a smart contract on the Sepolia test network.' },
  { title: 'QR tickets', text: 'Each ticket has a unique QR code that works only once at the gate.' },
  { title: 'Cancel and refund', text: 'Cancel a ticket before the event ends and get your refund from the escrow.' },
];

export default function LandingPage() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <Stack spacing={2} alignItems="flex-start" sx={{ mb: 6 }}>
        <Typography variant="h3" sx={{ fontSize: { xs: '2rem', md: '3rem' }, fontWeight: 800 }}>
          Secure digital tickets for Progressive Music Philippines
        </Typography>
        <Typography variant="body1" color="text.secondary" maxWidth={640}>
          Buy, view and use event tickets with blockchain-verified ownership. This system runs on the Sepolia test network with test ETH, so no real money is used.
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', sm: 'auto' } }}>
          <Button variant="contained" component={RouterLink} to="/events">
            Browse events
          </Button>
          <Button variant="outlined" href="#get-started">
            How to get started
          </Button>
        </Stack>
      </Stack>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, mb: 8 }}>
        {FEATURES.map((f) => (
          <Card key={f.title} variant="outlined">
            <CardContent>
              <Typography variant="h6" gutterBottom>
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
        <Box>
          <Typography variant="h4" gutterBottom>
            Tutorial video
          </Typography>
          {/* Put your recorded file at public/tutorial.mp4 (and an optional public/tutorial-poster.png) */}
          <Box
            component="video"
            controls
            preload="metadata"
            poster="/tutorial-poster.png"
            sx={{ width: '100%', borderRadius: 2, bgcolor: 'black', aspectRatio: '16 / 9' }}
          >
            <source src="/tutorial.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </Box>
        </Box>
        <Box>
          <Typography variant="h4" gutterBottom>
            Get started in 3 steps
          </Typography>
          <WalletOnboardingSteps />
        </Box>
      </Box>

      <HelpDeskWidget />
    </Container>
  );
}