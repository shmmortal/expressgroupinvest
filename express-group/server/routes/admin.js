const router = require('express').Router();
const User   = require('../models/User');
const { auth, adminOnly } = require('../middleware/auth');

// GET /api/admin/users
router.get('/users', auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/admin/stats — overview numbers
router.get('/stats', auth, adminOnly, async (req, res) => {
  try {
    const User       = require('../models/User');
    const Deposit    = require('../models/Deposit');
    const Withdrawal = require('../models/Withdrawal');

    const [totalUsers, deposits, withdrawals] = await Promise.all([
      User.countDocuments(),
      Deposit.find(),
      Withdrawal.find(),
    ]);

    const totalDeposited  = deposits.filter(d=>d.status==='active').reduce((a,d)=>a+d.amount,0);
    const pendingDeposits = deposits.filter(d=>d.status==='pending').length;
    const pendingWd       = withdrawals.filter(w=>w.status==='pending').length;
    const activePlans     = deposits.filter(d=>d.status==='active').length;

    res.json({ totalUsers, totalDeposited, pendingDeposits, pendingWd, activePlans });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// PATCH /api/admin/users/:id/toggle-admin
router.patch('/users/:id/toggle-admin', auth, adminOnly, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    // Prevent self-demotion
    if (user._id.equals(req.user._id)) return res.status(400).json({ error: 'Cannot change your own admin status.' });
    user.isAdmin = !user.isAdmin;
    await user.save();
    res.json({ message: `${user.name} is now ${user.isAdmin ? 'an admin' : 'a regular user'}.`, isAdmin: user.isAdmin });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
