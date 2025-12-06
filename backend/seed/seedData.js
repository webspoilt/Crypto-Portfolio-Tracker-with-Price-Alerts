const mongoose = require('mongoose');
const User = require('../models/User');
const Portfolio = require('../models/Portfolio');
const Alert = require('../models/Alert');
const Transaction = require('../models/Transaction');
require('dotenv').config();

// Sample cryptocurrency data
const sampleCryptos = [
  { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', price: 45000 },
  { id: 'ethereum', name: 'Ethereum', symbol: 'ETH', price: 2800 },
  { id: 'binancecoin', name: 'BNB', symbol: 'BNB', price: 300 },
  { id: 'cardano', name: 'Cardano', symbol: 'ADA', price: 0.45 },
  { id: 'solana', name: 'Solana', symbol: 'SOL', price: 95 },
  { id: 'polkadot', name: 'Polkadot', symbol: 'DOT', price: 6.5 },
  { id: 'chainlink', name: 'Chainlink', symbol: 'LINK', price: 14 },
  { id: 'litecoin', name: 'Litecoin', symbol: 'LTC', price: 75 }
];

const sampleTransactions = [
  {
    cryptoId: 'bitcoin',
    cryptoSymbol: 'BTC',
    cryptoName: 'Bitcoin',
    type: 'buy',
    quantity: 0.5,
    pricePerUnit: 45000,
    transactionDate: new Date('2024-01-15'),
    notes: 'Initial Bitcoin purchase'
  },
  {
    cryptoId: 'ethereum',
    cryptoSymbol: 'ETH',
    cryptoName: 'Ethereum',
    type: 'buy',
    quantity: 2.5,
    pricePerUnit: 2800,
    transactionDate: new Date('2024-02-01'),
    notes: 'Ethereum accumulation'
  },
  {
    cryptoId: 'solana',
    cryptoSymbol: 'SOL',
    cryptoName: 'Solana',
    type: 'buy',
    quantity: 10,
    pricePerUnit: 95,
    transactionDate: new Date('2024-01-20'),
    notes: 'Solana investment'
  },
  {
    cryptoId: 'cardano',
    cryptoSymbol: 'ADA',
    cryptoName: 'Cardano',
    type: 'buy',
    quantity: 5000,
    pricePerUnit: 0.45,
    transactionDate: new Date('2024-01-10'),
    notes: 'ADA accumulation'
  },
  {
    cryptoId: 'chainlink',
    cryptoSymbol: 'LINK',
    cryptoName: 'Chainlink',
    type: 'buy',
    quantity: 50,
    pricePerUnit: 14,
    transactionDate: new Date('2024-02-05'),
    notes: 'LINK investment'
  }
];

const sampleAlerts = [
  {
    cryptoId: 'bitcoin',
    cryptoSymbol: 'BTC',
    cryptoName: 'Bitcoin',
    alertType: 'price_above',
    targetValue: 50000,
    cooldownMinutes: 10,
    notificationMethods: {
      push: true,
      email: false,
      sms: false
    }
  },
  {
    cryptoId: 'ethereum',
    cryptoSymbol: 'ETH',
    cryptoName: 'Ethereum',
    alertType: 'percentage_up',
    targetValue: 5,
    cooldownMinutes: 5,
    notificationMethods: {
      push: true,
      email: true,
      sms: false
    }
  },
  {
    cryptoId: 'solana',
    cryptoSymbol: 'SOL',
    cryptoName: 'Solana',
    alertType: 'price_below',
    targetValue: 80,
    cooldownMinutes: 15,
    notificationMethods: {
      push: true,
      email: false,
      sms: false
    }
  }
];

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🗑️ Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Portfolio.deleteMany({}),
      Alert.deleteMany({}),
      Transaction.deleteMany({})
    ]);

    // Create sample users
    console.log('👤 Creating sample users...');
    const users = await Promise.all([
      User.create({
        username: 'demo_user',
        email: 'demo@example.com',
        password: 'demo123', // This will be hashed by the pre-save hook
        preferences: {
          theme: 'dark',
          currency: 'USD',
          notifications: {
            email: true,
            push: true,
            sms: false
          }
        }
      }),
      User.create({
        username: 'crypto_enthusiast',
        email: 'enthusiast@example.com',
        password: 'crypto123',
        preferences: {
          theme: 'light',
          currency: 'USD',
          notifications: {
            email: true,
            push: true,
            sms: true
          }
        }
      })
    ]);

    console.log(`✅ Created ${users.length} users`);

    // Create transactions and portfolios for each user
    for (const user of users) {
      console.log(`📊 Creating portfolio for user: ${user.username}`);
      
      // Create transactions
      const transactions = await Transaction.insertMany(
        sampleTransactions.map(tx => ({
          ...tx,
          user: user._id,
          totalValue: tx.quantity * tx.pricePerUnit
        }))
      );

      // Create portfolio
      const portfolio = new Portfolio({
        user: user._id,
        holdings: [],
        portfolioMetrics: {
          totalValue: 0,
          totalInvested: 0,
          totalPnL: 0,
          totalPnLPercentage: 0
        }
      });

      // Calculate holdings from transactions
      const cryptoHoldings = {};
      transactions.forEach(tx => {
        if (!cryptoHoldings[tx.cryptoId]) {
          cryptoHoldings[tx.cryptoId] = {
            cryptoId: tx.cryptoId,
            cryptoSymbol: tx.cryptoSymbol,
            cryptoName: tx.cryptoName,
            totalQuantity: 0,
            totalInvested: 0,
            transactions: []
          };
        }
        
        cryptoHoldings[tx.cryptoId].transactions.push(tx._id);
        
        if (tx.type === 'buy') {
          cryptoHoldings[tx.cryptoId].totalQuantity += tx.quantity;
          cryptoHoldings[tx.cryptoId].totalInvested += tx.totalValue;
        } else if (tx.type === 'sell') {
          const ratio = tx.quantity / (cryptoHoldings[tx.cryptoId].totalQuantity + tx.quantity);
          cryptoHoldings[tx.cryptoId].totalInvested -= cryptoHoldings[tx.cryptoId].totalInvested * ratio;
          cryptoHoldings[tx.cryptoId].totalQuantity -= tx.quantity;
        }
      });

      // Set holdings
      portfolio.holdings = Object.values(cryptoHoldings)
        .filter(holding => holding.totalQuantity > 0)
        .map(holding => ({
          ...holding,
          averageBuyPrice: holding.totalInvested / holding.totalQuantity,
          currentValue: 0,
          unrealizedPnL: 0,
          unrealizedPnLPercentage: 0,
          allocationPercentage: 0
        }));

      portfolio.portfolioMetrics = portfolio.calculateMetrics();
      await portfolio.save();

      // Create alerts
      console.log(`🔔 Creating alerts for user: ${user.username}`);
      const alerts = await Alert.insertMany(
        sampleAlerts.map(alert => ({
          ...alert,
          user: user._id
        }))
      );

      console.log(`✅ Created portfolio and ${alerts.length} alerts for ${user.username}`);
    }

    // Create sample data summary
    const userCount = await User.countDocuments();
    const portfolioCount = await Portfolio.countDocuments();
    const transactionCount = await Transaction.countDocuments();
    const alertCount = await Alert.countDocuments();

    console.log('\n📈 Database seeding completed!');
    console.log(`📊 Users: ${userCount}`);
    console.log(`💼 Portfolios: ${portfolioCount}`);
    console.log(`💰 Transactions: ${transactionCount}`);
    console.log(`🔔 Alerts: ${alertCount}`);
    console.log('\n🚀 You can now login with:');
    console.log('👤 demo_user / demo123');
    console.log('👤 crypto_enthusiast / crypto123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run seeding if called directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('✨ Seeding completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase, sampleCryptos };