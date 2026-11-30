import { Box, Card, CardContent, Stack, Typography } from '@mui/material';

const STEPS = [
  {
    title: '1. Create a MetaMask account',
    body: 'Install MetaMask from metamask.io (Chrome extension on laptop, or the MetaMask app on your phone). Create a new wallet, set a password, and write your Secret Recovery Phrase on paper. Never share it with anyone.',
  },
  {
    title: '2. Switch to the Sepolia Testnet',
    body: 'Open MetaMask, click the network name at the top, turn on "Show test networks", then choose Sepolia. Sepolia uses test ETH that has no real value, so no real money is spent.',
  },
  {
    title: '3. Connect your wallet to the system',
    body: 'Register or log in on this website, then click "Connect Wallet" and approve the MetaMask pop-up. On a phone, open this website inside the MetaMask app browser.',
  },
];

export default function WalletOnboardingSteps() {
  return (
    <Stack spacing={2}>
      {STEPS.map((s) => (
        <Card key={s.title} variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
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
          Need test ETH? Ask the team or use a Sepolia faucet.
        </Typography>
      </Box>
    </Stack>
  );
}