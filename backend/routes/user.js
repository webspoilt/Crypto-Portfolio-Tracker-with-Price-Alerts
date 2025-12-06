const express = require('express');
const User = require('../models/User');
const Portfolio = require('../models/Portfolio');
const Alert = require('../models/Alert');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/user/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        preferences: user.preferences,
        portfolio: user.portfolio,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt,
        isActive: user.isActive
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      message: 'Server error retrieving profile'
    });
  }
});

// @route   PUT /api/user/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    const allowedUpdates = ['username', 'preferences'];
    const updates = {};
    
    // Only allow specified fields to be updated
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // Check if username is being updated and if it's already taken
    if (updates.username && updates.username !== req.user.username) {
      const existingUser = await User.findOne({
        username: updates.username,
        _id: { $ne: req.user._id }
      });

      if (existingUser) {
        return res.status(400).json({
          message: 'Username already taken'
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      message: 'Profile updated successfully',
      user
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      message: 'Server error updating profile'
    });
  }
});

// @route   GET /api/user/dashboard
// @desc    Get user dashboard data
// @access  Private
router.get('/dashboard', auth, async (req, res) => {
  try {
    // Get user portfolio
    const portfolio = await Portfolio.findOne({ user: req.user._id });
    
    // Get user alerts
    const alerts = await Alert.find({ user: req.user._id, isActive: true });
    
    // Get recent transactions
    const recentTransactions = await require('../models/Transaction')
      .find({ user: req.user._id })
      .sort({ transactionDate: -1 })
      .limit(10);

    res.json({
      portfolio: portfolio ? {
        holdings: portfolio.holdings,
        metrics: portfolio.portfolioMetrics
      } : { holdings: [], metrics: {} },
      alerts: alerts.slice(0, 5).map(alert => ({
        id: alert._id,
        cryptoName: alert.cryptoName,
        cryptoSymbol: alert.cryptoSymbol,
        alertType: alert.alertType,
        targetValue: alert.targetValue,
        isTriggered: alert.isTriggered,
        description: alert.getDescription()
      })),
      recentTransactions: recentTransactions.map(tx => ({
        id: tx._id,
        cryptoName: tx.cryptoName,
        cryptoSymbol: tx.cryptoSymbol,
        type: tx.type,
        quantity: tx.quantity,
        pricePerUnit: tx.pricePerUnit,
        totalValue: tx.totalValue,
        transactionDate: tx.transactionDate
      })),
      stats: {
        totalHoldings: portfolio?.holdings.length || 0,
        activeAlerts: alerts.filter(alert => alert.isActive).length,
        triggeredAlerts: alerts.filter(alert => alert.isTriggered).length,
        totalTransactions: recentTransactions.length
      }
    });

  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      message: 'Server error retrieving dashboard data'
    });
  }
});

// @route   GET /api/user/stats
// @desc    Get user statistics
// @access  Private
router.get('/stats', auth, async (req, res) => {
  try {
    const stats = await require('../models/Transaction').aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalVolume: { $sum: '$totalValue' },
          totalFees: { $sum: '$fees' },
          averageTransactionValue: { $avg: '$totalValue' }
        }
      },
      {
        $project: {
          _id: 0,
          totalTransactions: 1,
          totalVolume: { $round: ['$totalVolume', 2] },
          totalFees: { $round: ['$totalFees', 2] },
          averageTransactionValue: { $round: ['$averageTransactionValue', 2] }
        }
      }
    ]);

    const userStats = stats[0] || {
      totalTransactions: 0,
      totalVolume: 0,
      totalFees: 0,
      averageTransactionValue: 0
    };

    // Get portfolio metrics
    const portfolio = await Portfolio.findOne({ user: req.user._id });
    const portfolioStats = portfolio ? portfolio.portfolioMetrics : {};

    res.json({
      ...userStats,
      portfolio: {
        totalValue: portfolioStats.totalValue || 0,
        totalInvested: portfolioStats.totalInvested || 0,
        totalPnL: portfolioStats.totalPnL || 0,
        totalPnLPercentage: portfolioStats.totalPnLPercentage || 0,
        assetCount: portfolio?.holdings.length || 0,
        diversificationScore: portfolioStats.diversificationScore || 0
      },
      alerts: {
        total: await Alert.countDocuments({ user: req.user._id }),
        active: await Alert.countDocuments({ user: req.user._id, isActive: true }),
        triggered: await Alert.countDocuments({ user: req.user._id, isTriggered: true })
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      message: 'Server error retrieving statistics'
    });
  }
});

// @route   DELETE /api/user/account
// @desc    Delete user account
// @access  Private
router.delete('/account', auth, async (req, res) => {
  try {
    const { confirmDelete } = req.body;
    
    if (confirmDelete !== 'DELETE_MY_ACCOUNT') {
      return res.status(400).json({
        message: 'Account deletion requires confirmation'
      });
    }

    // Delete user's portfolio, alerts, and transactions
    await Promise.all([
      Portfolio.findOneAndDelete({ user: req.user._id }),
      Alert.deleteMany({ user: req.user._id }),
      require('../models/Transaction').deleteMany({ user: req.user._id }),
      User.findByIdAndDelete(req.user._id)
    ]);

    res.json({
      message: 'Account deleted successfully'
    });

  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      message: 'Server error deleting account'
    });
  }
});

// @route   POST /api/user/export-data
// @desc    Export user data
// @access  Private
router.post('/export-data', auth, async (req, res) => {
  try {
    const { format = 'json', dataTypes = ['portfolio', 'alerts', 'transactions'] } = req.body;

    const exportData = {};

    if (dataTypes.includes('portfolio')) {
      const portfolio = await Portfolio.findOne({ user: req.user._id });
      exportData.portfolio = portfolio || { holdings: [], metrics: {} };
    }

    if (dataTypes.includes('alerts')) {
      const alerts = await Alert.find({ user: req.user._id });
      exportData.alerts = alerts;
    }

    if (dataTypes.includes('transactions')) {
      const transactions = await require('../models/Transaction').find({ user: req.user._id });
      exportData.transactions = transactions;
    }

    // Add metadata
    exportData.metadata = {
      user: {
        id: req.user._id,
        username: req.user.username,
        email: req.user.email
      },
      exportedAt: new Date().toISOString(),
      format,
      dataTypes
    };

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="crypto-portfolio-export-${Date.now()}.json"`);
      res.json(exportData);
    } else {
      res.status(400).json({
        message: 'Unsupported export format'
      });
    }

  } catch (error) {
    console.error('Export data error:', error);
    res.status(500).json({
      message: 'Server error exporting data'
    });
  }
});

// @route   POST /api/user/clear-data
// @desc    Clear user data (portfolio, alerts, transactions)
// @access  Private
router.post('/clear-data', auth, async (req, res) => {
  try {
    const { confirmClear } = req.body;
    
    if (confirmClear !== 'CLEAR_MY_DATA') {
      return res.status(400).json({
        message: 'Data clearing requires confirmation'
      });
    }

    // Clear all user data
    await Promise.all([
      Portfolio.findOneAndUpdate(
        { user: req.user._id },
        { 
          holdings: [],
          portfolioMetrics: {
            totalValue: 0,
            totalInvested: 0,
            totalPnL: 0,
            totalPnLPercentage: 0,
            bestPerformer: null,
            worstPerformer: null,
            diversificationScore: 0,
            assetCount: 0
          }
        },
        { new: true }
      ),
      Alert.deleteMany({ user: req.user._id }),
      require('../models/Transaction').deleteMany({ user: req.user._id })
    ]);

    res.json({
      message: 'Data cleared successfully'
    });

  } catch (error) {
    console.error('Clear data error:', error);
    res.status(500).json({
      message: 'Server error clearing data'
    });
  }
});

module.exports = router;