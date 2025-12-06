const axios = require('axios');

class CryptoService {
  constructor() {
    this.baseURL = 'https://api.coingecko.com/api/v3';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  // Initialize service and cache supported coins
  async initialize() {
    try {
      await this.getSupportedCurrencies();
      console.log('CryptoService initialized');
    } catch (error) {
      console.error('Failed to initialize CryptoService:', error);
    }
  }

  // Get cryptocurrency market data
  async getMarkets(options = {}) {
    const {
      page = 1,
      per_page = 50,
      order = 'market_cap_desc',
      sparkline = false,
      price_change_percentage = '24h'
    } = options;

    const cacheKey = `markets-${page}-${per_page}-${order}-${sparkline}-${price_change_percentage}`;
    
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.baseURL}/coins/markets`, {
        params: {
          vs_currency: 'usd',
          order,
          per_page,
          page,
          sparkline,
          price_change_percentage
        },
        timeout: 10000
      });

      const data = response.data;
      
      // Cache the result
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      return data;
    } catch (error) {
      console.error('Error fetching markets:', error.message);
      throw new Error('Failed to fetch market data');
    }
  }

  // Search for cryptocurrencies
  async searchCoins(query) {
    try {
      const response = await axios.get(`${this.baseURL}/search`, {
        params: { query },
        timeout: 5000
      });

      return response.data;
    } catch (error) {
      console.error('Error searching coins:', error.message);
      throw new Error('Failed to search cryptocurrencies');
    }
  }

  // Get detailed coin information
  async getCoinDetails(coinId, options = {}) {
    const {
      localization = false,
      tickers = false,
      market_data = true,
      community_data = false,
      developer_data = false,
      sparkline = false
    } = options;

    const cacheKey = `coin-${coinId}-${localization}-${tickers}-${market_data}-${community_data}-${developer_data}-${sparkline}`;
    
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.baseURL}/coins/${coinId}`, {
        params: {
          localization,
          tickers,
          market_data,
          community_data,
          developer_data,
          sparkline
        },
        timeout: 10000
      });

      const data = response.data;
      
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      return data;
    } catch (error) {
      console.error(`Error fetching coin ${coinId}:`, error.message);
      throw new Error(`Failed to fetch details for ${coinId}`);
    }
  }

  // Get coin chart data
  async getCoinChart(coinId, options = {}) {
    const { vs_currency = 'usd', days = 7, interval = 'hourly' } = options;

    try {
      const response = await axios.get(`${this.baseURL}/coins/${coinId}/market_chart`, {
        params: {
          vs_currency,
          days,
          interval
        },
        timeout: 10000
      });

      return response.data;
    } catch (error) {
      console.error(`Error fetching chart for ${coinId}:`, error.message);
      throw new Error(`Failed to fetch chart data for ${coinId}`);
    }
  }

  // Get trending cryptocurrencies
  async getTrendingCoins() {
    try {
      const response = await axios.get(`${this.baseURL}/search/trending`, {
        timeout: 5000
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching trending:', error.message);
      throw new Error('Failed to fetch trending cryptocurrencies');
    }
  }

  // Get global market data
  async getGlobalData() {
    const cacheKey = 'global-data';
    
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.baseURL}/global`, {
        timeout: 5000
      });

      const data = response.data;
      
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      return data;
    } catch (error) {
      console.error('Error fetching global data:', error.message);
      throw new Error('Failed to fetch global market data');
    }
  }

  // Get price for specific cryptocurrency
  async getPrice(coinId, options = {}) {
    const { vs_currencies = ['usd'], include_24hr_change = true } = options;

    try {
      const response = await axios.get(`${this.baseURL}/simple/price`, {
        params: {
          ids: coinId,
          vs_currencies: vs_currencies.join(','),
          include_24hr_change,
          precision: 'full'
        },
        timeout: 5000
      });

      return response.data;
    } catch (error) {
      console.error(`Error fetching price for ${coinId}:`, error.message);
      throw new Error(`Failed to fetch price for ${coinId}`);
    }
  }

  // Get prices for multiple cryptocurrencies
  async getPrices(coinIds, options = {}) {
    const {
      vs_currencies = ['usd'],
      include_24hr_change = true,
      include_market_cap = false,
      include_24hr_vol = false
    } = options;

    try {
      const response = await axios.get(`${this.baseURL}/simple/price`, {
        params: {
          ids: coinIds.join(','),
          vs_currencies: vs_currencies.join(','),
          include_24hr_change,
          include_market_cap,
          include_24hr_vol,
          precision: 'full'
        },
        timeout: 5000
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching prices:', error.message);
      throw new Error('Failed to fetch cryptocurrency prices');
    }
  }

  // Get cryptocurrency categories
  async getCategories(options = {}) {
    const { page = 1, per_page = 50 } = options;

    try {
      const response = await axios.get(`${this.baseURL}/coins/categories`, {
        params: { page, per_page },
        timeout: 8000
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching categories:', error.message);
      throw new Error('Failed to fetch cryptocurrency categories');
    }
  }

  // Get exchanges
  async getExchanges(options = {}) {
    const { page = 1, per_page = 50, order = 'volume_desc' } = options;

    try {
      const response = await axios.get(`${this.baseURL}/exchanges`, {
        params: { page, per_page, order },
        timeout: 8000
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching exchanges:', error.message);
      throw new Error('Failed to fetch exchanges');
    }
  }

  // Get supported cryptocurrencies
  async getSupportedCurrencies() {
    const cacheKey = 'supported-currencies';
    
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheTimeout * 10) { // Cache for 50 minutes
        return cached.data;
      }
    }

    try {
      const response = await axios.get(`${this.baseURL}/coins/list`, {
        timeout: 10000
      });

      const data = response.data;
      
      this.cache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      return data;
    } catch (error) {
      console.error('Error fetching supported currencies:', error.message);
      return [];
    }
  }

  // Get crypto info by ID
  async getCryptoInfo(coinId) {
    try {
      // First try to get from markets for efficiency
      const markets = await this.getMarkets({ per_page: 100, order: 'market_cap_desc' });
      const coin = markets.find(c => c.id === coinId);
      
      if (coin) {
        return {
          id: coin.id,
          name: coin.name,
          symbol: coin.symbol,
          image: coin.image
        };
      }

      // Fallback to detailed search
      const search = await this.searchCoins(coinId);
      const foundCoin = search.coins.find(c => 
        c.id === coinId || 
        c.symbol.toLowerCase() === coinId.toLowerCase() ||
        c.name.toLowerCase() === coinId.toLowerCase()
      );

      if (foundCoin) {
        return {
          id: foundCoin.id,
          name: foundCoin.name,
          symbol: foundCoin.symbol,
          image: foundCoin.large
        };
      }

      return null;
    } catch (error) {
      console.error(`Error getting crypto info for ${coinId}:`, error.message);
      return null;
    }
  }

  // Update all prices and emit to connected clients
  async updatePrices(io) {
    try {
      // Get popular cryptocurrencies for updates
      const popularCoins = [
        'bitcoin', 'ethereum', 'binancecoin', 'cardano', 'solana',
        'polkadot', 'chainlink', 'litecoin', 'polygon', 'avalanche-2',
        'uniswap', 'ripple', 'dogecoin', 'shiba-inu', 'cosmos',
        'near', 'algorand', 'fantom', 'internet-computer', 'tron'
      ];

      const prices = await this.getPrices(popularCoins, {
        vs_currencies: ['usd'],
        include_24hr_change: true,
        include_market_cap: true
      });

      // Emit price updates to all connected clients
      io.emit('price-update', {
        timestamp: new Date().toISOString(),
        prices
      });

      return prices;
    } catch (error) {
      console.error('Error updating prices:', error.message);
      throw error;
    }
  }

  // Refresh cache manually
  refreshCache() {
    this.cache.clear();
    console.log('CryptoService cache cleared');
  }

  // Get cache statistics
  getCacheStats() {
    const stats = {
      size: this.cache.size,
      entries: []
    };

    this.cache.forEach((value, key) => {
      stats.entries.push({
        key,
        age: Date.now() - value.timestamp,
        isExpired: Date.now() - value.timestamp > this.cacheTimeout
      });
    });

    return stats;
  }
}

module.exports = new CryptoService();