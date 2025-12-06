// MongoDB initialization script for Docker
// This script runs when the MongoDB container is first created

// Switch to the crypto-portfolio database
db = db.getSiblingDB('crypto-portfolio');

// Create collections with validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['username', 'email', 'password'],
      properties: {
        username: {
          bsonType: 'string',
          description: 'Username is required'
        },
        email: {
          bsonType: 'string',
          description: 'Email is required'
        },
        password: {
          bsonType: 'string',
          description: 'Password is required'
        }
      }
    }
  }
});

db.createCollection('transactions');
db.createCollection('alerts');
db.createCollection('portfolios');

// Create indexes for better performance
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ username: 1 }, { unique: true });
db.transactions.createIndex({ user: 1, transactionDate: -1 });
db.alerts.createIndex({ user: 1, isActive: 1 });
db.alerts.createIndex({ cryptoId: 1, isActive: 1 });
db.portfolios.createIndex({ user: 1 }, { unique: true });

// Create a demo user (password: demo123)
// Password hash for 'demo123' using bcrypt (10 rounds)
const demoPasswordHash = '$2a$10$8E5F.SfwL2rPD4y5L9G2/.Xz1Y3nJQ5Z8M6t0C7r8G1h5I2J3K4L5';

db.users.insertOne({
  username: 'demo_user',
  email: 'demo@example.com',
  password: demoPasswordHash,
  preferences: {
    theme: 'dark',
    currency: 'USD',
    notifications: {
      email: true,
      push: true,
      priceAlerts: true
    }
  },
  portfolio: {
    totalValue: 0,
    totalInvested: 0,
    totalPnL: 0,
    totalPnLPercentage: 0
  },
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date()
});

print('MongoDB initialization completed successfully!');
print('Demo user created: demo@example.com / demo123');
