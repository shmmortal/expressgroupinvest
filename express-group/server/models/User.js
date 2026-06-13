const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const crypto   = require('crypto');

const userSchema = new mongoose.Schema({
  name:          { type: String, required: true, trim: true },
  email:         { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:      { type: String, required: true },
  isAdmin:       { type: Boolean, default: false },
  plan:          { type: String, enum: ['None','Basic','Core','Premium'], default: 'None' },
  planRate:      { type: Number, default: 0 },          // daily % as decimal e.g. 0.035
  planStartDate: { type: Date, default: null },
  planMaturity:  { type: Date, default: null },
  balance:       { type: Number, default: 0 },
  activeDeposit: { type: Number, default: 0 },
  totalEarned:   { type: Number, default: 0 },
  referralBonus: { type: Number, default: 0 },
  referralCount: { type: Number, default: 0 },
  refCode:            { type: String, unique: true },
  referredBy:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  resetToken:         { type: String, default: null },   // hashed reset token
  resetTokenExpires:  { type: Date,   default: null },   // 1-hour TTL
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function(plain) {
  return bcrypt.compare(plain, this.password);
};

// Generate a secure reset token, store its hash, return the raw token for the link
userSchema.methods.generateResetToken = function() {
  const raw   = crypto.randomBytes(32).toString('hex');
  this.resetToken        = crypto.createHash('sha256').update(raw).digest('hex');
  this.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  return raw; // sent in the email link
};

// Check a raw token against the stored hash and expiry
userSchema.methods.verifyResetToken = function(raw) {
  const hashed = crypto.createHash('sha256').update(raw).digest('hex');
  return (
    this.resetToken === hashed &&
    this.resetTokenExpires &&
    this.resetTokenExpires > new Date()
  );
};

// Generate referral code
userSchema.pre('validate', function(next) {
  if (!this.refCode) {
    this.refCode = 'REF-' + Math.random().toString(36).substr(2, 6).toUpperCase();
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
