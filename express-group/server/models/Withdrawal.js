const mongoose = require('mongoose');

const withdrawalSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount:  { type: Number, required: true },
  fee:     { type: Number, required: true },
  net:     { type: Number, required: true },
  method:  { type: String, enum: ['BTC','USDT'], required: true },
  wallet:  { type: String, required: true, trim: true },
  status:  { type: String, enum: ['pending','paid','rejected'], default: 'pending' },
  processedAt: { type: Date, default: null },
  note:    { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Withdrawal', withdrawalSchema);
