import { Box, Card, CardContent, Stack, Typography } from '@mui/material';

const STEPS = [
  {
    title: '1. Create an account & pick your seat',
    body: 'Register or log in on this website, go to Events, and choose your preferred tier (General, Premium, or VIP) from the interactive concert arena seat map.',
  },
  {
    title: '2. Pay via GCash, Maya, QRPh, or MetaMask',
    body: 'No crypto wallet? Choose GCash, Maya, or QRPh at checkout for instant free test-mode minting. Prefer Web3? Connect your MetaMask wallet on the Ethereum Sepolia test network.',
  },
  {
    title: '3. Show your one-time QR ticket at entry',
    body: 'Open My Tickets to view your verified digital pass and dynamic QR code. Each QR works once at the gate scanner—and you can cancel for a refund anytime before the event ends.',
  },
];

export default function WalletOnboardingSteps() {
  return (
    <Stack spacing={2}>
      {STEPS.map((s) => (
        <Card key={s.title} variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              {s.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {s.body}
            </Typography>
          </CardContent>
        </Card>
      ))}
      <Box>
        <Typography variant="caption" color="text.secondary">
          All payment options (GCash, Maya, QRPh, and Sepolia ETH) run in free test mode—no real money is charged.
        </Typography>
      </Box>
    </Stack>
  );
}
