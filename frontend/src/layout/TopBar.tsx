import React, { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  alpha,
  AppBar,
  Box,
  Button,
  Chip,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import MusicNoteIcon from '@mui/icons-material/MusicNote';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import LinkOffIcon from '@mui/icons-material/LinkOff';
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
  const [walletMenuAnchor, setWalletMenuAnchor] = useState<null | HTMLElement>(null);

  const isLandingPage = location.pathname === '/';

  const handleLogout = () => {
    setWalletMenuAnchor(null);
    logout();
    navigate('/');
  };

  const handleSwitchWallet = async () => {
    setWalletMenuAnchor(null);
    await wallet.switchWallet();
  };

  const handleDisconnectWallet = async () => {
    setWalletMenuAnchor(null);
    await wallet.disconnect();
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
              <>
                <Tooltip title="Switch or disconnect wallet">
                  <Chip
                    size="small"
                    icon={<AccountBalanceWalletIcon />}
                    variant="outlined"
                    clickable
                    onClick={(e) => setWalletMenuAnchor(e.currentTarget)}
                    label={`${shortAddress(wallet.account)} · ${formatEth(wallet.balance)}${wallet.isOrganizer ? ' · owner' : ''}`}
                  />
                </Tooltip>
                <Menu
                  anchorEl={walletMenuAnchor}
                  open={Boolean(walletMenuAnchor)}
                  onClose={() => setWalletMenuAnchor(null)}
                >
                  <MenuItem onClick={handleSwitchWallet} disabled={wallet.connecting}>
                    <ListItemIcon>
                      <SwapHorizIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Switch wallet</ListItemText>
                  </MenuItem>
                  <MenuItem onClick={handleDisconnectWallet}>
                    <ListItemIcon>
                      <LinkOffIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Disconnect wallet</ListItemText>
                  </MenuItem>
                </Menu>
              </>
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
              <Tooltip title="Manage Profile, Wallet & Password">
                <Chip
                  size="small"
                  clickable
                  onClick={() => navigate('/profile')}
                  label={`${user?.email ?? 'Signed in'} · ${user?.role ?? ''}`}
                  sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
                />
              </Tooltip>
              <Button size="small" variant="outlined" color="secondary" onClick={() => navigate('/profile')}>
                Profile
              </Button>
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
