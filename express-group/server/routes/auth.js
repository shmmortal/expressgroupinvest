const router  = require('express').Router();
const jwt     = require('jsonwebtoken');
const bcrypt  = require('bcryptjs');
const User    = require('../models/User');
const { auth } = require('../middleware/auth');
const { notifyWelcome, notifyPasswordReset } = require('../mailer');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, refCode } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields required.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be 8+ characters.' });

    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'Email already registered.' });

    // Resolve referrer
    let referredBy = null;
    if (refCode) {
      const referrer = await User.findOne({ refCode: refCode.toUpperCase() });
      if (referrer) referredBy = referrer._id;
    }

    const user = await User.create({ name, email, password, referredBy });

    // Send welcome email (non-blocking)
    notifyWelcome({ toEmail: email, userName: name, refCode: user.refCode });

    res.status(201).json({ token: sign(user._id), user: { id: user._id, name: user.name, email: user.email, isAdmin: user.isAdmin, refCode: user.refCode } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required.' });

    // Admin shortcut — credentials from env
    if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
      let admin = await User.findOne({ email });
      if (!admin) {
        admin = await User.create({ name: 'Admin', email, password, isAdmin: true });
      } else if (!admin.isAdmin) {
        admin.isAdmin = true;
        await admin.save();
      }
      return res.json({ token: sign(admin._id), user: { id: admin._id, name: admin.name, email: admin.email, isAdmin: true, refCode: admin.refCode } });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials.' });
    const match = await user.comparePassword(password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials.' });

    res.json({ token: sign(user._id), user: { id: user._id, name: user.name, email: user.email, isAdmin: user.isAdmin, refCode: user.refCode } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/auth/me — get current user profile + balances
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/forgot-password
// Always responds with the same message to prevent email enumeration
router.post('/forgot-password', async (req, res) => {
  const SAFE_MSG = { message: 'If that email is registered, a reset link has been sent.' };
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.json(SAFE_MSG); // don't reveal whether email exists

    const rawToken = user.generateResetToken();
    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL || ''}#/reset-password?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

    await notifyPasswordReset({
      toEmail:  user.email,
      userName: user.name,
      resetUrl,
    });

    res.json(SAFE_MSG);
  } catch (err) {
    console.error('[forgot-password]', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, token, password } = req.body;
    if (!email || !token || !password) return res.status(400).json({ error: 'All fields required.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be 8+ characters.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(400).json({ error: 'Invalid or expired reset link.' });

    if (!user.verifyResetToken(token)) {
      return res.status(400).json({ error: 'This reset link is invalid or has expired. Please request a new one.' });
    }

    // Set new password (pre-save hook will hash it)
    user.password           = password;
    user.resetToken         = null;
    user.resetTokenExpires  = null;
    await user.save();

    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    console.error('[reset-password]', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
