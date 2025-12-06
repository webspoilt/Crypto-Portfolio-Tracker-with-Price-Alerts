const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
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
  alertType: {
    type: String,
    enum: [
      'price_above',      // Trigger when price goes above target
      'price_below',      // Trigger when price goes below target
      'percentage_up',    // Trigger on percentage increase (24h)
      'percentage_down',  // Trigger on percentage decrease (24h)
      'volume_above',     // Trigger when volume exceeds target
      'volume_below',     // Trigger when volume goes below target
      'marketcap_above',  // Trigger when market cap exceeds target
      'marketcap_below'   // Trigger when market cap goes below target
    ],
    required: true
  },
  targetValue: {
    type: Number,
    required: [true, 'Target value is required']
  },
  currentValue: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isTriggered: {
    type: Boolean,
    default: false
  },
  lastTriggered: {
    type: Date
  },
  triggerCount: {
    type: Number,
    default: 0
  },
  cooldownMinutes: {
    type: Number,
    default: 5, // 5 minutes cooldown to prevent spam
    min: 1,
    max: 1440 // Max 24 hours
  },
  notificationMethods: {
    push: { type: Boolean, default: true },
    email: { type: Boolean, default: false },
    sms: { type: Boolean, default: false },
    webhook: {
      enabled: { type: Boolean, default: false },
      url: { type: String },
      method: { type: String, enum: ['GET', 'POST'], default: 'POST' }
    }
  },
  alertHistory: [{
    triggeredAt: {
      type: Date,
      required: true
    },
    triggerValue: {
      type: Number,
      required: true
    },
    conditionMet: {
      type: Boolean,
      required: true
    },
    notificationSent: {
      type: Boolean,
      default: false
    }
  }],
  metadata: {
    priceChange24h: { type: Number },
    marketCap: { type: Number },
    volume24h: { type: Number },
    lastUpdated: { type: Date, default: Date.now }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date, default: Date.now
  }
});

// Indexes for better query performance
alertSchema.index({ user: 1, isActive: 1 });
alertSchema.index({ user: 1, cryptoId: 1 });
alertSchema.index({ isActive: 1, alertType: 1 });

// Update timestamp on save
alertSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to check if alert should trigger
alertSchema.methods.shouldTrigger = function(currentPriceData) {
  if (!this.isActive || this.isTriggered) {
    return { shouldTrigger: false, reason: 'Alert is inactive or already triggered' };
  }

  // Check cooldown period
  if (this.lastTriggered && this.cooldownMinutes > 0) {
    const cooldownMs = this.cooldownMinutes * 60 * 1000;
    const timeSinceLastTrigger = Date.now() - this.lastTriggered.getTime();
    if (timeSinceLastTrigger < cooldownMs) {
      const remainingMinutes = Math.ceil((cooldownMs - timeSinceLastTrigger) / (60 * 1000));
      return { 
        shouldTrigger: false, 
        reason: `Cooldown period: ${remainingMinutes} minutes remaining` 
      };
    }
  }

  const currentPrice = currentPriceData[this.cryptoId];
  if (!currentPrice) {
    return { shouldTrigger: false, reason: 'Price data not available' };
  }

  let conditionMet = false;
  let triggerValue = 0;

  switch (this.alertType) {
    case 'price_above':
      conditionMet = currentPrice.usd >= this.targetValue;
      triggerValue = currentPrice.usd;
      break;

    case 'price_below':
      conditionMet = currentPrice.usd <= this.targetValue;
      triggerValue = currentPrice.usd;
      break;

    case 'percentage_up':
      conditionMet = (currentPrice.usd_24h_change || 0) >= this.targetValue;
      triggerValue = currentPrice.usd_24h_change || 0;
      break;

    case 'percentage_down':
      conditionMet = (currentPrice.usd_24h_change || 0) <= -this.targetValue;
      triggerValue = currentPrice.usd_24h_change || 0;
      break;

    case 'volume_above':
      conditionMet = (currentPrice.usd_24h_vol || 0) >= this.targetValue;
      triggerValue = currentPrice.usd_24h_vol || 0;
      break;

    case 'volume_below':
      conditionMet = (currentPrice.usd_24h_vol || 0) <= this.targetValue;
      triggerValue = currentPrice.usd_24h_vol || 0;
      break;

    case 'marketcap_above':
      conditionMet = (currentPrice.usd_market_cap || 0) >= this.targetValue;
      triggerValue = currentPrice.usd_market_cap || 0;
      break;

    case 'marketcap_below':
      conditionMet = (currentPrice.usd_market_cap || 0) <= this.targetValue;
      triggerValue = currentPrice.usd_market_cap || 0;
      break;

    default:
      return { shouldTrigger: false, reason: 'Unknown alert type' };
  }

  return {
    shouldTrigger: conditionMet,
    triggerValue: triggerValue,
    reason: conditionMet ? 'Condition met' : 'Condition not met'
  };
};

// Method to trigger alert
alertSchema.methods.trigger = function(triggerValue) {
  this.isTriggered = true;
  this.lastTriggered = new Date();
  this.triggerCount += 1;
  this.currentValue = triggerValue;

  // Add to history
  this.alertHistory.push({
    triggeredAt: new Date(),
    triggerValue: triggerValue,
    conditionMet: true,
    notificationSent: false
  });

  return this.save();
};

// Method to reset alert after cooldown
alertSchema.methods.reset = function() {
  this.isTriggered = false;
  return this.save();
};

// Method to get alert status description
alertSchema.methods.getDescription = function() {
  const crypto = `${this.cryptoName} (${this.cryptoSymbol})`;
  
  switch (this.alertType) {
    case 'price_above':
      return `${crypto} price above $${this.targetValue.toFixed(2)}`;
    
    case 'price_below':
      return `${crypto} price below $${this.targetValue.toFixed(2)}`;
    
    case 'percentage_up':
      return `${crypto} 24h increase ≥ ${this.targetValue}%`;
    
    case 'percentage_down':
      return `${crypto} 24h decrease ≥ ${this.targetValue}%`;
    
    case 'volume_above':
      return `${crypto} 24h volume above $${this.targetValue.toLocaleString()}`;
    
    case 'volume_below':
      return `${crypto} 24h volume below $${this.targetValue.toLocaleString()}`;
    
    case 'marketcap_above':
      return `${crypto} market cap above $${this.targetValue.toLocaleString()}`;
    
    case 'marketcap_below':
      return `${crypto} market cap below $${this.targetValue.toLocaleString()}`;
    
    default:
      return `${crypto} custom alert`;
  }
};

module.exports = mongoose.model('Alert', alertSchema);