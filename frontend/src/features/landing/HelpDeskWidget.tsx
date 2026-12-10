import { useEffect, useRef, useState } from 'react';
import { alpha, Box, Button, Chip, Fab, IconButton, Paper, Stack, TextField, Typography, useTheme } from '@mui/material';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';

type ChatMessage = {
  id: number;
  sender: 'bot' | 'user';
  text: string;
};

const QUICK_QUESTIONS = [
  'How to create MetaMask?',
  'How to switch to Sepolia?',
  'How to get test ETH?',
  'How to buy a ticket?',
];

function getAutoReply(input: string): string {
  const q = input.toLowerCase().trim();

  // Greetings
  if (/^(hi|hello|hey|kumusta|kamusta|good morning|good afternoon|good evening|yo)\b/.test(q)) {
    return 'Hello! Welcome to Progressive Music Philippines. How can I help you with your MetaMask wallet, Sepolia test ETH, or concert tickets today?';
  }

  // MetaMask setup
  if (q.includes('create') || q.includes('metamask') || q.includes('install') || q.includes('wallet')) {
    if (q.includes('switch') || q.includes('disconnect') || q.includes('change')) {
      return 'To switch or disconnect your wallet: Click your connected wallet badge (0x...) in the top bar, then select "Switch wallet" or "Disconnect wallet".';
    }
    return 'To create a MetaMask wallet: 1) Install the MetaMask extension or mobile app from metamask.io. 2) Click "Create a new wallet", set a password, and save your 12-word Secret Recovery Phrase.';
  }

  // Sepolia / Network
  if (q.includes('sepolia') || q.includes('network') || q.includes('testnet') || q.includes('chain')) {
    return 'To switch to Sepolia: Open MetaMask, click the network selector at the top-left, enable "Show test networks", and choose "Sepolia".';
  }

  // Test ETH / Faucet / Payment
  if (q.includes('eth') || q.includes('faucet') || q.includes('money') || q.includes('pay') || q.includes('balance') || q.includes('gas')) {
    return 'This system uses Sepolia test ETH (no real money). You can request free test ETH from a Sepolia faucet using your 0x address, or message the organizer team for test tokens.';
  }

  // Buying tickets / Seat map
  if (q.includes('buy') || q.includes('ticket') || q.includes('seat') || q.includes('event') || q.includes('book') || q.includes('reserve')) {
    return 'To buy a ticket: 1) Click "Log in / Register" and sign in. 2) Click "Connect wallet" in the top bar. 3) Go to "Browse events", pick your tier and seat, and confirm the transaction in MetaMask.';
  }

  // QR Code / Gate scanning
  if (q.includes('qr') || q.includes('scan') || q.includes('gate') || q.includes('entry') || q.includes('validate')) {
    return 'After purchase, open "My tickets" to view your unique QR code. Present it at the venue entrance—each QR code works only once to prevent duplicate entries.';
  }

  // Cancel / Refund
  if (q.includes('refund') || q.includes('cancel')) {
    return 'You can cancel an unused ticket in "My tickets" before the event ends. For MetaMask payments, the smart contract escrow returns your test ETH. E-wallet refunds are simulated.';
  }

  // Account / Login / Roles
  if (q.includes('login') || q.includes('log in') || q.includes('register') || q.includes('account') || q.includes('role') || q.includes('organizer')) {
    return 'Click "Log in / Register" in the top-right corner to sign in as an Attendee, Staff, or Organizer. After logging in, connect your MetaMask wallet to interact with the blockchain.';
  }

  // About the system / Blockchain / Capstone
  if (q.includes('blockchain') || q.includes('smart contract') || q.includes('system') || q.includes('capstone') || q.includes('who made') || q.includes('about')) {
    return 'Progressive Music Philippines uses Ethereum Sepolia smart contracts to issue tamper-proof concert tickets with single-use QR verification and escrow refunds for MetaMask payments.';
  }

  // Server cold start
  if (q.includes('slow') || q.includes('load') || q.includes('sleep') || q.includes('error')) {
    return 'If the backend server was idle, it takes around 30–60 seconds to wake up on the first request. Please wait a moment and refresh the page.';
  }

  // Off-topic / Unrecognized questions
  return `I'm the Progressive Music Philippines Help Desk assistant, so I can only answer questions related to events, ticket purchases, QR verification, and MetaMask/Sepolia setup. If you need assistance with "${input}", please check our 3-step guide on this page or reach out directly to our event organizers!`;
}

export default function HelpDeskWidget() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      text: 'Hi! Welcome to Progressive Music Philippines Help Desk. Ask me anything about MetaMask, Sepolia, or buying tickets.',
    },
  ]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = { id: Date.now(), sender: 'user', text: trimmed };
    const botMsg: ChatMessage = {
      id: Date.now() + 1,
      sender: 'bot',
      text: getAutoReply(trimmed),
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!textToSend) setInput('');
  };

  return (
    <Box sx={{ position: 'fixed', right: 16, bottom: 16, zIndex: (t) => t.zIndex.tooltip }}>
      {open && (
        <Paper
          elevation={8}
          sx={{
            width: { xs: 'calc(100vw - 32px)', sm: 360 },
            borderRadius: 3,
            overflow: 'hidden',
            mb: 1.5,
            border: 1,
            borderColor: 'divider',
          }}
        >
          {/* Header */}
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{
              px: 2,
              py: 1.5,
              background: 'linear-gradient(90deg, #3f51b5 0%, #e91e63 100%)',
              color: '#fff',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center">
              <SupportAgentIcon fontSize="small" />
              <Typography variant="subtitle2" fontWeight={700}>
                PMP Quick Help Desk
              </Typography>
            </Stack>
            <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close help" sx={{ color: '#fff' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>

          {/* Chat Messages Area */}
          <Stack
            spacing={1.25}
            sx={{
              p: 2,
              height: 260,
              overflowY: 'auto',
              bgcolor: alpha(theme.palette.background.default, 0.6),
            }}
          >
            {messages.map((m) => (
              <Box
                key={m.id}
                sx={{
                  alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  px: 1.5,
                  py: 1,
                  borderRadius: 2,
                  bgcolor:
                    m.sender === 'user'
                      ? theme.palette.secondary.main
                      : alpha(theme.palette.background.paper, 0.95),
                  color: m.sender === 'user' ? '#fff' : 'text.primary',
                  border: m.sender === 'bot' ? 1 : 0,
                  borderColor: 'divider',
                }}
              >
                <Typography variant="body2" sx={{ lineHeight: 1.45, fontSize: '0.84rem' }}>
                  {m.text}
                </Typography>
              </Box>
            ))}
            <div ref={bottomRef} />
          </Stack>

          {/* Quick Question Suggestions */}
          <Box sx={{ px: 1.5, pt: 1, pb: 0.5, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
            <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.75 }}>
              {QUICK_QUESTIONS.map((q) => (
                <Chip
                  key={q}
                  label={q}
                  size="small"
                  clickable
                  variant="outlined"
                  onClick={() => sendMessage(q)}
                  sx={{ fontSize: '0.72rem' }}
                />
              ))}
            </Stack>
          </Box>

          {/* Input Box */}
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ p: 1.5, pt: 0.5, bgcolor: 'background.paper' }}
          >
            <TextField
              fullWidth
              size="small"
              placeholder="Ask a question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <Button
              variant="contained"
              color="secondary"
              onClick={() => sendMessage()}
              disabled={!input.trim()}
              sx={{ minWidth: 44, px: 1.5 }}
              aria-label="Send message"
            >
              <SendIcon fontSize="small" />
            </Button>
          </Stack>
        </Paper>
      )}

      <Fab color="secondary" variant="extended" onClick={() => setOpen((o) => !o)} aria-label="Open help desk">
        <SupportAgentIcon sx={{ mr: { xs: 0, sm: 1 } }} />
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' }, fontWeight: 700 }}>
          Help
        </Box>
      </Fab>
    </Box>
  );
}
