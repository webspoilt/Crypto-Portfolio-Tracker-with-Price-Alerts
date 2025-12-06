const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  cryptoId: {
    type: String,
    required: [true, 'Cryptocurrency ID is required'],
    lowercase: true
  },
  cryptoSymbol: {
    type: String,
    required: [true, 'Cryptocurrency symbol is required'],
    uppercase: true
  },
  cryptoName: {
    type: String,
    required: [true, 'Cryptocurrency name is required']
  },
  cryptoImage: {
    type: String
  },
  type: {
    type: String,
    enum: ['buy', 'sell'],
    required: true,
    default: 'buy'
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [0, 'Quantity must be positive']
  },
  pricePerUnit: {
    type: Number,
    required: [true, 'Price per unit is required'],
    min: [0, 'Price must be positive']
  },
  totalValue: {
    type: Number,
    required: true
  },
  transactionDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  fees: {
    type: Number,
    default: 0,
    min: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for better query performance
transactionSchema.index({ user: 1, cryptoId: 1 });
transactionSchema.index({ user: 1, transactionDate: -1 });

// Calculate total value before saving
transactionSchema.pre('save', function(next) {
  this.totalValue = this.quantity * this.pricePerUnit + (this.fees || 0);
  next();
});

module.exports = mongoose.model('Transaction', transactionSchema);