# 🚀 Complete CryptoPortfolio Pro - MERN Stack Installation & Setup Guide

## Overview

CryptoPortfolio Pro is a full-stack cryptocurrency portfolio tracking application built with the MERN stack (MongoDB, Express.js, React.js, Node.js). This comprehensive application provides real-time portfolio tracking, advanced analytics, and smart price alerts.

## 🎯 What You'll Get

### ✅ Complete MERN Stack Application
- **Backend**: Express.js API with MongoDB integration
- **Frontend**: Modern React application with real-time updates
- **Real-time**: Socket.io for live price updates and notifications
- **Authentication**: JWT-based secure user management
- **Database**: MongoDB with Mongoose ODM
- **Charts**: Interactive portfolio and price visualizations
- **Alerts**: Smart price alert system with multiple notification methods

### ✅ Professional Features
- Real-time price updates (5-second intervals)
- Portfolio analytics and performance metrics
- Interactive charts using Chart.js
- Dark/Light theme toggle
- Mobile-responsive design
- Secure authentication and data validation
- Comprehensive API documentation
- Docker deployment ready

### ✅ Free APIs & Services
- **CoinGecko API**: Free cryptocurrency data (no API key required)
- **MongoDB Atlas**: Free cloud database (or use local MongoDB)
- **No subscription fees**: Completely free to run and deploy

## 📋 System Requirements

### Minimum Requirements
- **Node.js**: v16.0.0 or higher
- **npm**: v8.0.0 or higher
- **MongoDB**: v5.0 or higher (local or cloud)
- **RAM**: 2GB minimum, 4GB recommended
- **Storage**: 1GB available space

### Recommended Setup
- **Node.js**: v18 LTS
- **MongoDB**: v6.0 or higher
- **RAM**: 8GB for optimal performance
- **Storage**: 5GB for logs and data

## 🏗️ Installation Methods

### Method 1: Quick Setup Script (Recommended)

1. **Download the project**
   ```bash
   git clone <repository-url>
   cd crypto-portfolio-mern
   ```

2. **Run the setup script**
   ```bash
   chmod +x setup.sh
   ./setup.sh
   ```

3. **With Docker (optional)**
   ```bash
   ./setup.sh --docker --seed
   ```

### Method 2: Manual Setup

#### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env file with your configuration
npm run dev
```

#### 2. Frontend Setup
```bash
cd frontend
npm install
npm start
```

### Method 3: Docker Deployment

```bash
# Build and start all services
docker-compose up --build -d

# Check service status
docker-compose ps

# View logs
docker-compose logs -f
```

## ⚙️ Configuration

### Backend Configuration (backend/.env)
```env
# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/crypto-portfolio

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Optional: Email/SMS notifications
EMAIL_SERVICE=sendgrid
SMS_SERVICE=twilio
```

### Frontend Configuration (frontend/.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

## 🗄️ Database Setup

### Option 1: Local MongoDB
1. Install MongoDB locally
2. Start MongoDB service
3. The application will create the database automatically

### Option 2: MongoDB Atlas (Cloud)
1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create new cluster
3. Get connection string
4. Update `MONGODB_URI` in backend/.env

### Option 3: Docker MongoDB
```bash
docker run -d -p 27017:27017 --name mongodb mongo:5.0
```

## 🚀 Getting Started

### 1. Start Development Servers
```bash
# From project root
npm run dev

# Or start individually
npm run dev:backend  # Terminal 1
npm run dev:frontend # Terminal 2
```

### 2. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health Check**: http://localhost:5000/api/health

### 3. Demo Account
```
Username: demo_user
Password: demo123
```

### 4. Sample Data
```bash
# Load sample portfolio, transactions, and alerts
npm run seed
```

## 📱 User Guide

### Portfolio Management
1. **Register/Login** to your account
2. **Add Transactions** using the "Add Transaction" button
3. **Track Holdings** in real-time
4. **View Analytics** and performance metrics

### Alert System
1. **Create Alerts** for price monitoring
2. **Choose Alert Types**:
   - Price above/below threshold
   - Percentage increase/decrease
   - Volume/market cap alerts
3. **Receive Notifications** via browser, email, or SMS

### Real-time Features
- **Live Price Updates** every 5 seconds
- **Portfolio Value** tracking with WebSocket
- **Instant Notifications** for triggered alerts
- **Dynamic Charts** with historical data

## 🔧 API Documentation

### Authentication Endpoints
```bash
# Register
POST /api/auth/register
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "secure123"
}

# Login
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "secure123"
}

# Get Profile
GET /api/auth/me
Authorization: Bearer <token>
```

### Portfolio Endpoints
```bash
# Get Portfolio
GET /api/portfolio
Authorization: Bearer <token>

# Add Transaction
POST /api/portfolio/transaction
Authorization: Bearer <token>
{
  "cryptoId": "bitcoin",
  "type": "buy",
  "quantity": 0.5,
  "pricePerUnit": 45000
}

# Get Transactions
GET /api/portfolio/transactions
Authorization: Bearer <token>
```

### Alert Endpoints
```bash
# Get Alerts
GET /api/alerts
Authorization: Bearer <token>

# Create Alert
POST /api/alerts
Authorization: Bearer <token>
{
  "cryptoId": "bitcoin",
  "alertType": "price_above",
  "targetValue": 50000
}
```

### Crypto Data Endpoints
```bash
# Get Market Data
GET /api/crypto/markets?per_page=50

# Search Cryptocurrencies
GET /api/crypto/search?query=bitcoin

# Get Coin Details
GET /api/crypto/coin/bitcoin

# Get Trending
GET /api/crypto/trending
```

## 🏗️ Project Structure

```
crypto-portfolio-mern/
├── backend/                    # Express.js API Server
│   ├── models/                # MongoDB Schemas
│   │   ├── User.js           # User model
│   │   ├── Portfolio.js      # Portfolio model
│   │   ├── Alert.js          # Alert model
│   │   └── Transaction.js    # Transaction model
│   ├── routes/               # API Routes
│   │   ├── auth.js          # Authentication
│   │   ├── portfolio.js     # Portfolio management
│   │   ├── alert.js         # Alert system
│   │   ├── crypto.js        # Crypto data
│   │   └── user.js          # User management
│   ├── middleware/           # Express Middleware
│   │   └── auth.js          # JWT authentication
│   ├── services/            # Business Logic
│   │   ├── cryptoService.js # CoinGecko integration
│   │   └── alertService.js  # Alert monitoring
│   ├── seed/                # Database Seeding
│   │   └── seedData.js      # Sample data
│   ├── server.js            # Main server file
│   ├── package.json         # Backend dependencies
│   ├── Dockerfile           # Backend Docker config
│   └── .env.example         # Environment template
├── frontend/                  # React Application
│   ├── src/
│   │   ├── components/      # Reusable Components
│   │   │   ├── Layout/      # Layout components
│   │   │   ├── UI/          # UI components
│   │   │   └── Charts/      # Chart components
│   │   ├── pages/           # Page Components
│   │   │   ├── Auth/        # Login/Register
│   │   │   ├── Dashboard/   # Main dashboard
│   │   │   ├── Portfolio/   # Portfolio page
│   │   │   ├── Alerts/      # Alerts page
│   │   │   └── Settings/    # Settings page
│   │   ├── contexts/        # React Contexts
│   │   ├── hooks/           # Custom hooks
│   │   ├── store/           # Zustand state management
│   │   ├── services/        # API services
│   │   ├── utils/           # Utility functions
│   │   ├── App.js           # Main app component
│   │   └── index.js         # Entry point
│   ├── public/              # Static files
│   ├── package.json         # Frontend dependencies
│   ├── Dockerfile           # Frontend Docker config
│   ├── nginx.conf           # Nginx configuration
│   └── tailwind.config.js   # Tailwind CSS config
├── docker-compose.yml        # Docker orchestration
├── setup.sh                 # Setup script
├── package.json             # Root package.json
└── README.md                # Documentation
```

## 🔒 Security Features

### Authentication & Authorization
- **JWT Tokens** for secure authentication
- **Password Hashing** with bcrypt (12 rounds)
- **Protected Routes** middleware
- **Token Expiration** handling

### Data Security
- **Input Validation** with express-validator
- **SQL Injection Prevention** with MongoDB
- **XSS Protection** with secure headers
- **CORS Configuration** for cross-origin requests
- **Rate Limiting** to prevent abuse

### API Security
- **Request Rate Limiting** (100 requests per 15 minutes)
- **Secure Headers** with Helmet.js
- **Environment Variable Protection**
- **Error Handling** without data leaks

## 📊 Performance Features

### Backend Optimization
- **MongoDB Indexing** for fast queries
- **API Response Caching** with intelligent TTL
- **Efficient Aggregation** pipelines
- **Connection Pooling** for database connections

### Frontend Optimization
- **React Query** for smart data caching
- **Code Splitting** for optimal bundle size
- **Lazy Loading** of components
- **Optimized Re-renders** with Zustand

### Real-time Performance
- **WebSocket Connections** for instant updates
- **Efficient Price Updates** with targeted API calls
- **Memory Management** with cleanup and optimization

## 🚀 Deployment

### Development Deployment
```bash
# Start development servers
npm run dev

# View logs
npm run logs

# Run tests
npm test
```

### Production Deployment
```bash
# Build frontend
npm run build

# Start production server
npm start
```

### Docker Production
```bash
# Build and deploy with Docker
docker-compose -f docker-compose.prod.yml up -d

# Or use the default compose file
docker-compose up -d --build
```

### Environment Variables for Production
```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/crypto-portfolio
JWT_SECRET=very-secure-production-secret
CLIENT_URL=https://your-domain.com
```

## 🔧 Troubleshooting

### Common Issues

**Port Already in Use**
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Change port in .env
PORT=3001
```

**MongoDB Connection Error**
```bash
# Check MongoDB status
sudo systemctl status mongod

# Start MongoDB
sudo systemctl start mongod

# Check MongoDB logs
tail -f /var/log/mongodb/mongod.log
```

**CORS Error**
```bash
# Update CLIENT_URL in backend/.env
CLIENT_URL=http://localhost:3000

# Or for production
CLIENT_URL=https://your-domain.com
```

**Build Errors**
```bash
# Clear cache and reinstall
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Debug Mode
```bash
# Backend debug logging
NODE_ENV=development DEBUG=* npm run dev

# Frontend debug
npm start
```

## 📈 Monitoring & Logs

### Backend Logs
```bash
# View application logs
tail -f backend/logs/app.log

# View error logs
tail -f backend/logs/error.log

# Docker logs
docker-compose logs -f backend
```

### Frontend Monitoring
- **React Developer Tools**
- **Browser Console** for errors
- **Network Tab** for API calls
- **Performance Tab** for metrics

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create feature branch
3. Make changes
4. Run tests
5. Submit pull request

### Code Standards
- **ESLint** for JavaScript linting
- **Prettier** for code formatting
- **Conventional Commits** for git messages
- **Component Documentation** for React components

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🆘 Support

### Getting Help
1. **Check Documentation**: Review this README and other docs
2. **Search Issues**: Look for existing GitHub issues
3. **Run Setup Script**: Use `./setup.sh --help` for options
4. **Check Logs**: Review console logs for errors

### Feature Requests
- Open GitHub issues for new features
- Provide clear use cases and requirements
- Discuss implementation with maintainers

---

## 🎉 Success Checklist

After setup, verify you have:

- [ ] ✅ Backend server running on port 5000
- [ ] ✅ Frontend application running on port 3000
- [ ] ✅ MongoDB connected (local or cloud)
- [ ] ✅ User registration/login working
- [ ] ✅ Portfolio transactions can be added
- [ ] ✅ Real-time price updates working
- [ ] ✅ Alert creation and triggering
- [ ] ✅ Charts displaying portfolio data
- [ ] ✅ Theme toggle functioning
- [ ] ✅ Mobile responsiveness working

**🎊 Congratulations! You now have a fully functional, production-ready cryptocurrency portfolio tracking application!**

For more detailed information, see the [README.md](README.md) and [API documentation](API.md).

---

**Built with ❤️ using MERN Stack | MiniMax Agent**