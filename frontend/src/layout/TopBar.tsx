import React, { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { alpha, AppBar, Box, Button, Chip, IconButton, Toolbar, Tooltip, Typography, useTheme } from '@mui/material';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import NavLinks from './NavLinks';
import { useColorMode } from '../app/ColorMode';
import { useAuth } from '../features/auth/AuthContext';
import LoginRegisterModal from '../features/auth/LoginRegisterModal';
import { useWallet } from '../features/wallet/WalletProvider';
import NotificationBell from '../features/notifications/NotificationBell';
import { formatEth, shortAddress } from '../lib/format';

const TopBar: React.FC = () => {
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const { mode, toggle } = useColorMode();
  const { user, isAuthenticated, logout } = useAuth();
  const wallet = useWallet();
  const [loginOpen, setLoginOpen] = useState(false);

  const isLandingPage = location.pathname === '/';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        borderBottom: 1,
        borderColor: 'divider',
        backdropFilter: 'blur(10px)',
        bgcolor: alpha(theme.palette.background.default, 0.88),
      }}
    >
      <Toolbar
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: { xs: 1, md: 2 },
          py: 1,
        }}
      >
        {/* Left group: Brand + NavLinks (hidden on landing page '/') */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 2 }, flexWrap: 'wrap' }}>
          <Box
            component={RouterLink}
            to="/"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'inherit', textDecoration: 'none' }}
          >
            <MusicNoteIcon color="secondary" />
            <Typography
              variant="h6"
              sx={{
                fontWeight: 800,
                lineHeight: 1.1,
                fontSize: { xs: '1rem', sm: '1.25rem' },
              }}
            >
              Progressive Music Philippines
            </Typography>
          </Box>

          {!isLandingPage && <NavLinks />}
        </Box>

        {/* Right group: Wallet (auth-only) + Auth Controls + Theme Toggle */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', ml: 'auto' }}>
          {isAuthenticated && (
            wallet.isConnected ? (
              <Chip
                size="small"
                icon={<AccountBalanceWalletIcon />}
                variant="outlined"
                label={`${shortAddress(wallet.account)} · ${formatEth(wallet.balance)}${wallet.isOrganizer ? ' · owner' : ''}`}
              />
            ) : (
              <Button
                size="small"
                variant="outlined"
                startIcon={<AccountBalanceWalletIcon />}
                onClick={wallet.connect}
                disabled={wallet.connecting}
              >
                Connect wallet
              </Button>
            )
          )}

          {isAuthenticated ? (
            <>
              <NotificationBell />
              <Chip
                size="small"
                label={`${user?.email ?? 'Signed in'} · ${user?.role ?? ''}`}
                sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
              />
              <Button size="small" variant="outlined" onClick={handleLogout}>
                Log out
              </Button>
            </>
          ) : (
            <Button size="small" variant="contained" color="secondary" onClick={() => setLoginOpen(true)}>
              Log in / Register
            </Button>
          )}

          <Tooltip title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            <IconButton size="small" onClick={toggle} aria-label="Toggle color mode">
              {mode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>
      </Toolbar>
      <LoginRegisterModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </AppBar>
  );
};

export default TopBar;
