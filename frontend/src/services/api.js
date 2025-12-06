import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('crypto-portfolio-auth');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.post('/auth/change-password', data),
};

// Portfolio API
export const portfolioAPI = {
  getPortfolio: () => api.get('/portfolio'),
  getTransactions: (params) => api.get('/portfolio/transactions', { params }),
  addTransaction: (data) => api.post('/portfolio/transaction', data),
  updateTransaction: (id, data) => api.put(`/portfolio/transaction/${id}`, data),
  deleteTransaction: (id) => api.delete(`/portfolio/transaction/${id}`),
  refreshPortfolio: () => api.post('/portfolio/refresh'),
};

// Alert API
export const alertAPI = {
  getAlerts: () => api.get('/alerts'),
  createAlert: (data) => api.post('/alerts', data),
  updateAlert: (id, data) => api.put(`/alerts/${id}`, data),
  deleteAlert: (id) => api.delete(`/alerts/${id}`),
  toggleAlert: (id) => api.post(`/alerts/${id}/toggle`),
  resetAlert: (id) => api.post(`/alerts/${id}/reset`),
  getAlertHistory: (id) => api.get(`/alerts/history/${id}`),
  getAlertStats: () => api.get('/alerts/stats'),
};

// Crypto API
export const cryptoAPI = {
  getMarkets: (params) => api.get('/crypto/markets', { params }),
  searchCoins: (query) => api.get('/crypto/search', { params: { query } }),
  getCoinDetails: (id, params) => api.get(`/crypto/coin/${id}`, { params }),
  getCoinChart: (id, params) => api.get(`/crypto/coin/${id}/chart`, { params }),
  getTrending: () => api.get('/crypto/trending'),
  getGlobal: () => api.get('/crypto/global'),
  getPrice: (id, params) => api.get(`/crypto/price/${id}`, { params }),
  getPrices: (ids, params) => api.get('/crypto/prices', { params: { ids: ids.join(','), ...params } }),
};

// User API
export const userAPI = {
  getProfile: () => api.get('/user/profile'),
  updateProfile: (data) => api.put('/user/profile', data),
  getDashboard: () => api.get('/user/dashboard'),
  getStats: () => api.get('/user/stats'),
  deleteAccount: (data) => api.delete('/user/account', { data }),
  exportData: (data) => api.post('/user/export-data', data),
  clearData: (data) => api.post('/user/clear-data', data),
};

export { api };
