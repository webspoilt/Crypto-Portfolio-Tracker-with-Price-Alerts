const mongoose = require('mongoose');

const portfolioSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  holdings: [{
    cryptoId: {
      type: String,
      required: true
    },
    cryptoSymbol: {
      type: String,
      required: true,
      uppercase: true
    },
    cryptoName: {
      type: String,
      required: true
    },
    cryptoImage: {
      type: String
    },
    totalQuantity: {
      type: Number,
      required: true,
      default: 0
    },
    averageBuyPrice: {
      type: Number,
      required: true,
      default: 0
    },
    totalInvested: {
      type: Number,
      required: true,
      default: 0
    },
    currentValue: {
      type: Number,
      default: 0
    },
    unrealizedPnL: {
      type: Number,
      default: 0
    },
    unrealizedPnLPercentage: {
      type: Number,
      default: 0
    },
    allocationPercentage: {
      type: Number,
      default: 0
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    },
    transactions: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction'
    }]
  }],
  portfolioMetrics: {
    totalValue: {
      type: Number,
      default: 0
    },
    totalInvested: {
      type: Number,
      default: 0
    },
    totalPnL: {
      type: Number,
      default: 0
    },
    totalPnLPercentage: {
      type: Number,
      default: 0
    },
    bestPerformer: {
      cryptoId: { type: String },
      cryptoName: { type: String },
      cryptoSymbol: { type: String },
      percentage: { type: Number }
    },
    worstPerformer: {
      cryptoId: { type: String },
      cryptoName: { type: String },
      cryptoSymbol: { type: String },
      percentage: { type: Number }
    },
    diversificationScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    assetCount: {
      type: Number,
      default: 0
    }
  },
  lastPriceUpdate: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
portfolioSchema.index({ user: 1 });

// Update timestamp on save
portfolioSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Methods to calculate portfolio metrics
portfolioSchema.methods.calculateMetrics = function() {
  const metrics = {
    totalValue: 0,
    totalInvested: 0,
    totalPnL: 0,
    totalPnLPercentage: 0,
    bestPerformer: null,
    worstPerformer: null,
    assetCount: this.holdings.length
  };

  if (this.holdings.length === 0) return metrics;

  // Calculate total values
  this.holdings.forEach(holding => {
    if (holding.totalQuantity > 0) {
      metrics.totalValue += holding.currentValue || 0;
      metrics.totalInvested += holding.totalInvested;
      metrics.totalPnL += holding.unrealizedPnL || 0;
    }
  });

  metrics.totalPnLPercentage = metrics.totalInvested > 0
    ? (metrics.totalPnL / metrics.totalInvested) * 100
    : 0;

  // Find best and worst performers
  const performers = this.holdings
    .filter(h => h.totalQuantity > 0)
    .map(h => ({
      cryptoId: h.cryptoId,
      cryptoName: h.cryptoName,
      cryptoSymbol: h.cryptoSymbol,
      percentage: h.unrealizedPnLPercentage || 0
    }))
    .sort((a, b) => b.percentage - a.percentage);

  if (performers.length > 0) {
    metrics.bestPerformer = performers[0];
    metrics.worstPerformer = performers[performers.length - 1];
  }

  // Calculate diversification score (simpler version)
  if (metrics.totalValue > 0) {
    const topAllocation = Math.max(...this.holdings.map(h => h.allocationPercentage || 0));
    metrics.diversificationScore = Math.max(0, 100 - topAllocation);
  }

  return metrics;
};

// Update portfolio with current prices
portfolioSchema.methods.updateWithPrices = function(priceData) {
  let hasUpdates = false;

  this.holdings.forEach(holding => {
    const price = priceData[holding.cryptoId];
    if (price && price.usd) {
      holding.currentValue = holding.totalQuantity * price.usd;
      holding.unrealizedPnL = holding.currentValue - holding.totalInvested;
      holding.unrealizedPnLPercentage = holding.totalInvested > 0
        ? (holding.unrealizedPnL / holding.totalInvested) * 100
        : 0;
      holding.lastUpdated = new Date();
      hasUpdates = true;
    }
  });

  if (hasUpdates) {
    // Recalculate allocation percentages
    const totalValue = this.holdings.reduce((sum, h) => sum + (h.currentValue || 0), 0);
    this.holdings.forEach(holding => {
      holding.allocationPercentage = totalValue > 0
        ? (holding.currentValue / totalValue) * 100
        : 0;
    });

    this.portfolioMetrics = this.calculateMetrics();
    this.lastPriceUpdate = new Date();
  }

  return hasUpdates;
};

module.exports = mongoose.model('Portfolio', portfolioSchema);
