const router     = require('express').Router();
const Withdrawal = require('../models/Withdrawal');
const User       = require('../models/User');
const { auth, adminOnly } = require('../middleware/auth');
const { notifyNewWithdrawal, notifyWithdrawalPaid } = require('../mailer');

const FEE = 0.015;

// POST /api/withdrawals — user requests withdrawal
router.post('/', auth, async (req, res) => {
  try {
    const { amount, method, wallet } = req.body;
    if (!amount || !method || !wallet) return res.status(400).json({ error: 'All fields required.' });

    const user = await User.findById(req.user._id);
    const amt  = parseFloat(amount);
    if (amt <= 0) return res.status(400).json({ error: 'Invalid amount.' });
    if (amt > user.balance) return res.status(400).json({ error: 'Insufficient balance.' });

    const fee = parseFloat((amt * FEE).toFixed(2));
    const net = parseFloat((amt - fee).toFixed(2));

    // Reserve the amount (deduct pending from balance)
    user.balance -= amt;
    await user.save();

    const withdrawal = await Withdrawal.create({
      user: user._id,
      amount: amt,
      fee,
      net,
      method,
      wallet: wallet.trim(),
    });

    // Fire email notification to admin (non-blocking)
    notifyNewWithdrawal({
      user:   user.name,
      email:  user.email,
      amount: amt,
      method,
      wallet,
      net,
    });

    res.status(201).json({ message: 'Withdrawal request submitted. Awaiting admin approval.', withdrawal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/withdrawals/mine — user's own withdrawals
router.get('/mine', auth, async (req, res) => {
  try {
    const withdrawals = await Withdrawal.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(withdrawals);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// ── Admin routes ─────────────────────────────────────────

// GET /api/withdrawals — all (admin)
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'all' ? { status } : {};
    const withdrawals = await Withdrawal.find(filter)
      .populate('user', 'name email balance')
      .sort({ createdAt: -1 });
    res.json(withdrawals);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// PATCH /api/withdrawals/:id/approve — mark as paid
router.patch('/:id/approve', auth, adminOnly, async (req, res) => {
  try {
    const wd = await Withdrawal.findById(req.params.id);
    if (!wd) return res.status(404).json({ error: 'Withdrawal not found.' });
    if (wd.status !== 'pending') return res.status(400).json({ error: 'Already processed.' });

    wd.status      = 'paid';
    wd.processedAt = new Date();
    await wd.save();

    // Notify user their payout has been sent
    const user = await User.findById(wd.user).select('name email');
    if (user) {
      notifyWithdrawalPaid({
        toEmail: user.email,
        userName: user.name,
        amount:  wd.amount,
        net:     wd.net,
        method:  wd.method,
        wallet:  wd.wallet,
      });
    }

    // Balance was already deducted on submission — nothing more to do
    res.json({ message: 'Withdrawal marked as paid.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// PATCH /api/withdrawals/:id/reject — reject and refund
router.patch('/:id/reject', auth, adminOnly, async (req, res) => {
  try {
    const wd = await Withdrawal.findById(req.params.id).populate('user');
    if (!wd) return res.status(404).json({ error: 'Withdrawal not found.' });
    if (wd.status !== 'pending') return res.status(400).json({ error: 'Already processed.' });

    wd.status      = 'rejected';
    wd.processedAt = new Date();
    wd.note        = req.body.note || 'Rejected by admin.';
    await wd.save();

    // Refund the full requested amount back to user balance
    const user = await User.findById(wd.user._id);
    if (user) {
      user.balance += wd.amount;
      await user.save();
    }

    res.json({ message: `Withdrawal rejected. $${wd.amount} refunded to ${wd.user?.name || 'user'}.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
