import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import LockIcon from '@mui/icons-material/Lock';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { apiRequest } from '../../lib/api';
import { useAuth } from './AuthContext';
import { useWallet } from '../wallet/WalletProvider';

const ProfilePage: React.FC = () => {
  const { accessToken, isAuthenticated, user } = useAuth();
  const { account, isConnected } = useWallet();

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwNotice, setPwNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    apiRequest<{ profile: any }>('/auth/profile', { token: accessToken })
      .then(({ profile }) => {
        setFullName(profile.full_name || '');
        setMobileNumber(profile.mobile_number || '');
        setWalletAddress(profile.wallet_address || '');
      })
      .catch(() => {});
  }, [accessToken]);

  if (!isAuthenticated) {
    return <Alert severity="info">Please log in to manage your profile and security settings.</Alert>;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    setProfileBusy(true);
    setProfileNotice(null);
    try {
      const res = await apiRequest<{ message: string; profile: any }>('/auth/profile', {
        method: 'PATCH',
        token: accessToken,
        body: { full_name: fullName, mobile_number: mobileNumber, wallet_address: walletAddress },
      });
      setWalletAddress(res.profile.wallet_address || '');
      setProfileNotice({ type: 'success', text: res.message || 'Profile updated.' });
    } catch (err: any) {
      setProfileNotice({ type: 'error', text: err?.message || 'Failed to update profile.' });
    } finally {
      setProfileBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    if (newPassword !== confirmPassword) {
      setPwNotice({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setPwBusy(true);
    setPwNotice(null);
    try {
      const res = await apiRequest<{ message: string }>('/auth/change-password', {
        method: 'POST',
        token: accessToken,
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwNotice({ type: 'success', text: res.message || 'Password changed.' });
    } catch (err: any) {
      setPwNotice({ type: 'error', text: err?.message || 'Failed to change password.' });
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 680, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography variant="h4" fontWeight={800}>
          Account & Profile Manager
        </Typography>
        <Typography color="text.secondary">
          Manage your personal details, mobile number, linked Web3 wallet address, and password.
        </Typography>
      </Box>

      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent component="form" onSubmit={handleSaveProfile} sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack direction="row" spacing={1} alignItems="center">
                <PersonIcon color="secondary" />
                <Typography variant="h6" fontWeight={700}>
                  Profile & Wallet Details
                </Typography>
              </Stack>
              <Chip size="small" label={`Role: ${user?.role ?? 'attendee'}`} color="primary" />
            </Stack>

            {profileNotice && <Alert severity={profileNotice.type}>{profileNotice.text}</Alert>}

            <TextField label="Email Address" value={user?.email || ''} disabled fullWidth size="small" />
            <TextField
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              fullWidth
              size="small"
            />
            <TextField
              label="Mobile Number (for GCash / Maya / SMS notifications)"
              placeholder="0917-123-4567"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              fullWidth
              size="small"
            />

            <Divider />

            <Stack spacing={1}>
              <Stack direction="row" spacing={1} alignItems="center">
                <AccountBalanceWalletIcon fontSize="small" color="secondary" />
                <Typography variant="subtitle2" fontWeight={700}>
                  Linked Ethereum Wallet Address (Optional)
                </Typography>
              </Stack>
              <TextField
                placeholder="0x... (leave blank to unlink wallet)"
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                fullWidth
                size="small"
              />
              <Stack direction="row" spacing={1}>
                {isConnected && account && (
                  <Button size="small" variant="outlined" onClick={() => setWalletAddress(account)}>
                    Use Connected MetaMask ({account.slice(0, 6)}...{account.slice(-4)})
                  </Button>
                )}
                {walletAddress && (
                  <Button size="small" color="warning" onClick={() => setWalletAddress('')}>
                    Unlink / Clear Address
                  </Button>
                )}
              </Stack>
            </Stack>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="contained" color="secondary" disabled={profileBusy} sx={{ fontWeight: 700 }}>
                {profileBusy ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent component="form" onSubmit={handleChangePassword} sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" spacing={1} alignItems="center">
              <LockIcon color="secondary" />
              <Typography variant="h6" fontWeight={700}>
                Change Password
              </Typography>
            </Stack>

            {pwNotice && <Alert severity={pwNotice.type}>{pwNotice.text}</Alert>}

            <TextField
              type="password"
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              fullWidth
              size="small"
            />
            <TextField
              type="password"
              label="New Password (minimum 8 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              fullWidth
              size="small"
            />
            <TextField
              type="password"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              fullWidth
              size="small"
            />

            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="outlined" color="secondary" disabled={pwBusy} sx={{ fontWeight: 700 }}>
                {pwBusy ? 'Updating...' : 'Update Password'}
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};

export default ProfilePage;
