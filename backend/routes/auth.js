// routes/auth.js
// Thin wrapper around Supabase Auth for register/login, plus a role-promotion
// endpoint. Drop into backend/routes/auth.js

const express = require('express');
const supabase = require('../supabaseClient'); // SERVICE ROLE key client
const { createClient } = require('@supabase/supabase-js');

// Fresh client per sign-in/sign-up so a user's session never sticks to the shared service client
function authClient() {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
// Creates a Supabase Auth account. The DB trigger (see
// sql/auto_create_profile_trigger.sql) automatically creates the matching
// public.users row with role = 'attendee'.
router.post('/register', async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'full_name, email, and password are required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const { data, error } = await authClient().auth.signUp({
      email,
      password,
      options: { data: { full_name } }, // lands in raw_user_meta_data, read by the trigger
    });

    if (error) return res.status(400).json({ error: error.message });

    // If email confirmation is ON in your Supabase Auth settings, session will
    // be null here until the user clicks the confirmation link.
    return res.status(201).json({
      user: data.user,
      session: data.session, // contains access_token if email confirmation is OFF
    });
  } catch (err) {
    console.error('[auth/register]', err.message);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required.' });
    }

    const { data, error } = await authClient().auth.signInWithPassword({ email, password });

    if (error) return res.status(401).json({ error: 'Invalid email or password.' });

        const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('id, full_name, email, role')
      .eq('id', data.user.id)
      .single();

    return res.json({
      user: profile,
      access_token: data.session.access_token, // send this as "Bearer <token>" on future requests
      refresh_token: data.session.refresh_token,
    });
  } catch (err) {
    console.error('[auth/login]', err.message);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  return res.json({ user: req.user });
});

// POST /api/auth/link-wallet
// Links the logged-in user's Supabase account to their MetaMask address.
// Call this right after connectWallet() succeeds on the frontend.
router.post('/link-wallet', requireAuth, async (req, res) => {
  const { walletAddress } = req.body;

  if (!walletAddress || !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
    return res.status(400).json({ error: 'A valid walletAddress is required.' });
  }

  try {
    const { data: existing, error: existingError } = await supabase
      .from('users')
      .select('id')
      .eq('wallet_address', walletAddress.toLowerCase())
      .neq('id', req.user.id)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existing) {
      return res.status(409).json({ error: 'This wallet is already linked to another account.' });
    }

    const { data, error } = await supabase
      .from('users')
      .update({ wallet_address: walletAddress.toLowerCase() })
      .eq('id', req.user.id)
      .select('id, full_name, email, role, wallet_address')
      .single();

    if (error) throw error;

    return res.json({ message: 'Wallet linked successfully.', user: data });
  } catch (err) {
    console.error('[auth/link-wallet]', err.message);
    return res.status(500).json({ error: 'Could not link wallet.' });
  }
});

// PATCH /api/auth/users/:id/role  — admin-only
router.patch('/users/:id/role', requireAuth, requireRole('admin'), async (req, res) => {
  const { role } = req.body;
  const validRoles = ['attendee', 'staff', 'organizer', 'admin'];

  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: `role must be one of: ${validRoles.join(', ')}` });
  }

  const { data, error } = await supabase
    .from('users')
    .update({ role })
    .eq('id', req.params.id)
    .select('id, full_name, email, role')
    .single();

  if (error) return res.status(500).json({ error: 'Could not update role.' });
  return res.json({ user: data });
});

// GET /api/auth/profile
router.get('/profile', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, role, wallet_address, mobile_number')
      .eq('id', req.user.id)
      .single();
    if (error) throw error;
    return res.json({ profile: data });
  } catch (err) {
    console.error('[GET /auth/profile]', err.message);
    return res.status(500).json({ error: 'Could not load profile.' });
  }
});

// PATCH /api/auth/profile (update full_name, mobile_number, or wallet_address)
router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const { full_name, mobile_number, wallet_address } = req.body || {};
    const updates = {};

    if (typeof full_name === 'string' && full_name.trim()) {
      updates.full_name = full_name.trim();
    }
    if (mobile_number !== undefined) {
      updates.mobile_number = mobile_number ? String(mobile_number).trim() : null;
    }
    if (wallet_address !== undefined) {
      const cleanWallet = wallet_address ? String(wallet_address).trim().toLowerCase() : null;
      if (cleanWallet && !/^0x[a-f0-9]{40}$/.test(cleanWallet)) {
        return res.status(400).json({ error: 'Invalid Ethereum wallet address format (must be 0x... 42 chars).' });
      }
      if (cleanWallet) {
        const { data: existing } = await supabase
          .from('users')
          .select('id')
          .eq('wallet_address', cleanWallet)
          .neq('id', req.user.id)
          .maybeSingle();
        if (existing) {
          return res.status(409).json({ error: 'This wallet address is already linked to another account.' });
        }
      }
      updates.wallet_address = cleanWallet;
    }

    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', req.user.id)
      .select('id, full_name, email, role, wallet_address, mobile_number')
      .single();

    if (error) throw error;
    return res.json({ message: 'Profile updated successfully.', profile: data });
  } catch (err) {
    console.error('[PATCH /auth/profile]', err.message);
    return res.status(500).json({ error: err.message || 'Could not update profile.' });
  }
});

// POST /api/auth/change-password
router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }

    // Verify current password first
    const { error: signInErr } = await authClient().auth.signInWithPassword({
      email: req.user.email,
      password: currentPassword,
    });
    if (signInErr) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    const { error: updateErr } = await supabase.auth.admin.updateUserById(req.user.id, {
      password: newPassword,
    });
    if (updateErr) throw updateErr;

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('[POST /auth/change-password]', err.message);
    return res.status(500).json({ error: err.message || 'Could not change password.' });
  }
});


module.exports = router;