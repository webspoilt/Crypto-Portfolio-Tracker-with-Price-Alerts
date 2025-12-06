const Alert = require('../models/Alert');
const CryptoService = require('./cryptoService');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

class AlertService {
  constructor() {
    this.monitoring = false;
    this.lastPrices = new Map();
    this.monitoredCoins = new Set();
    this.alertQueue = [];
    this.processingAlerts = false;
  }

  // Start alert monitoring
  startMonitoring(io) {
    if (this.monitoring) {
      logger.warn('Alert monitoring already started');
      return;
    }

    this.monitoring = true;
    this.io = io;
    
    // Update monitored coins list every 5 minutes
    this.updateMonitoredCoins();
    setInterval(() => this.updateMonitoredCoins(), 5 * 60 * 1000);

    // Process alert queue every 2 seconds
    setInterval(() => this.processAlertQueue(), 2000);

    logger.info('Alert monitoring started');
  }

  // Stop alert monitoring
  stopMonitoring() {
    this.monitoring = false;
    this.lastPrices.clear();
    this.monitoredCoins.clear();
    this.alertQueue = [];
    
    logger.info('Alert monitoring stopped');
  }

  // Update list of coins that have active alerts
  async updateMonitoredCoins() {
    try {
      const activeAlerts = await Alert.find({ isActive: true, isTriggered: false });
      this.monitoredCoins = new Set(activeAlerts.map(alert => alert.cryptoId));
      
      logger.info(`Updated monitored coins: ${this.monitoredCoins.size} coins`);
    } catch (error) {
      logger.error('Error updating monitored coins:', error);
    }
  }

  // Check all alerts against current prices
  async checkAlerts(priceData) {
    if (!this.monitoring) return;

    try {
      const activeAlerts = await Alert.find({ 
        isActive: true, 
        cryptoId: { $in: Array.from(this.monitoredCoins) } 
      });

      for (const alert of activeAlerts) {
        try {
          const result = alert.shouldTrigger(priceData);
          
          if (result.shouldTrigger) {
            await this.triggerAlert(alert, result.triggerValue);
          } else {
            // Update current price in metadata
            await this.updateAlertMetadata(alert, priceData);
          }
        } catch (error) {
          logger.error(`Error checking alert ${alert._id}:`, error);
        }
      }
    } catch (error) {
      logger.error('Error checking alerts:', error);
    }
  }

  // Trigger an alert
  async triggerAlert(alert, triggerValue) {
    try {
      // Mark alert as triggered
      await alert.trigger(triggerValue);

      // Add to processing queue
      this.alertQueue.push({
        alertId: alert._id,
        userId: alert.user,
        cryptoId: alert.cryptoId,
        cryptoSymbol: alert.cryptoSymbol,
        cryptoName: alert.cryptoName,
        cryptoImage: alert.cryptoImage,
        alertType: alert.alertType,
        targetValue: alert.targetValue,
        triggerValue,
        description: alert.getDescription(),
        triggeredAt: new Date().toISOString(),
        notificationMethods: alert.notificationMethods
      });

      logger.info(`Alert triggered: ${alert.getDescription()} for user ${alert.user}`);

    } catch (error) {
      logger.error(`Error triggering alert ${alert._id}:`, error);
    }
  }

  // Update alert metadata with current prices
  async updateAlertMetadata(alert, priceData) {
    try {
      const price = priceData[alert.cryptoId];
      if (!price) return;

      const metadata = {
        priceChange24h: price.usd_24h_change || 0,
        marketCap: price.usd_market_cap || 0,
        volume24h: price.usd_24h_vol || 0,
        lastUpdated: new Date()
      };

      await Alert.findByIdAndUpdate(alert._id, { metadata });

    } catch (error) {
      logger.error(`Error updating alert metadata ${alert._id}:`, error);
    }
  }

  // Process alert queue
  async processAlertQueue() {
    if (this.processingAlerts || this.alertQueue.length === 0) {
      return;
    }

    this.processingAlerts = true;

    while (this.alertQueue.length > 0) {
      const alertData = this.alertQueue.shift();
      
      try {
        await this.sendNotifications(alertData);
        await this.updateAlertHistory(alertData.alertId, alertData.triggerValue, true, true);
      } catch (error) {
        logger.error(`Error processing alert ${alertData.alertId}:`, error);
        // Re-queue failed alerts
        this.alertQueue.push(alertData);
      }
    }

    this.processingAlerts = false;
  }

  // Send notifications for triggered alerts
  async sendNotifications(alertData) {
    const { userId, ...alert } = alertData;

    try {
      // Emit to user's room via Socket.IO
      if (this.io) {
        this.io.to(`user-${userId}`).emit('alert-triggered', {
          alert,
          timestamp: new Date().toISOString()
        });
      }

      // Send push notification via browser notifications
      if (alert.notificationMethods.push && typeof window !== 'undefined') {
        // This would be handled client-side with Service Worker
        // For now, we'll just log it
        logger.info(`Push notification for alert: ${alert.description}`);
      }

      // Send email notification (would require email service integration)
      if (alert.notificationMethods.email) {
        await this.sendEmailNotification(userId, alert);
      }

      // Send webhook notification
      if (alert.notificationMethods.webhook.enabled) {
        await this.sendWebhookNotification(alert);
      }

      // Send SMS notification (would require SMS service integration)
      if (alert.notificationMethods.sms) {
        await this.sendSMSNotification(userId, alert);
      }

      logger.info(`Notifications sent for alert: ${alert.description}`);

    } catch (error) {
      logger.error(`Error sending notifications for alert ${alert.alertId}:`, error);
      throw error;
    }
  }

  // Send email notification
  async sendEmailNotification(userId, alert) {
    // This would integrate with an email service like SendGrid, AWS SES, etc.
    // For now, we'll just log it
    logger.info(`Email notification for user ${userId}: ${alert.description}`);
    
    // Example email template
    const emailData = {
      to: `user-${userId}@example.com`, // Would get from user data
      subject: `Crypto Alert: ${alert.cryptoName}`,
      html: `
        <h2>Crypto Price Alert Triggered</h2>
        <p><strong>${alert.description}</strong></p>
        <p>Target: ${alert.alertType.includes('price') ? `$${alert.targetValue}` : `${alert.targetValue}%`}</p>
        <p>Current: ${alert.alertType.includes('price') ? `$${alert.triggerValue.toFixed(2)}` : `${alert.triggerValue.toFixed(2)}%`}</p>
        <p>Time: ${new Date(alert.triggeredAt).toLocaleString()}</p>
        <br>
        <p>Visit your portfolio to take action.</p>
      `
    };

    // Would send email here
    // await emailService.send(emailData);
  }

  // Send webhook notification
  async sendWebhookNotification(alert) {
    if (!alert.notificationMethods.webhook.enabled || !alert.notificationMethods.webhook.url) {
      return;
    }

    try {
      const axios = require('axios');

      const webhookData = {
        alert: alert,
        timestamp: new Date().toISOString(),
        source: 'crypto-portfolio-alerts'
      };

      const response = await axios({
        method: alert.notificationMethods.webhook.method,
        url: alert.notificationMethods.webhook.url,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'CryptoPortfolio-Alerts/1.0'
        },
        data: webhookData,
        timeout: 10000
      });

      logger.info(`Webhook sent successfully for alert ${alert.alertId}`);

    } catch (error) {
      logger.error(`Webhook failed for alert ${alert.alertId}:`, error.message);
    }
  }

  // Send SMS notification
  async sendSMSNotification(userId, alert) {
    // This would integrate with an SMS service like Twilio, AWS SNS, etc.
    // For now, we'll just log it
    logger.info(`SMS notification for user ${userId}: ${alert.description}`);
    
    const smsMessage = `Crypto Alert: ${alert.description} - Current: ${alert.alertType.includes('price') ? `$${alert.triggerValue.toFixed(2)}` : `${alert.triggerValue.toFixed(2)}%`}`;
    
    // Would send SMS here
    // await smsService.send(userId, smsMessage);
  }

  // Update alert history
  async updateAlertHistory(alertId, triggerValue, conditionMet, notificationSent) {
    try {
      await Alert.findByIdAndUpdate(alertId, {
        $push: {
          alertHistory: {
            triggeredAt: new Date(),
            triggerValue,
            conditionMet,
            notificationSent
          }
        }
      });

    } catch (error) {
      logger.error(`Error updating alert history for ${alertId}:`, error);
    }
  }

  // Manual alert check (triggered by API)
  async checkAlert(alertId, priceData = null) {
    try {
      const alert = await Alert.findById(alertId);
      if (!alert || !alert.isActive) {
        throw new Error('Alert not found or inactive');
      }

      // Get current price data
      if (!priceData) {
        priceData = await CryptoService.getPrices([alert.cryptoId], {
          include_24hr_change: true
        });
      }

      const result = alert.shouldTrigger(priceData);
      
      if (result.shouldTrigger) {
        await this.triggerAlert(alert, result.triggerValue);
        return { triggered: true, ...result };
      } else {
        await this.updateAlertMetadata(alert, priceData);
        return { triggered: false, ...result };
      }

    } catch (error) {
      logger.error(`Error checking alert ${alertId}:`, error);
      throw error;
    }
  }

  // Reset all triggered alerts (manual action)
  async resetTriggeredAlerts() {
    try {
      const result = await Alert.updateMany(
        { isTriggered: true, isActive: true },
        { $set: { isTriggered: false, lastTriggered: null } }
      );

      logger.info(`Reset ${result.modifiedCount} triggered alerts`);
      return result.modifiedCount;

    } catch (error) {
      logger.error('Error resetting triggered alerts:', error);
      throw error;
    }
  }

  // Get alert statistics
  async getAlertStats() {
    try {
      const stats = await Alert.aggregate([
        {
          $group: {
            _id: null,
            totalAlerts: { $sum: 1 },
            activeAlerts: { $sum: { $cond: ['$isActive', 1, 0] } },
            triggeredAlerts: { $sum: { $cond: ['$isTriggered', 1, 0] } },
            totalTriggers: { $sum: '$triggerCount' }
          }
        },
        {
          $project: {
            _id: 0,
            totalAlerts: 1,
            activeAlerts: 1,
            triggeredAlerts: 1,
            totalTriggers: 1
          }
        }
      ]);

      return stats[0] || {
        totalAlerts: 0,
        activeAlerts: 0,
        triggeredAlerts: 0,
        totalTriggers: 0
      };

    } catch (error) {
      logger.error('Error getting alert stats:', error);
      return {
        totalAlerts: 0,
        activeAlerts: 0,
        triggeredAlerts: 0,
        totalTriggers: 0
      };
    }
  }

  // Get service status
  getStatus() {
    return {
      monitoring: this.monitoring,
      monitoredCoinsCount: this.monitoredCoins.size,
      queueLength: this.alertQueue.length,
      processingAlerts: this.processingAlerts,
      lastPriceUpdate: this.lastPrices.size > 0 ? 
        Math.max(...Array.from(this.lastPrices.values())) : null
    };
  }
}

module.exports = new AlertService();