import React, { useEffect, useState } from 'react';
import { useQuery } from 'react-query';
import { userAPI, cryptoAPI } from '../../services/api';
import { usePortfolioStore, useCryptoStore, useUIStore } from '../../store';
import LoadingSpinner from '../../components/UI/LoadingSpinner';

const Dashboard = () => {
  const { holdings, metrics, updateWithPrices } = usePortfolioStore();
  const { priceData } = useCryptoStore();
  const { lastPriceUpdate } = useUIStore();

  // Fetch dashboard data
  const { data: dashboardData, isLoading, error } = useQuery(
    'dashboard',
    () => userAPI.getDashboard(),
    {
      refetchInterval: 30000, // Refresh every 30 seconds
    }
  );

  // Fetch trending coins
  const { data: trendingData } = useQuery(
    'trending',
    () => cryptoAPI.getTrending(),
    {
      refetchInterval: 60000,
    }
  );

  // Update portfolio with live prices
  useEffect(() => {
    if (priceData && Object.keys(priceData).length > 0) {
      updateWithPrices(priceData);
    }
  }, [priceData, updateWithPrices]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 text-red-600 dark:text-red-400">
        Failed to load dashboard data. Please try again.
      </div>
    );
  }

  const dashboard = dashboardData?.data || {};
  const portfolioMetrics = dashboard.portfolio?.metrics || metrics || {};
  const stats = dashboard.stats || {};
  const trending = trendingData?.data?.coins || [];

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value || 0);
  };

  const formatPercentage = (value) => {
    const formatted = (value || 0).toFixed(2);
    const prefix = value >= 0 ? '+' : '';
    return `${prefix}${formatted}%`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            Last updated: {lastPriceUpdate ? new Date(lastPriceUpdate).toLocaleTimeString() : 'Never'}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Portfolio Value</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(portfolioMetrics.totalValue)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total P&L</p>
          <p className={`text-2xl font-bold ${portfolioMetrics.totalPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {formatCurrency(portfolioMetrics.totalPnL)}
          </p>
          <p className={`text-sm ${portfolioMetrics.totalPnLPercentage >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {formatPercentage(portfolioMetrics.totalPnLPercentage)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Assets</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {stats.totalHoldings || 0}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Active Alerts</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {stats.activeAlerts || 0}
          </p>
          {stats.triggeredAlerts > 0 && (
            <p className="text-sm text-orange-500">{stats.triggeredAlerts} triggered</p>
          )}
        </div>
      </div>

      {/* Holdings and Trending */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Holdings */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Top Holdings</h2>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {(dashboard.portfolio?.holdings || []).slice(0, 5).map((holding, index) => (
              <div key={index} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {holding.cryptoImage && (
                    <img src={holding.cryptoImage} alt={holding.cryptoName} className="w-8 h-8 rounded-full" />
                  )}
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{holding.cryptoName}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{holding.cryptoSymbol}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {formatCurrency(holding.currentValue)}
                  </p>
                  <p className={`text-sm ${holding.unrealizedPnLPercentage >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {formatPercentage(holding.unrealizedPnLPercentage)}
                  </p>
                </div>
              </div>
            ))}
            {(!dashboard.portfolio?.holdings || dashboard.portfolio.holdings.length === 0) && (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                No holdings yet. Add your first transaction!
              </div>
            )}
          </div>
        </div>

        {/* Trending Coins */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Trending Coins</h2>
          </div>
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {trending.slice(0, 5).map((coin, index) => (
              <div key={index} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-500 dark:text-gray-400 w-4">#{index + 1}</span>
                  {coin.thumb && (
                    <img src={coin.thumb} alt={coin.name} className="w-8 h-8 rounded-full" />
                  )}
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{coin.name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 uppercase">{coin.symbol}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Rank #{coin.market_cap_rank || '-'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Transactions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Asset</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Type</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quantity</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Price</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {(dashboard.recentTransactions || []).map((tx, index) => (
                <tr key={index}>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-medium text-gray-900 dark:text-white">{tx.cryptoSymbol}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      tx.type === 'buy'
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                        : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                    }`}>
                      {tx.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-gray-900 dark:text-white">
                    {tx.quantity?.toFixed(6)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-gray-900 dark:text-white">
                    {formatCurrency(tx.pricePerUnit)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right font-medium text-gray-900 dark:text-white">
                    {formatCurrency(tx.totalValue)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-gray-500 dark:text-gray-400">
                    {new Date(tx.transactionDate).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {(!dashboard.recentTransactions || dashboard.recentTransactions.length === 0) && (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No transactions yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
