const express = require('express');
const CryptoService = require('../services/cryptoService');
const { auth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/crypto/markets
// @desc    Get cryptocurrency market data
// @access  Public
router.get('/markets', optionalAuth, async (req, res) => {
  try {
    const {
      page = 1,
      per_page = 50,
      order = 'market_cap_desc',
      sparkline = false,
      price_change_percentage = '24h'
    } = req.query;

    const markets = await CryptoService.getMarkets({
      page: parseInt(page),
      per_page: parseInt(per_page),
      order,
      sparkline: sparkline === 'true',
      price_change_percentage
    });

    res.json(markets);

  } catch (error) {
    console.error('Get markets error:', error);
    res.status(500).json({
      message: 'Server error fetching market data'
    });
  }
});

// @route   GET /api/crypto/search
// @desc    Search cryptocurrencies
// @access  Public
router.get('/search', async (req, res) => {
  try {
    const { query } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        message: 'Search query must be at least 2 characters'
      });
    }

    const results = await CryptoService.searchCoins(query);

    res.json({
      results: results.coins.map(coin => ({
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol,
        image: coin.large,
        market_cap_rank: coin.market_cap_rank,
        thumb: coin.thumb
      }))
    });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      message: 'Server error searching cryptocurrencies'
    });
  }
});

// @route   GET /api/crypto/coin/:id
// @desc    Get detailed cryptocurrency data
// @access  Public
router.get('/coin/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      localization = false,
      tickers = false,
      market_data = true,
      community_data = false,
      developer_data = false,
      sparkline = false
    } = req.query;

    const coin = await CryptoService.getCoinDetails(id, {
      localization: localization === 'true',
      tickers: tickers === 'true',
      market_data: market_data === 'true',
      community_data: community_data === 'true',
      developer_data: developer_data === 'true',
      sparkline: sparkline === 'true'
    });

    res.json(coin);

  } catch (error) {
    console.error('Get coin details error:', error);
    res.status(500).json({
      message: 'Cryptocurrency not found'
    });
  }
});

// @route   GET /api/crypto/coin/:id/chart
// @desc    Get cryptocurrency price chart data
// @access  Public
router.get('/coin/:id/chart', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      vs_currency = 'usd',
      days = '7',
      interval = 'hourly'
    } = req.query;

    const chart = await CryptoService.getCoinChart(id, {
      vs_currency,
      days: parseInt(days),
      interval
    });

    res.json(chart);

  } catch (error) {
    console.error('Get chart data error:', error);
    res.status(500).json({
      message: 'Server error fetching chart data'
    });
  }
});

// @route   GET /api/crypto/trending
// @desc    Get trending cryptocurrencies
// @access  Public
router.get('/trending', async (req, res) => {
  try {
    const trending = await CryptoService.getTrendingCoins();

    res.json({
      coins: trending.coins.map(coin => ({
        id: coin.item.id,
        name: coin.item.name,
        symbol: coin.item.symbol,
        market_cap_rank: coin.item.market_cap_rank,
        thumb: coin.item.thumb,
        small: coin.item.small,
        large: coin.item.large,
        slug: coin.item.slug
      }))
    });

  } catch (error) {
    console.error('Get trending error:', error);
    res.status(500).json({
      message: 'Server error fetching trending cryptocurrencies'
    });
  }
});

// @route   GET /api/crypto/global
// @desc    Get global cryptocurrency market data
// @access  Public
router.get('/global', async (req, res) => {
  try {
    const global = await CryptoService.getGlobalData();

    res.json({
      data: {
        active_cryptocurrencies: global.data.active_cryptocurrencies,
        upcoming_icos: global.data.upcoming_icos,
        ongoing_icos: global.data.ongoing_icos,
        ended_icos: global.data.ended_icos,
        markets: global.data.markets,
        total_market_cap: global.data.total_market_cap,
        total_volume: global.data.total_volume,
        market_cap_percentage: global.data.market_cap_percentage,
        market_cap_change_percentage_24h_usd: global.data.market_cap_change_percentage_24h_usd,
        updated_at: global.data.updated_at
      }
    });

  } catch (error) {
    console.error('Get global data error:', error);
    res.status(500).json({
      message: 'Server error fetching global market data'
    });
  }
});

// @route   GET /api/crypto/price/:id
// @desc    Get current price for specific cryptocurrencies
// @access  Public
router.get('/price/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { vs_currencies = 'usd', include_24hr_change = 'true' } = req.query;

    const price = await CryptoService.getPrice(id, {
      vs_currencies: vs_currencies.split(','),
      include_24hr_change: include_24hr_change === 'true'
    });

    res.json(price);

  } catch (error) {
    console.error('Get price error:', error);
    res.status(500).json({
      message: 'Server error fetching price data'
    });
  }
});

// @route   GET /api/crypto/prices
// @desc    Get current prices for multiple cryptocurrencies
// @access  Public
router.get('/prices', async (req, res) => {
  try {
    const {
      ids,
      vs_currencies = 'usd',
      include_24hr_change = 'true',
      include_market_cap = 'false',
      include_24hr_vol = 'false'
    } = req.query;

    if (!ids) {
      return res.status(400).json({
        message: 'Cryptocurrency IDs are required'
      });
    }

    const price = await CryptoService.getPrices(ids.split(','), {
      vs_currencies: vs_currencies.split(','),
      include_24hr_change: include_24hr_change === 'true',
      include_market_cap: include_market_cap === 'true',
      include_24hr_vol: include_24hr_vol === 'true'
    });

    res.json(price);

  } catch (error) {
    console.error('Get prices error:', error);
    res.status(500).json({
      message: 'Server error fetching prices'
    });
  }
});

// @route   GET /api/crypto/categories
// @desc    Get cryptocurrency categories
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const { page = 1, per_page = 50 } = req.query;

    const categories = await CryptoService.getCategories({
      page: parseInt(page),
      per_page: parseInt(per_page)
    });

    res.json(categories);

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      message: 'Server error fetching categories'
    });
  }
});

// @route   GET /api/crypto/exchanges
// @desc    Get cryptocurrency exchanges
// @access  Public
router.get('/exchanges', async (req, res) => {
  try {
    const {
      page = 1,
      per_page = 50,
      order = 'volume_desc'
    } = req.query;

    const exchanges = await CryptoService.getExchanges({
      page: parseInt(page),
      per_page: parseInt(per_page),
      order
    });

    res.json(exchanges);

  } catch (error) {
    console.error('Get exchanges error:', error);
    res.status(500).json({
      message: 'Server error fetching exchanges'
    });
  }
});

// @route   GET /api/crypto/supported-currencies
// @desc    Get list of supported cryptocurrencies
// @access  Public
router.get('/supported-currencies', async (req, res) => {
  try {
    const currencies = await CryptoService.getSupportedCurrencies();

    res.json({
      currencies: currencies.map(currency => ({
        id: currency.id,
        symbol: currency.symbol,
        name: currency.name
      }))
    });

  } catch (error) {
    console.error('Get supported currencies error:', error);
    res.status(500).json({
      message: 'Server error fetching supported currencies'
    });
  }
});

// @route   POST /api/crypto/refresh
// @desc    Refresh price data cache
// @access  Private (admin)
router.post('/refresh', auth, async (req, res) => {
  try {
    // In a real app, you would check if the user is an admin
    await CryptoService.refreshCache();
    
    res.json({
      message: 'Price data cache refreshed successfully'
    });

  } catch (error) {
    console.error('Refresh cache error:', error);
    res.status(500).json({
      message: 'Server error refreshing cache'
    });
  }
});

module.exports = router;