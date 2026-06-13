const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
  },
});

const FMT = (n) => '$' + parseFloat(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DATE = (d) => new Date(d).toLocaleDateString('en-GB', { dateStyle: 'long' });
const NOW  = ()  => new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// ════════════════════════════════════════════════
//  ADMIN EMAIL TEMPLATE (dark, branded)
// ════════════════════════════════════════════════
function adminWrap(title, badge, bodyHtml, ctaText = 'Open Admin Portal →', ctaUrl = '') {
  const url = ctaUrl || `${process.env.FRONTEND_URL || ''}#/admin`;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Helvetica Neue',Arial,sans-serif;background:#0b0e14}
  .outer{padding:40px 16px}
  .card{background:#111722;border:1px solid rgba(255,255,255,0.07);border-radius:14px;max-width:580px;margin:0 auto;overflow:hidden}
  .hdr{background:linear-gradient(135deg,#0f1e3c 0%,#0b0e14 100%);padding:28px 32px;border-bottom:2px solid rgba(59,130,246,0.25)}
  .logo{font-size:19px;font-weight:800;color:#fff;letter-spacing:-.4px}
  .logo em{color:#3b82f6;font-style:normal}
  .badge{display:inline-block;margin-top:10px;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:3px 12px;border-radius:100px}
  .badge-blue{background:rgba(59,130,246,0.12);color:#3b82f6;border:1px solid rgba(59,130,246,0.3)}
  .badge-gold{background:rgba(245,158,11,0.12);color:#f59e0b;border:1px solid rgba(245,158,11,0.3)}
  .body{padding:30px 32px}
  h2{font-size:21px;color:#fff;margin-bottom:10px;font-weight:700}
  .sub{font-size:14px;color:#94a3b8;line-height:1.7;margin-bottom:20px}
  .table{width:100%;border-collapse:collapse;margin-bottom:20px}
  .table tr{border-bottom:1px solid rgba(255,255,255,0.05)}
  .table tr:last-child{border-bottom:none}
  .table td{padding:11px 0;font-size:14px;vertical-align:top}
  .table td:first-child{color:#64748b;width:40%}
  .table td:last-child{color:#e2e8f0;font-weight:600;text-align:right}
  .green{color:#10b981!important}
  .gold{color:#f59e0b!important}
  .red{color:#ef4444!important}
  .blue{color:#3b82f6!important}
  .mono{font-family:monospace;font-size:12px;word-break:break-all}
  .cta{display:inline-block;margin-top:8px;background:#3b82f6;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:13px 28px;border-radius:9px;letter-spacing:-.1px}
  .cta:hover{background:#2563eb}
  .ftr{padding:18px 32px;border-top:1px solid rgba(255,255,255,0.05);font-size:12px;color:#475569;text-align:center;line-height:1.7}
</style></head>
<body><div class="outer"><div class="card">
  <div class="hdr">
    <div class="logo">Express<em>-Group</em> Investment</div>
    <div class="badge ${badge.includes('Withdrawal') ? 'badge-gold' : 'badge-blue'}">${badge}</div>
  </div>
  <div class="body">
    <h2>${title}</h2>
    ${bodyHtml}
    <a href="${url}" class="cta">${ctaText}</a>
  </div>
  <div class="ftr">
    Express-Group Investment &nbsp;·&nbsp; Admin Notification System<br>
    Do not reply to this automated email.
  </div>
</div></div></body></html>`;
}

// ════════════════════════════════════════════════
//  USER EMAIL TEMPLATE (lighter, investor-facing)
// ════════════════════════════════════════════════
function userWrap(title, badgeText, badgeColor, bodyHtml, ctaText = 'View My Dashboard', ctaUrl = '', ctaColor = '#3b82f6') {
  const url = ctaUrl || `${process.env.FRONTEND_URL || ''}`;
  const colors = { blue: '#3b82f6', green: '#10b981', gold: '#f59e0b', red: '#ef4444' };
  const accent = colors[badgeColor] || '#3b82f6';
  return `<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Helvetica Neue',Arial,sans-serif;background:#f1f5f9}
  .outer{padding:40px 16px}
  .card{background:#ffffff;border-radius:16px;max-width:580px;margin:0 auto;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08)}
  .hdr{background:linear-gradient(135deg,#0f1e3c 0%,#1a2e50 100%);padding:32px 36px}
  .logo{font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-.4px}
  .logo em{color:#60a5fa;font-style:normal}
  .tagline{font-size:12px;color:rgba(255,255,255,0.5);margin-top:4px;letter-spacing:.04em}
  .badge{display:inline-block;margin-top:14px;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:4px 14px;border-radius:100px;background:${accent}22;color:${accent};border:1px solid ${accent}44}
  .body{padding:32px 36px}
  h2{font-size:22px;color:#0f172a;margin-bottom:10px;font-weight:800}
  .sub{font-size:15px;color:#475569;line-height:1.8;margin-bottom:24px}
  .info-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:24px}
  .info-row{display:flex;justify-content:space-between;align-items:center;padding:12px 18px;border-bottom:1px solid #e2e8f0}
  .info-row:last-child{border-bottom:none}
  .info-label{font-size:13px;color:#64748b;font-weight:500}
  .info-val{font-size:14px;color:#0f172a;font-weight:700;text-align:right}
  .green{color:#10b981!important}
  .gold{color:#f59e0b!important}
  .blue{color:#3b82f6!important}
  .mono{font-family:monospace;font-size:12px;word-break:break-all}
  .highlight-box{background:${accent}0d;border-left:4px solid ${accent};border-radius:0 8px 8px 0;padding:14px 18px;margin-bottom:24px}
  .highlight-box p{font-size:14px;color:#334155;line-height:1.7;margin:0}
  .cta{display:inline-block;background:${accent};color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:14px 32px;border-radius:10px;letter-spacing:-.1px}
  .divider{height:1px;background:#e2e8f0;margin:24px 0}
  .ftr{padding:20px 36px 28px;background:#f8fafc;border-top:1px solid #e2e8f0}
  .ftr p{font-size:12px;color:#94a3b8;line-height:1.8;text-align:center}
  .ftr a{color:#3b82f6;text-decoration:none}
</style></head>
<body><div class="outer"><div class="card">
  <div class="hdr">
    <div class="logo">Express<em>-Group</em> Investment</div>
    <div class="tagline">Secure · Transparent · Daily Returns</div>
    <div class="badge">${badgeText}</div>
  </div>
  <div class="body">
    <h2>${title}</h2>
    ${bodyHtml}
    <a href="${url}" class="cta">${ctaText}</a>
  </div>
  <div class="ftr">
    <p>You're receiving this because you have an account with Express-Group Investment.<br>
    Questions? Email us at <a href="mailto:expressgroupinvest@gmail.com">expressgroupinvest@gmail.com</a></p>
  </div>
</div></div></body></html>`;
}

// ── Core send helpers ────────────────────────────────────
async function sendToAdmin(subject, html) {
  try {
    await transporter.sendMail({
      from: `"Express-Group Alerts" <${process.env.MAIL_USER}>`,
      to:   process.env.MAIL_TO,
      subject,
      html,
    });
    console.log(`[Mail → Admin] ${subject}`);
  } catch (err) {
    console.error('[Mail → Admin] Failed:', err.message);
  }
}

async function sendToUser(toEmail, subject, html) {
  try {
    await transporter.sendMail({
      from: `"Express-Group Investment" <${process.env.MAIL_USER}>`,
      to:   toEmail,
      subject,
      html,
    });
    console.log(`[Mail → User] ${toEmail} | ${subject}`);
  } catch (err) {
    console.error('[Mail → User] Failed:', err.message);
  }
}

// ════════════════════════════════════════════════
//  ADMIN NOTIFICATIONS
// ════════════════════════════════════════════════

// 1. New deposit submitted → admin
async function notifyNewDeposit({ user, email, plan, amount, method, txid, referrer }) {
  const body = `
    <p class="sub">A new deposit has been submitted and is awaiting your approval.</p>
    <table class="table">
      <tr><td>Investor Name</td><td>${user}</td></tr>
      <tr><td>Email</td><td class="blue">${email}</td></tr>
      <tr><td>Investment Plan</td><td>${plan}</td></tr>
      <tr><td>Amount</td><td class="green">${FMT(amount)}</td></tr>
      <tr><td>Payment Method</td><td>${method}</td></tr>
      <tr><td>Transaction ID</td><td class="mono">${txid}</td></tr>
      ${referrer ? `<tr><td>Referred By</td><td class="blue">${referrer}</td></tr>` : ''}
      <tr><td>Submitted At</td><td>${NOW()}</td></tr>
    </table>`;
  const html = adminWrap(
    'New Deposit Request',
    '💰 Deposit Pending',
    body,
    'Review Deposit →',
    `${process.env.FRONTEND_URL || ''}#/admin/deposits`
  );
  await sendToAdmin(
    `[Express-Group] New ${plan} Deposit — ${user} · ${FMT(amount)}`,
    html
  );
}

// 2. New withdrawal submitted → admin
async function notifyNewWithdrawal({ user, email, amount, method, wallet, net }) {
  const fee = amount * 0.015;
  const body = `
    <p class="sub">A withdrawal request has been submitted and requires your action.</p>
    <table class="table">
      <tr><td>Investor Name</td><td>${user}</td></tr>
      <tr><td>Email</td><td class="blue">${email}</td></tr>
      <tr><td>Amount Requested</td><td class="gold">${FMT(amount)}</td></tr>
      <tr><td>Processing Fee (1.5%)</td><td class="red">−${FMT(fee)}</td></tr>
      <tr><td>Net Payout</td><td class="green">${FMT(net)}</td></tr>
      <tr><td>Payment Method</td><td>${method}</td></tr>
      <tr><td>Wallet Address</td><td class="mono">${wallet}</td></tr>
      <tr><td>Submitted At</td><td>${NOW()}</td></tr>
    </table>`;
  const html = adminWrap(
    'New Withdrawal Request',
    '💸 Withdrawal Pending',
    body,
    'Review Withdrawal →',
    `${process.env.FRONTEND_URL || ''}#/admin/withdrawals`
  );
  await sendToAdmin(
    `[Express-Group] Withdrawal Request — ${user} · ${FMT(amount)}`,
    html
  );
}

// ════════════════════════════════════════════════
//  USER NOTIFICATIONS
// ════════════════════════════════════════════════

// 3. Deposit approved → user
async function notifyDepositApproved({ toEmail, userName, plan, amount, rate, maturityDate }) {
  const dailyEarning = amount * (rate || { Basic: 0.025, Core: 0.035, Premium: 0.05 }[plan] || 0.035);
  const totalReturn  = dailyEarning * 10;
  const body = `
    <p class="sub">Great news, ${userName}! Your deposit has been verified and your <strong>${plan} Plan</strong> investment is now live and earning daily returns.</p>
    <div class="info-box">
      <div class="info-row"><span class="info-label">Investment Plan</span><span class="info-val">${plan}</span></div>
      <div class="info-row"><span class="info-label">Deposit Amount</span><span class="info-val green">${FMT(amount)}</span></div>
      <div class="info-row"><span class="info-label">Daily Return</span><span class="info-val blue">${FMT(dailyEarning)} / day</span></div>
      <div class="info-row"><span class="info-label">Lock-up Period</span><span class="info-val">10 Days</span></div>
      <div class="info-row"><span class="info-label">Projected Total Return</span><span class="info-val green">+${FMT(totalReturn)}</span></div>
      <div class="info-row"><span class="info-label">Maturity Date</span><span class="info-val">${DATE(maturityDate)}</span></div>
    </div>
    <div class="highlight-box">
      <p>💡 Interest is credited to your balance automatically every 24 hours. Log in anytime to track your earnings in real time.</p>
    </div>`;
  await sendToUser(
    toEmail,
    `✅ Your ${plan} deposit of ${FMT(amount)} is now active — Express-Group`,
    userWrap('Your Investment Is Active', '✅ Deposit Approved', 'green', body, 'Track My Earnings →', '', '#10b981')
  );
}

// 4. Withdrawal paid → user
async function notifyWithdrawalPaid({ toEmail, userName, amount, net, method, wallet }) {
  const fee = amount - net;
  const body = `
    <p class="sub">Your withdrawal has been processed and is on its way to your wallet, ${userName}. Please allow up to 24 hours for the transaction to confirm on-chain.</p>
    <div class="info-box">
      <div class="info-row"><span class="info-label">Amount Requested</span><span class="info-val">${FMT(amount)}</span></div>
      <div class="info-row"><span class="info-label">Processing Fee</span><span class="info-val">−${FMT(fee)}</span></div>
      <div class="info-row"><span class="info-label">Amount Sent</span><span class="info-val green">${FMT(net)}</span></div>
      <div class="info-row"><span class="info-label">Payment Method</span><span class="info-val">${method}</span></div>
      <div class="info-row"><span class="info-label">Destination Wallet</span><span class="info-val mono">${wallet}</span></div>
      <div class="info-row"><span class="info-label">Processed At</span><span class="info-val">${NOW()}</span></div>
    </div>
    <div class="highlight-box">
      <p>🔍 You can verify your transaction on a blockchain explorer using your wallet address. If you don't receive funds within 24 hours, contact our support team.</p>
    </div>`;
  await sendToUser(
    toEmail,
    `💸 Withdrawal of ${FMT(net)} sent to your wallet — Express-Group`,
    userWrap('Your Withdrawal Has Been Paid', '💸 Payment Sent', 'gold', body, 'View Transaction History →', '', '#f59e0b')
  );
}

// 5. Welcome email on registration
async function notifyWelcome({ toEmail, userName, refCode }) {
  const refLink = `${process.env.FRONTEND_URL || ''}?ref=${refCode}`;
  const body = `
    <p class="sub">Welcome to Express-Group Investment, ${userName}! Your account is live and ready. Here's how to get started:</p>
    <div class="info-box">
      <div class="info-row"><span class="info-label">Account Name</span><span class="info-val">${userName}</span></div>
      <div class="info-row"><span class="info-label">Your Referral Code</span><span class="info-val blue">${refCode}</span></div>
    </div>
    <div class="highlight-box">
      <p>📌 <strong>Next step:</strong> Choose an investment plan and make your first deposit to start earning daily returns — up to 5% per day for 10 days.</p>
    </div>
    <div class="divider"></div>
    <p style="font-size:13px;color:#64748b;margin-bottom:16px;">Share your referral link and earn <strong>10% bonus</strong> on every deposit your referrals make:</p>
    <p style="font-family:monospace;font-size:12px;background:#f1f5f9;padding:10px 14px;border-radius:8px;color:#0f172a;word-break:break-all;">${refLink}</p>`;
  await sendToUser(
    toEmail,
    `Welcome to Express-Group Investment, ${userName}!`,
    userWrap('Welcome to Express-Group', '🎉 Account Created', 'blue', body, 'Choose My Plan →', '', '#3b82f6')
  );
}

// 6. Password reset link → user
async function notifyPasswordReset({ toEmail, userName, resetUrl }) {
  const body = `
    <p class="sub">We received a request to reset the password for your Express-Group Investment account. Click the button below to choose a new password.</p>
    <div class="info-box">
      <div class="info-row"><span class="info-label">Account</span><span class="info-val">${toEmail}</span></div>
      <div class="info-row"><span class="info-label">Link Expires</span><span class="info-val">1 hour from now</span></div>
    </div>
    <div class="highlight-box">
      <p>⚠️ If you didn't request a password reset, you can safely ignore this email. Your password will not change.</p>
    </div>`;
  await sendToUser(
    toEmail,
    `Reset your Express-Group password`,
    userWrap(
      'Reset Your Password',
      '🔐 Password Reset',
      'blue',
      body,
      'Reset My Password →',
      resetUrl,
      '#3b82f6'
    )
  );
}

module.exports = {
  notifyNewDeposit,
  notifyNewWithdrawal,
  notifyDepositApproved,
  notifyWithdrawalPaid,
  notifyWelcome,
  notifyPasswordReset,
};
