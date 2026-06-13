const mongoose = require('mongoose');

const depositSchema = new mongoose.Schema({
  user:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan:       { type: String, enum: ['Basic','Core','Premium'], required: true },
  rate:       { type: Number, required: true },   // daily rate as decimal
  amount:     { type: Number, required: true },
  method:     { type: String, enum: ['BTC','USDT'], required: true },
  txid:       { type: String, required: true, trim: true },
  referrerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status:     { type: String, enum: ['pending','active','rejected','matured'], default: 'pending' },
  startDate:  { type: Date, default: null },
  maturityDate:{ type: Date, default: null },
  interestPaid:{ type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Deposit', depositSchema);
