<div align="center">

# Crypto Portfolio Tracker with Price Alerts

<img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB"/>
<img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js"/>
<img src="https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React"/>
<img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js"/>
<img src="https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white" alt="Socket.io"/>
<img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="License"/>

**A full-stack MERN application for tracking cryptocurrency portfolios with real-time price updates and customizable price alerts**

[Features](#-features) | [Quick Start](#-quick-start) | [API Documentation](#-api-documentation) | [Architecture](#-architecture)

</div>

---

## Table of Contents

- [About The Project](#about-the-project)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Quick Start](#-quick-start)
- [Project Structure](#-project-structure)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)
- [Database Schema](#-database-schema)
- [Deployment](#-deployment)
- [Contributing](#-contributing)
- [License](#-license)

---

## About The Project

**Crypto Portfolio Tracker** is a comprehensive cryptocurrency portfolio management application that allows users to:

- Track their cryptocurrency holdings in real-time
- Record buy/sell transactions with detailed cost basis tracking
- Set up customizable price alerts for multiple conditions
- Receive real-time notifications when alerts are triggered
- View portfolio performance, P&L, and allocation analytics

### Who Is This For?

| User Type | Use Case |
|-----------|----------|
| **Crypto Investors** | Track portfolio performance and manage holdings |
| **Active Traders** | Monitor positions and set price alerts |
| **Portfolio Managers** | Analyze allocation and diversification |
| **DeFi Users** | Track multiple assets across protocols |

---

## Features

### Portfolio Management

| Feature | Description | Status |
|---------|-------------|--------|
| **Transaction Tracking** | Record buy/sell transactions with price, quantity, and fees | Ready |
| **Holdings Overview** | View all holdings with current values and P&L | Ready |
| **Cost Basis Calculation** | Automatic average cost basis calculation | Ready |
| **Portfolio Metrics** | Total value, P&L, allocation percentages | Ready |
| **Performance Tracking** | Track best/worst performers and diversification | Ready |

### Price Alerts

| Feature | Description | Status |
|---------|-------------|--------|
| **Price Above/Below** | Alert when price crosses a threshold | Ready |
| **Percentage Change** | Alert on 24h percentage movements | Ready |
| **Volume Alerts** | Alert on trading volume conditions | Ready |
| **Market Cap Alerts** | Alert on market cap thresholds | Ready |
| **Real-time Notifications** | WebSocket-powered instant notifications | Ready |
| **Alert History** | Track all triggered alerts with timestamps | Ready |
| **Cooldown System** | Prevent alert spam with configurable cooldowns | Ready |

### Real-time Features

| Feature | Description | Status |
|---------|-------------|--------|
| **Live Price Updates** | Real-time price data via WebSocket | Ready |
| **Push Notifications** | Browser notifications for triggered alerts | Ready |
| **Auto-refresh Portfolio** | Portfolio values update automatically | Ready |

### User Features

| Feature | Description | Status |
|---------|-------------|--------|
| **JWT Authentication** | Secure token-based authentication | Ready |
| **User Preferences** | Theme, currency, notification settings | Ready |
| **Data Export** | Export portfolio data as JSON | Ready |
| **Account Management** | Profile updates, password change | Ready |

---

## Tech Stack

### Frontend

| Technology | Purpose | Version |
|------------|---------|---------|
| **React** | UI framework | 18.2.0 |
| **React Router** | Client-side routing | 6.15.0 |
| **React Query** | Server state management | 3.39.3 |
| **Zustand** | Client state management | 4.4.1 |
| **Socket.io Client** | Real-time communication | 4.7.2 |
| **Chart.js** | Data visualization | 4.4.0 |
| **Tailwind CSS** | Styling | 3.3.3 |
| **React Hook Form** | Form handling | 7.45.4 |
| **Axios** | HTTP client | 1.5.0 |

### Backend

| Technology | Purpose | Version |
|------------|---------|---------|
| **Node.js** | Runtime environment | 18+ |
| **Express.js** | Web framework | 4.18.2 |
| **Mongoose** | MongoDB ODM | 7.5.0 |
| **Socket.io** | WebSocket server | 4.7.2 |
| **JWT** | Authentication | 9.0.2 |
| **Bcrypt.js** | Password hashing | 2.4.3 |
| **Winston** | Logging | 3.10.0 |
| **Express Validator** | Input validation | 7.0.1 |

### External APIs

| Service | Purpose |
|---------|---------|
| **CoinGecko API** | Cryptocurrency price data, market data, search |

---

## Architecture

### System Overview

```
+-------------------------------------------------------------------+
|                          CLIENT (React)                            |
|  +-------------+  +-------------+  +-------------+                 |
|  |  Dashboard  |  |  Portfolio  |  |   Alerts    |                 |
|  +-------------+  +-------------+  +-------------+                 |
|          |               |               |                         |
|          +---------------+---------------+                         |
|                          |                                         |
|  +-------------------------------------------------------+        |
|  |             React Query + Zustand                      |        |
|  |        (Server & Client State Management)              |        |
|  +-------------------------------------------------------+        |
|                          |                                         |
|  +-------------+  +-------------+                                  |
|  | Socket.io   |  |   Axios     |                                  |
|  |  Client     |  | HTTP Client |                                  |
|  +------+------+  +------+------+                                  |
+---------|-----------------|-----------------------------------------+
          |                 |
          |  WebSocket      |  REST API
          |                 |
+---------|-----------------|-----------------------------------------+
|         |                 |          SERVER (Node.js/Express)       |
|  +------+------+  +-------+------+                                  |
|  | Socket.io   |  |   Express    |                                  |
|  |  Server     |  |   Routes     |                                  |
|  +------+------+  +-------+------+                                  |
|         |                 |                                         |
|  +-------------------------------------------------------+         |
|  |              Services Layer                            |         |
|  |  +--------------+ +---------------+                    |         |
|  |  |CryptoService | | AlertService  |                    |         |
|  |  +--------------+ +---------------+                    |         |
|  +-------------------------------------------------------+         |
|                          |                                          |
|  +-------------------------------------------------------+         |
|  |            MongoDB (Mongoose)                          |         |
|  |  +--------+ +-----------+ +-------+ +-------------+    |         |
|  |  |  User  | | Portfolio | | Alert | | Transaction |    |         |
|  |  +--------+ +-----------+ +-------+ +-------------+    |         |
|  +-------------------------------------------------------+         |
+--------------------------------------------------------------------+
```

### Data Flow

1. **Price Updates**: CoinGecko API -> CryptoService -> Socket.io -> All Clients
2. **Alert Triggering**: Price Update -> AlertService -> Check Conditions -> Trigger -> Notify User
3. **Portfolio Updates**: Transaction -> Portfolio Recalculation -> Client Update

---

## Quick Start

### Prerequisites

| Requirement | Minimum Version | Check Command |
|-------------|-----------------|---------------|
| Node.js | 18.0.0 | `node --version` |
| npm | 9.0.0 | `npm --version` |
| MongoDB | 5.0.0 | `mongod --version` |
| Git | 2.0.0 | `git --version` |

### Installation

#### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/crypto-portfolio-mern.git
cd crypto-portfolio-mern
```

#### Step 2: Set Up Environment Variables

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your configuration

# Frontend (optional)
cd ../frontend
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env
```

#### Step 3: Install Dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

#### Step 4: Start MongoDB

```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:7.0

# Or start local MongoDB
mongod
```

#### Step 5: Start the Application

```bash
# Terminal 1: Start Backend
cd backend
npm run dev

# Terminal 2: Start Frontend
cd frontend
npm start
```

#### Step 6: Access the Application

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000/api |
| Health Check | http://localhost:5000/api/health |

---

## Project Structure

```
crypto-portfolio-mern/
|
+-- backend/                          # Node.js Backend
|   +-- middleware/
|   |   +-- auth.js                   # JWT authentication middleware
|   +-- models/
|   |   +-- Alert.js                  # Price alert schema
|   |   +-- Portfolio.js              # Portfolio schema
|   |   +-- Transaction.js            # Transaction schema
|   |   +-- User.js                   # User schema
|   +-- routes/
|   |   +-- alert.js                  # Alert CRUD endpoints
|   |   +-- auth.js                   # Authentication endpoints
|   |   +-- crypto.js                 # Cryptocurrency data endpoints
|   |   +-- portfolio.js              # Portfolio management endpoints
|   |   +-- user.js                   # User profile endpoints
|   +-- services/
|   |   +-- alertService.js           # Alert monitoring and triggering
|   |   +-- cryptoService.js          # CoinGecko API integration
|   +-- seed/
|   |   +-- seedData.js               # Database seeding script
|   +-- server.js                     # Express app entry point
|   +-- package.json
|   +-- Dockerfile
|   +-- .env.example
|
+-- frontend/                          # React Frontend
|   +-- src/
|   |   +-- components/
|   |   |   +-- Layout/               # App layout components
|   |   |   +-- UI/                   # Reusable UI components
|   |   +-- contexts/
|   |   |   +-- AuthContext.js        # Authentication context
|   |   +-- pages/
|   |   |   +-- Auth/                 # Login/Register pages
|   |   |   +-- Dashboard/            # Dashboard page
|   |   |   +-- Portfolio/            # Portfolio management page
|   |   |   +-- Alerts/               # Alerts management page
|   |   |   +-- Settings/             # Settings page
|   |   +-- services/
|   |   |   +-- api.js                # Axios API client
|   |   |   +-- socket.js             # Socket.io client
|   |   +-- store/
|   |   |   +-- index.js              # Zustand stores
|   |   +-- App.js                    # Main app component
|   |   +-- index.js                  # Entry point
|   |   +-- index.css                 # Global styles
|   +-- package.json
|   +-- Dockerfile
|   +-- nginx.conf
|
+-- docker-compose.yml                # Docker orchestration
+-- README.md                         # This file
```

---

## Environment Variables

### Backend (.env)

```bash
# ===========================================
# SERVER
# ===========================================
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# ===========================================
# DATABASE
# ===========================================
MONGODB_URI=mongodb://localhost:27017/crypto-portfolio

# ===========================================
# AUTHENTICATION
# ===========================================
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
```

---

## API Documentation

### Base URL

```
Development: http://localhost:5000/api
Production:  https://your-domain.com/api
```

### Authentication Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/auth/register` | Register new user | No |
| `POST` | `/auth/login` | Login user | No |
| `GET` | `/auth/me` | Get current user | Yes |
| `PUT` | `/auth/profile` | Update profile | Yes |
| `POST` | `/auth/change-password` | Change password | Yes |
| `POST` | `/auth/logout` | Logout user | Yes |

### Portfolio Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/portfolio` | Get user portfolio | Yes |
| `POST` | `/portfolio/transaction` | Add transaction | Yes |
| `GET` | `/portfolio/transactions` | List transactions | Yes |
| `PUT` | `/portfolio/transaction/:id` | Update transaction | Yes |
| `DELETE` | `/portfolio/transaction/:id` | Delete transaction | Yes |
| `POST` | `/portfolio/refresh` | Refresh portfolio | Yes |

### Alert Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/alerts` | Get user alerts | Yes |
| `POST` | `/alerts` | Create alert | Yes |
| `PUT` | `/alerts/:id` | Update alert | Yes |
| `DELETE` | `/alerts/:id` | Delete alert | Yes |
| `POST` | `/alerts/:id/toggle` | Toggle alert active | Yes |
| `POST` | `/alerts/:id/reset` | Reset triggered alert | Yes |

### Crypto Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/crypto/markets` | Get market data | No |
| `GET` | `/crypto/search` | Search cryptocurrencies | No |
| `GET` | `/crypto/coin/:id` | Get coin details | No |
| `GET` | `/crypto/coin/:id/chart` | Get price chart | No |
| `GET` | `/crypto/trending` | Get trending coins | No |
| `GET` | `/crypto/global` | Get global market data | No |

### Example Requests

#### Register User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "SecurePass123"
  }'
```

#### Add Transaction

```bash
curl -X POST http://localhost:5000/api/portfolio/transaction \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "cryptoId": "bitcoin",
    "type": "buy",
    "quantity": 0.5,
    "pricePerUnit": 42000,
    "fees": 10
  }'
```

#### Create Price Alert

```bash
curl -X POST http://localhost:5000/api/alerts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "cryptoId": "bitcoin",
    "alertType": "price_above",
    "targetValue": 50000,
    "cooldownMinutes": 60
  }'
```

---

## Database Schema

### User Model

| Field | Type | Description |
|-------|------|-------------|
| `username` | String | Unique username, 3-30 chars |
| `email` | String | Unique email, lowercase |
| `password` | String | Hashed password, min 6 chars |
| `preferences` | Object | Theme, currency, notifications |
| `portfolio` | Object | Summary metrics |
| `isActive` | Boolean | Account status |
| `createdAt` | Date | Account creation date |

### Transaction Model

| Field | Type | Description |
|-------|------|-------------|
| `user` | ObjectId | Reference to User |
| `cryptoId` | String | e.g., 'bitcoin' |
| `cryptoSymbol` | String | e.g., 'BTC' |
| `type` | String | 'buy' or 'sell' |
| `quantity` | Number | Amount of crypto |
| `pricePerUnit` | Number | Price at transaction |
| `totalValue` | Number | Calculated total |
| `fees` | Number | Transaction fees |
| `transactionDate` | Date | Date of transaction |

### Alert Model

| Field | Type | Description |
|-------|------|-------------|
| `user` | ObjectId | Reference to User |
| `cryptoId` | String | Cryptocurrency ID |
| `alertType` | String | Type of alert condition |
| `targetValue` | Number | Target value to trigger |
| `isActive` | Boolean | Alert enabled status |
| `isTriggered` | Boolean | Has been triggered |
| `cooldownMinutes` | Number | Cooldown between triggers |
| `triggerCount` | Number | Total times triggered |

---

## Deployment

### Using Docker Compose

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Manual Deployment

1. **Backend**: Deploy to any Node.js hosting (Railway, Render, Heroku, AWS)
2. **Frontend**: Deploy to static hosting (Vercel, Netlify, AWS S3)
3. **Database**: Use MongoDB Atlas for managed database

### Environment Setup for Production

```bash
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/crypto-portfolio
JWT_SECRET=your-production-secret-key
CLIENT_URL=https://your-frontend-domain.com
```

---

## Demo Credentials

```bash
# Demo user
Username: demo_user
Password: demo123

# Crypto enthusiast
Username: crypto_enthusiast
Password: crypto123
```

---

## Troubleshooting

### Common Issues

**MongoDB Connection Error**
```bash
# Check MongoDB is running
sudo systemctl status mongod

# Start MongoDB
sudo systemctl start mongod
```

**CORS Error**
```bash
# Update CLIENT_URL in backend .env
CLIENT_URL=http://localhost:3000
```

**Port Already in Use**
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

---

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

Distributed under the **MIT License**. See `LICENSE` for more information.

---

<div align="center">

**Made with MERN Stack by Matrix Agent**

</div>
