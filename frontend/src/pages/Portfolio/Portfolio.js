import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useForm } from 'react-hook-form';
import { portfolioAPI, cryptoAPI } from '../../services/api';
import { usePortfolioStore } from '../../store';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import toast from 'react-hot-toast';

const Portfolio = () => {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCrypto, setSelectedCrypto] = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Fetch portfolio
  const { data: portfolioData, isLoading } = useQuery(
    'portfolio',
    () => portfolioAPI.getPortfolio(),
    { refetchInterval: 30000 }
  );

  // Fetch transactions
  const { data: transactionsData } = useQuery(
    'transactions',
    () => portfolioAPI.getTransactions({ limit: 20 })
  );

  // Add transaction mutation
  const addTransactionMutation = useMutation(
    (data) => portfolioAPI.addTransaction(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('portfolio');
        queryClient.invalidateQueries('transactions');
        toast.success('Transaction added successfully!');
        setShowAddModal(false);
        reset();
        setSelectedCrypto(null);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to add transaction');
      }
    }
  );

  // Delete transaction mutation
  const deleteTransactionMutation = useMutation(
    (id) => portfolioAPI.deleteTransaction(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('portfolio');
        queryClient.invalidateQueries('transactions');
        toast.success('Transaction deleted');
      }
    }
  );

  // Search cryptocurrencies
  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const response = await cryptoAPI.searchCoins(query);
      setSearchResults(response.data.results || []);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const onSubmitTransaction = (data) => {
    if (!selectedCrypto) {
      toast.error('Please select a cryptocurrency');
      return;
    }
    addTransactionMutation.mutate({
      cryptoId: selectedCrypto.id,
      type: data.type,
      quantity: parseFloat(data.quantity),
      pricePerUnit: parseFloat(data.pricePerUnit),
      fees: parseFloat(data.fees) || 0,
      notes: data.notes,
      transactionDate: data.transactionDate || new Date().toISOString()
    });
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value || 0);
  };

  const formatPercentage = (value) => {
    const formatted = (value || 0).toFixed(2);
    const prefix = value >= 0 ? '+' : '';
    return `${prefix}${formatted}%`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const portfolio = portfolioData?.data?.portfolio;
  const holdings = portfolio?.holdings || [];
  const metrics = portfolio?.portfolioMetrics || {};
  const transactions = transactionsData?.data?.transactions || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Portfolio</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          + Add Transaction
        </button>
      </div>

      {/* Portfolio Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Value</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(metrics.totalValue)}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Invested</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(metrics.totalInvested)}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total P&L</p>
          <p className={`text-2xl font-bold ${metrics.totalPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {formatCurrency(metrics.totalPnL)}
          </p>
          <p className={`text-sm ${metrics.totalPnLPercentage >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {formatPercentage(metrics.totalPnLPercentage)}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Assets</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{metrics.assetCount || 0}</p>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Holdings</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Asset</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quantity</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Avg Buy Price</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Current Value</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">P&L</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Allocation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {holdings.map((holding, index) => (
                <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      {holding.cryptoImage && (
                        <img src={holding.cryptoImage} alt={holding.cryptoName} className="w-8 h-8 rounded-full" />
                      )}
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{holding.cryptoName}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{holding.cryptoSymbol}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-right text-gray-900 dark:text-white">
                    {holding.totalQuantity?.toFixed(6)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-right text-gray-900 dark:text-white">
                    {formatCurrency(holding.averageBuyPrice)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-right font-medium text-gray-900 dark:text-white">
                    {formatCurrency(holding.currentValue)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-right">
                    <span className={holding.unrealizedPnL >= 0 ? 'text-green-500' : 'text-red-500'}>
                      {formatCurrency(holding.unrealizedPnL)}
                    </span>
                    <span className={`block text-sm ${holding.unrealizedPnLPercentage >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {formatPercentage(holding.unrealizedPnLPercentage)}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-right text-gray-900 dark:text-white">
                    {(holding.allocationPercentage || 0).toFixed(1)}%
                  </td>
                </tr>
              ))}
              {holdings.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No holdings yet. Add your first transaction to get started!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {transactions.map((tx) => (
                <tr key={tx._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900 dark:text-white">
                    {tx.cryptoSymbol}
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
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <button
                      onClick={() => deleteTransactionMutation.mutate(tx._id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No transactions yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Add Transaction</h3>
              <button
                onClick={() => { setShowAddModal(false); reset(); setSelectedCrypto(null); }}
                className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmitTransaction)} className="p-4 space-y-4">
              {/* Crypto Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Cryptocurrency
                </label>
                {selectedCrypto ? (
                  <div className="flex items-center justify-between p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                    <div className="flex items-center gap-2">
                      {selectedCrypto.image && (
                        <img src={selectedCrypto.image} alt={selectedCrypto.name} className="w-6 h-6 rounded-full" />
                      )}
                      <span className="font-medium text-gray-900 dark:text-white">{selectedCrypto.name}</span>
                      <span className="text-gray-500 dark:text-gray-400 uppercase">({selectedCrypto.symbol})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCrypto(null)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      placeholder="Search cryptocurrency..."
                    />
                    {searchResults.length > 0 && (
                      <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        {searchResults.map((coin) => (
                          <button
                            key={coin.id}
                            type="button"
                            onClick={() => { setSelectedCrypto(coin); setSearchResults([]); setSearchQuery(''); }}
                            className="w-full px-4 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                          >
                            {coin.thumb && <img src={coin.thumb} alt={coin.name} className="w-6 h-6 rounded-full" />}
                            <span className="text-gray-900 dark:text-white">{coin.name}</span>
                            <span className="text-gray-500 dark:text-gray-400 uppercase">({coin.symbol})</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Transaction Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type</label>
                <select
                  {...register('type', { required: 'Type is required' })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="buy">Buy</option>
                  <option value="sell">Sell</option>
                </select>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Quantity</label>
                <input
                  type="number"
                  step="any"
                  {...register('quantity', { required: 'Quantity is required', min: { value: 0, message: 'Must be positive' } })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="0.00"
                />
                {errors.quantity && <p className="mt-1 text-sm text-red-500">{errors.quantity.message}</p>}
              </div>

              {/* Price Per Unit */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Price Per Unit (USD)</label>
                <input
                  type="number"
                  step="any"
                  {...register('pricePerUnit', { required: 'Price is required', min: { value: 0, message: 'Must be positive' } })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="0.00"
                />
                {errors.pricePerUnit && <p className="mt-1 text-sm text-red-500">{errors.pricePerUnit.message}</p>}
              </div>

              {/* Fees (Optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Fees (Optional)</label>
                <input
                  type="number"
                  step="any"
                  {...register('fees')}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="0.00"
                />
              </div>

              {/* Notes (Optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes (Optional)</label>
                <textarea
                  {...register('notes', { maxLength: { value: 500, message: 'Max 500 characters' } })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  rows="2"
                  placeholder="Add a note..."
                />
              </div>

              <button
                type="submit"
                disabled={addTransactionMutation.isLoading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center"
              >
                {addTransactionMutation.isLoading ? <LoadingSpinner size="sm" /> : 'Add Transaction'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Portfolio;
