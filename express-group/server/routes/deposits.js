const router   = require('express').Router();
const Deposit  = require('../models/Deposit');
const User     = require('../models/User');
const { auth, adminOnly } = require('../middleware/auth');
const { notifyNewDeposit, notifyDepositApproved } = require('../mailer');

const PLANS = { Basic: 0.025, Core: 0.035, Premium: 0.05 };
const FEE   = 0.015;

// POST /api/deposits — user submits a deposit
router.post('/', auth, async (req, res) => {
  try {
    const { plan, amount, method, txid } = req.body;
    if (!plan || !amount || !method || !txid) return res.status(400).json({ error: 'All fields required.' });
    if (!PLANS[plan]) return res.status(400).json({ error: 'Invalid plan.' });
    if (amount < 1) return res.status(400).json({ error: 'Invalid amount.' });

    const user = await User.findById(req.user._id);
    const deposit = await Deposit.create({
      user: user._id,
      plan,
      rate: PLANS[plan],
      amount: parseFloat(amount),
      method,
      txid: txid.trim(),
      referrerId: user.referredBy || null,
    });

    // Fire email notification to admin (non-blocking)
    const referrer = user.referredBy ? await User.findById(user.referredBy) : null;
    notifyNewDeposit({
      user:     user.name,
      email:    user.email,
      plan,
      amount,
      method,
      txid,
      referrer: referrer?.name || null,
    });

    res.status(201).json({ message: 'Deposit submitted. Awaiting admin approval.', deposit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/deposits/mine — user's own deposits
router.get('/mine', auth, async (req, res) => {
  try {
    const deposits = await Deposit.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(deposits);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// ── Admin routes ─────────────────────────────────────────

// GET /api/deposits — all deposits (admin)
router.get('/', auth, adminOnly, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status && status !== 'all' ? { status } : {};
    const deposits = await Deposit.find(filter)
      .populate('user', 'name email')
      .populate('referrerId', 'name email')
      .sort({ createdAt: -1 });
    res.json(deposits);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// PATCH /api/deposits/:id/approve — admin approves
router.patch('/:id/approve', auth, adminOnly, async (req, res) => {
  try {
    const deposit = await Deposit.findById(req.params.id).populate('user');
    if (!deposit) return res.status(404).json({ error: 'Deposit not found.' });
    if (deposit.status !== 'pending') return res.status(400).json({ error: 'Already processed.' });

    const now = new Date();
    const maturity = new Date(now);
    maturity.setDate(maturity.getDate() + 10);

    deposit.status      = 'active';
    deposit.startDate   = now;
    deposit.maturityDate = maturity;
    await deposit.save();

    // Activate plan on user
    const user = await User.findById(deposit.user._id);
    user.plan          = deposit.plan;
    user.planRate      = deposit.rate;
    user.planStartDate = now;
    user.planMaturity  = maturity;
    user.activeDeposit += deposit.amount;
    user.balance       += deposit.amount;
    await user.save();

    // Credit 10% referral bonus to referrer
    if (deposit.referrerId) {
      const referrer = await User.findById(deposit.referrerId);
      if (referrer) {
        const bonus = deposit.amount * 0.10;
        referrer.referralBonus += bonus;
        referrer.balance       += bonus;
        referrer.referralCount += 1;
        await referrer.save();
      }
    }

    // Notify user their deposit is approved
    notifyDepositApproved({
      toEmail:      deposit.user.email,
      userName:     deposit.user.name,
      plan:         deposit.plan,
      amount:       deposit.amount,
      rate:         deposit.rate,
      maturityDate: maturity,
    });

    res.json({ message: 'Deposit approved. Plan activated.', deposit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// PATCH /api/deposits/:id/reject — admin rejects
router.patch('/:id/reject', auth, adminOnly, async (req, res) => {
  try {
    const deposit = await Deposit.findById(req.params.id);
    if (!deposit) return res.status(404).json({ error: 'Deposit not found.' });
    if (deposit.status !== 'pending') return res.status(400).json({ error: 'Already processed.' });
    deposit.status = 'rejected';
    await deposit.save();
    res.json({ message: 'Deposit rejected.' });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
