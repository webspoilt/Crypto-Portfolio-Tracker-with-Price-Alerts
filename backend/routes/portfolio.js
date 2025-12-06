const express = require('express');
const { body, validationResult } = require('express-validator');
const Portfolio = require('../models/Portfolio');
const Transaction = require('../models/Transaction');
const CryptoService = require('../services/cryptoService');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/portfolio
// @desc    Get user's portfolio
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    let portfolio = await Portfolio.findOne({ user: req.user._id })
      .populate('holdings.transactions');

    if (!portfolio) {
      // Create empty portfolio for new user
      portfolio = new Portfolio({ user: req.user._id });
      await portfolio.save();
    }

    res.json({
      portfolio,
      holdings: portfolio.holdings,
      metrics: portfolio.portfolioMetrics
    });

  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({
      message: 'Server error retrieving portfolio'
    });
  }
});

// @route   POST /api/portfolio/transaction
// @desc    Add new transaction
// @access  Private
router.post('/transaction', auth, [
  body('cryptoId')
    .notEmpty()
    .withMessage('Cryptocurrency ID is required'),
  
  body('type')
    .isIn(['buy', 'sell'])
    .withMessage('Transaction type must be buy or sell'),
  
  body('quantity')
    .isFloat({ min: 0 })
    .withMessage('Quantity must be a positive number'),
  
  body('pricePerUnit')
    .isFloat({ min: 0 })
    .withMessage('Price per unit must be a positive number'),
  
  body('transactionDate')
    .optional()
    .isISO8601()
    .withMessage('Invalid transaction date'),
  
  body('fees')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Fees must be a positive number'),
  
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      cryptoId,
      type,
      quantity,
      pricePerUnit,
      transactionDate,
      fees = 0,
      notes
    } = req.body;

    // Get crypto data
    const cryptoData = await CryptoService.getCryptoInfo(cryptoId);
    if (!cryptoData) {
      return res.status(400).json({
        message: 'Cryptocurrency not found'
      });
    }

    // Create transaction
    const transaction = new Transaction({
      user: req.user._id,
      cryptoId,
      cryptoSymbol: cryptoData.symbol.toUpperCase(),
      cryptoName: cryptoData.name,
      cryptoImage: cryptoData.image,
      type,
      quantity,
      pricePerUnit,
      transactionDate: transactionDate || new Date(),
      fees,
      notes
    });

    await transaction.save();

    // Update portfolio
    await updatePortfolio(req.user._id, transaction);

    res.status(201).json({
      message: 'Transaction added successfully',
      transaction
    });

  } catch (error) {
    console.error('Add transaction error:', error);
    res.status(500).json({
      message: 'Server error adding transaction'
    });
  }
});

// @route   GET /api/portfolio/transactions
// @desc    Get user's transactions
// @access  Private
router.get('/transactions', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    const sortBy = req.query.sortBy || 'transactionDate';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    const transactions = await Transaction.find({ user: req.user._id })
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit);

    const total = await Transaction.countDocuments({ user: req.user._id });

    res.json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      message: 'Server error retrieving transactions'
    });
  }
});

// @route   PUT /api/portfolio/transaction/:id
// @desc    Update transaction
// @access  Private
router.put('/transaction/:id', auth, [
  body('quantity')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Quantity must be a positive number'),
  
  body('pricePerUnit')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price per unit must be a positive number'),
  
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const transactionId = req.params.id;
    const updates = req.body;

    // Find and update transaction
    const transaction = await Transaction.findOne({
      _id: transactionId,
      user: req.user._id
    });

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found'
      });
    }

    // Update transaction
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        transaction[key] = updates[key];
      }
    });

    await transaction.save();

    // Recalculate portfolio
    await updatePortfolio(req.user._id);

    res.json({
      message: 'Transaction updated successfully',
      transaction
    });

  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({
      message: 'Server error updating transaction'
    });
  }
});

// @route   DELETE /api/portfolio/transaction/:id
// @desc    Delete transaction
// @access  Private
router.delete('/transaction/:id', auth, async (req, res) => {
  try {
    const transactionId = req.params.id;

    // Find and delete transaction
    const transaction = await Transaction.findOneAndDelete({
      _id: transactionId,
      user: req.user._id
    });

    if (!transaction) {
      return res.status(404).json({
        message: 'Transaction not found'
      });
    }

    // Recalculate portfolio
    await updatePortfolio(req.user._id);

    res.json({
      message: 'Transaction deleted successfully'
    });

  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({
      message: 'Server error deleting transaction'
    });
  }
});

// @route   POST /api/portfolio/refresh
// @desc    Refresh portfolio with current prices
// @access  Private
router.post('/refresh', auth, async (req, res) => {
  try {
    await updatePortfolio(req.user._id);
    
    const portfolio = await Portfolio.findOne({ user: req.user._id });
    
    res.json({
      message: 'Portfolio refreshed successfully',
      portfolio
    });

  } catch (error) {
    console.error('Refresh portfolio error:', error);
    res.status(500).json({
      message: 'Server error refreshing portfolio'
    });
  }
});

// Helper function to update portfolio
async function updatePortfolio(userId, newTransaction = null) {
  try {
    let portfolio = await Portfolio.findOne({ user: userId });
    
    if (!portfolio) {
      portfolio = new Portfolio({ user: userId });
    }

    // Get all transactions for this user
    let transactions = await Transaction.find({ user: userId });
    
    if (newTransaction) {
      transactions.push(newTransaction);
    }

    // Group transactions by crypto
    const cryptoTransactions = {};
    transactions.forEach(transaction => {
      if (!cryptoTransactions[transaction.cryptoId]) {
        cryptoTransactions[transaction.cryptoId] = [];
      }
      cryptoTransactions[transaction.cryptoId].push(transaction);
    });

    // Calculate holdings
    const holdings = [];
    
    for (const [cryptoId, txs] of Object.entries(cryptoTransactions)) {
      let totalQuantity = 0;
      let totalInvested = 0;
      let transactionIds = [];

      // Sort transactions by date
      txs.sort((a, b) => new Date(a.transactionDate) - new Date(b.transactionDate));

      for (const tx of txs) {
        transactionIds.push(tx._id);
        
        if (tx.type === 'buy') {
          totalQuantity += tx.quantity;
          totalInvested += tx.quantity * tx.pricePerUnit + (tx.fees || 0);
        } else if (tx.type === 'sell' && totalQuantity > 0) {
          const sellQuantity = Math.min(tx.quantity, totalQuantity);
          const sellRatio = sellQuantity / totalQuantity;
          totalInvested -= totalInvested * sellRatio;
          totalQuantity -= sellQuantity;
        }
      }

      // Only include assets with positive quantity
      if (totalQuantity > 0) {
        const avgBuyPrice = totalInvested / totalQuantity;
        const cryptoInfo = await CryptoService.getCryptoInfo(cryptoId);
        
        holdings.push({
          cryptoId,
          cryptoSymbol: cryptoInfo?.symbol?.toUpperCase() || 'UNKNOWN',
          cryptoName: cryptoInfo?.name || 'Unknown',
          cryptoImage: cryptoInfo?.image,
          totalQuantity,
          averageBuyPrice: avgBuyPrice,
          totalInvested,
          currentValue: 0, // Will be updated by price service
          unrealizedPnL: 0,
          unrealizedPnLPercentage: 0,
          allocationPercentage: 0,
          transactions: transactionIds
        });
      }
    }

    // Update portfolio
    portfolio.holdings = holdings;
    portfolio.portfolioMetrics = portfolio.calculateMetrics();
    
    await portfolio.save();

    return portfolio;

  } catch (error) {
    console.error('Update portfolio error:', error);
    throw error;
  }
}

module.exports = router;