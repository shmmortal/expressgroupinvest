const cron    = require('node-cron');
const Deposit = require('./models/Deposit');
const User    = require('./models/User');

/**
 * Runs every day at 00:05 UTC.
 * For each active deposit:
 *   1. Calculate daily interest = amount × rate
 *   2. Credit to user balance and totalEarned
 *   3. If today >= maturityDate, mark deposit as matured
 */
function startInterestEngine() {
  console.log('[Cron] Interest engine scheduled — runs daily at 00:05 UTC');

  cron.schedule('5 0 * * *', async () => {
    console.log('[Cron] Running daily interest payout —', new Date().toISOString());
    try {
      const activeDeposits = await Deposit.find({ status: 'active' }).populate('user');
      let credited = 0;

      for (const deposit of activeDeposits) {
        const user = await User.findById(deposit.user._id);
        if (!user) continue;

        const dailyInterest = parseFloat((deposit.amount * deposit.rate).toFixed(2));

        // Credit interest
        user.balance     += dailyInterest;
        user.totalEarned += dailyInterest;
        deposit.interestPaid += dailyInterest;
        credited++;

        // Check maturity
        const now = new Date();
        if (now >= new Date(deposit.maturityDate)) {
          deposit.status = 'matured';
          user.plan          = 'None';
          user.planRate      = 0;
          user.activeDeposit = Math.max(0, user.activeDeposit - deposit.amount);
          console.log(`[Cron] Deposit ${deposit._id} matured for user ${user.name}`);
        }

        await Promise.all([user.save(), deposit.save()]);
      }

      console.log(`[Cron] Interest run complete. Credited ${credited} deposit(s).`);
    } catch (err) {
      console.error('[Cron] Interest engine error:', err.message);
    }
  }, { timezone: 'UTC' });
}

module.exports = { startInterestEngine };
