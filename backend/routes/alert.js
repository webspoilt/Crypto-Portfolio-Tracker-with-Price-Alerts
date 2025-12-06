const express = require('express');
const { body, validationResult } = require('express-validator');
const Alert = require('../models/Alert');
const CryptoService = require('../services/cryptoService');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/alerts
// @desc    Get user's alerts
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const alerts = await Alert.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json({
      alerts: alerts.map(alert => ({
        ...alert.toJSON(),
        description: alert.getDescription()
      }))
    });

  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({
      message: 'Server error retrieving alerts'
    });
  }
});

// @route   POST /api/alerts
// @desc    Create new alert
// @access  Private
router.post('/', auth, [
  body('cryptoId')
    .notEmpty()
    .withMessage('Cryptocurrency ID is required'),
  
  body('alertType')
    .isIn([
      'price_above', 'price_below', 'percentage_up', 'percentage_down',
      'volume_above', 'volume_below', 'marketcap_above', 'marketcap_below'
    ])
    .withMessage('Invalid alert type'),
  
  body('targetValue')
    .isFloat({ min: 0 })
    .withMessage('Target value must be a positive number'),
  
  body('cooldownMinutes')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('Cooldown must be between 1 and 1440 minutes'),
  
  body('notificationMethods.push')
    .optional()
    .isBoolean()
    .withMessage('Push notification must be boolean'),
  
  body('notificationMethods.email')
    .optional()
    .isBoolean()
    .withMessage('Email notification must be boolean'),
  
  body('notificationMethods.sms')
    .optional()
    .isBoolean()
    .withMessage('SMS notification must be boolean'),
  
  body('notificationMethods.webhook.url')
    .optional()
    .isURL()
    .withMessage('Webhook URL must be a valid URL')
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
      alertType,
      targetValue,
      cooldownMinutes = 5,
      notificationMethods = {}
    } = req.body;

    // Get crypto data
    const cryptoData = await CryptoService.getCryptoInfo(cryptoId);
    if (!cryptoData) {
      return res.status(400).json({
        message: 'Cryptocurrency not found'
      });
    }

    // Check if similar alert already exists (within 1% of target value)
    const existingAlert = await Alert.findOne({
      user: req.user._id,
      cryptoId,
      alertType,
      targetValue: { $gte: targetValue * 0.99, $lte: targetValue * 1.01 },
      isActive: true
    });

    if (existingAlert) {
      return res.status(400).json({
        message: 'Similar alert already exists for this cryptocurrency'
      });
    }

    // Create alert
    const alert = new Alert({
      user: req.user._id,
      cryptoId,
      cryptoSymbol: cryptoData.symbol.toUpperCase(),
      cryptoName: cryptoData.name,
      cryptoImage: cryptoData.image,
      alertType,
      targetValue,
      cooldownMinutes,
      notificationMethods: {
        push: notificationMethods.push !== false,
        email: notificationMethods.email || false,
        sms: notificationMethods.sms || false,
        webhook: {
          enabled: notificationMethods.webhook?.enabled || false,
          url: notificationMethods.webhook?.url || '',
          method: notificationMethods.webhook?.method || 'POST'
        }
      }
    });

    await alert.save();

    res.status(201).json({
      message: 'Alert created successfully',
      alert: {
        ...alert.toJSON(),
        description: alert.getDescription()
      }
    });

  } catch (error) {
    console.error('Create alert error:', error);
    res.status(500).json({
      message: 'Server error creating alert'
    });
  }
});

// @route   PUT /api/alerts/:id
// @desc    Update alert
// @access  Private
router.put('/:id', auth, [
  body('targetValue')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Target value must be a positive number'),
  
  body('cooldownMinutes')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('Cooldown must be between 1 and 1440 minutes'),
  
  body('notificationMethods.push')
    .optional()
    .isBoolean()
    .withMessage('Push notification must be boolean'),
  
  body('notificationMethods.email')
    .optional()
    .isBoolean()
    .withMessage('Email notification must be boolean'),
  
  body('notificationMethods.sms')
    .optional()
    .isBoolean()
    .withMessage('SMS notification must be boolean'),
  
  body('notificationMethods.webhook.url')
    .optional()
    .isURL()
    .withMessage('Webhook URL must be a valid URL')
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

    const alertId = req.params.id;
    const updates = req.body;

    // Find and update alert
    const alert = await Alert.findOne({
      _id: alertId,
      user: req.user._id
    });

    if (!alert) {
      return res.status(404).json({
        message: 'Alert not found'
      });
    }

    // Update alert
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        if (key === 'notificationMethods') {
          alert.notificationMethods = {
            ...alert.notificationMethods,
            ...updates[key],
            webhook: {
              ...alert.notificationMethods.webhook,
              ...updates[key].webhook
            }
          };
        } else {
          alert[key] = updates[key];
        }
      }
    });

    await alert.save();

    res.json({
      message: 'Alert updated successfully',
      alert: {
        ...alert.toJSON(),
        description: alert.getDescription()
      }
    });

  } catch (error) {
    console.error('Update alert error:', error);
    res.status(500).json({
      message: 'Server error updating alert'
    });
  }
});

// @route   DELETE /api/alerts/:id
// @desc    Delete alert
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const alertId = req.params.id;

    // Find and delete alert
    const alert = await Alert.findOneAndDelete({
      _id: alertId,
      user: req.user._id
    });

    if (!alert) {
      return res.status(404).json({
        message: 'Alert not found'
      });
    }

    res.json({
      message: 'Alert deleted successfully'
    });

  } catch (error) {
    console.error('Delete alert error:', error);
    res.status(500).json({
      message: 'Server error deleting alert'
    });
  }
});

// @route   POST /api/alerts/:id/toggle
// @desc    Toggle alert active status
// @access  Private
router.post('/:id/toggle', auth, async (req, res) => {
  try {
    const alertId = req.params.id;

    // Find and toggle alert
    const alert = await Alert.findOne({
      _id: alertId,
      user: req.user._id
    });

    if (!alert) {
      return res.status(404).json({
        message: 'Alert not found'
      });
    }

    alert.isActive = !alert.isActive;
    
    // If activating, reset triggered status
    if (alert.isActive && alert.isTriggered) {
      alert.isTriggered = false;
      alert.lastTriggered = null;
    }

    await alert.save();

    res.json({
      message: `Alert ${alert.isActive ? 'activated' : 'deactivated'}`,
      alert: {
        ...alert.toJSON(),
        description: alert.getDescription()
      }
    });

  } catch (error) {
    console.error('Toggle alert error:', error);
    res.status(500).json({
      message: 'Server error toggling alert'
    });
  }
});

// @route   POST /api/alerts/:id/reset
// @desc    Reset triggered alert
// @access  Private
router.post('/:id/reset', auth, async (req, res) => {
  try {
    const alertId = req.params.id;

    // Find and reset alert
    const alert = await Alert.findOne({
      _id: alertId,
      user: req.user._id
    });

    if (!alert) {
      return res.status(404).json({
        message: 'Alert not found'
      });
    }

    if (!alert.isTriggered) {
      return res.status(400).json({
        message: 'Alert is not triggered'
      });
    }

    alert.isTriggered = false;
    alert.lastTriggered = null;
    
    await alert.save();

    res.json({
      message: 'Alert reset successfully',
      alert: {
        ...alert.toJSON(),
        description: alert.getDescription()
      }
    });

  } catch (error) {
    console.error('Reset alert error:', error);
    res.status(500).json({
      message: 'Server error resetting alert'
    });
  }
});

// @route   GET /api/alerts/history/:id
// @desc    Get alert history
// @access  Private
router.get('/history/:id', auth, async (req, res) => {
  try {
    const alertId = req.params.id;

    const alert = await Alert.findOne({
      _id: alertId,
      user: req.user._id
    });

    if (!alert) {
      return res.status(404).json({
        message: 'Alert not found'
      });
    }

    res.json({
      alert: {
        id: alert._id,
        cryptoName: alert.cryptoName,
        cryptoSymbol: alert.cryptoSymbol,
        alertType: alert.alertType,
        description: alert.getDescription()
      },
      history: alert.alertHistory.sort((a, b) => new Date(b.triggeredAt) - new Date(a.triggeredAt))
    });

  } catch (error) {
    console.error('Get alert history error:', error);
    res.status(500).json({
      message: 'Server error retrieving alert history'
    });
  }
});

// @route   GET /api/alerts/stats
// @desc    Get user's alert statistics
// @access  Private
router.get('/stats', auth, async (req, res) => {
  try {
    const stats = await Alert.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: null,
          totalAlerts: { $sum: 1 },
          activeAlerts: { $sum: { $cond: ['$isActive', 1, 0] } },
          triggeredAlerts: { $sum: { $cond: ['$isTriggered', 1, 0] } },
          totalTriggers: { $sum: '$triggerCount' },
          cryptoCount: { $addToSet: '$cryptoId' }
        }
      },
      {
        $addFields: {
          uniqueCryptoCount: { $size: '$cryptoCount' }
        }
      },
      {
        $project: {
          _id: 0,
          totalAlerts: 1,
          activeAlerts: 1,
          triggeredAlerts: 1,
          totalTriggers: 1,
          uniqueCryptoCount: 1
        }
      }
    ]);

    const result = stats[0] || {
      totalAlerts: 0,
      activeAlerts: 0,
      triggeredAlerts: 0,
      totalTriggers: 0,
      uniqueCryptoCount: 0
    };

    // Get alert type distribution
    const typeStats = await Alert.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$alertType',
          count: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          alertType: '$_id',
          count: 1
        }
      }
    ]);

    res.json({
      ...result,
      typeDistribution: typeStats
    });

  } catch (error) {
    console.error('Get alert stats error:', error);
    res.status(500).json({
      message: 'Server error retrieving alert statistics'
    });
  }
});

module.exports = router;