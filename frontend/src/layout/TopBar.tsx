import { useState } from 'react';
import { Alert, Box, Button, Fab, Paper, Stack, TextField, Typography } from '@mui/material';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import CloseIcon from '@mui/icons-material/Close';

type Props = {
  /** Save the message somewhere (e.g. a Supabase table). If omitted, a mailto link is opened. */
  onSend?: (payload: { name: string; email: string; message: string }) => Promise<void>;
  supportEmail?: string;
};

const FAQ = [
  { q: 'How do I create a wallet?', a: 'Follow the 3 steps in the guide on this page: create MetaMask, switch to Sepolia, connect.' },
  { q: 'Do I pay real money?', a: 'No. The system runs on the Sepolia test network and uses test ETH only.' },
  { q: 'The page is slow at first.', a: 'The server sleeps when idle. Wait 30 to 60 seconds and refresh.' },
];

export default function HelpDeskWidget({ onSend, supportEmail = 'your-team-email@example.com' }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sent' | 'error'>('idle');

  const send = async () => {
    if (!message.trim()) return;
    try {
      if (onSend) {
        await onSend({ name, email, message });
      } else {
        window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent('Help desk message')}&body=${encodeURIComponent(message)}`;
      }
      setStatus('sent');
      setMessage('');
    } catch {
      setStatus('error');
    }
  };

  return (
    <Box sx={{ position: 'fixed', right: 16, bottom: 16, zIndex: (t) => t.zIndex.tooltip }}>
      {open && (
        <Paper elevation={6} sx={{ width: { xs: 'calc(100vw - 32px)', sm: 340 }, maxHeight: '70vh', overflow: 'auto', p: 2, mb: 1 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="subtitle1" fontWeight={700}>
              Quick help
            </Typography>
            <Button size="small" onClick={() => setOpen(false)} aria-label="Close help">
              <CloseIcon fontSize="small" />
            </Button>
          </Stack>
          <Stack spacing={1} sx={{ my: 1 }}>
            {FAQ.map((f) => (
              <Box key={f.q}>
                <Typography variant="body2" fontWeight={600}>
                  {f.q}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {f.a}
                </Typography>
              </Box>
            ))}
          </Stack>
          <Stack spacing={1}>
            <TextField size="small" label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <TextField size="small" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <TextField size="small" label="Your message" multiline minRows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
            <Button variant="contained" onClick={send} disabled={!message.trim()}>
              Send message
            </Button>
            {status === 'sent' && <Alert severity="success">Message sent. We will reply as soon as we can.</Alert>}
            {status === 'error' && <Alert severity="error">Could not send. Please try again.</Alert>}
          </Stack>
        </Paper>
      )}
      <Fab color="primary" variant="extended" onClick={() => setOpen((o) => !o)} aria-label="Open help desk">
        <SupportAgentIcon sx={{ mr: { xs: 0, sm: 1 } }} />
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
          Help
        </Box>
      </Fab>
    </Box>
  );
}
