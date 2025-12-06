import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { useForm } from 'react-hook-form';
import { alertAPI, cryptoAPI } from '../../services/api';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import toast from 'react-hot-toast';

const Alerts = () => {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCrypto, setSelectedCrypto] = useState(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Fetch alerts
  const { data: alertsData, isLoading } = useQuery('alerts', () => alertAPI.getAlerts());

  // Fetch alert stats
  const { data: statsData } = useQuery('alertStats', () => alertAPI.getAlertStats());

  // Create alert mutation
  const createAlertMutation = useMutation(
    (data) => alertAPI.createAlert(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('alerts');
        queryClient.invalidateQueries('alertStats');
        toast.success('Alert created successfully!');
        setShowAddModal(false);
        reset();
        setSelectedCrypto(null);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to create alert');
      }
    }
  );

  // Toggle alert mutation
  const toggleAlertMutation = useMutation(
    (id) => alertAPI.toggleAlert(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('alerts');
      }
    }
  );

  // Delete alert mutation
  const deleteAlertMutation = useMutation(
    (id) => alertAPI.deleteAlert(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('alerts');
        queryClient.invalidateQueries('alertStats');
        toast.success('Alert deleted');
      }
    }
  );

  // Reset alert mutation
  const resetAlertMutation = useMutation(
    (id) => alertAPI.resetAlert(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('alerts');
        toast.success('Alert reset');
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

  const onSubmitAlert = (data) => {
    if (!selectedCrypto) {
      toast.error('Please select a cryptocurrency');
      return;
    }
    createAlertMutation.mutate({
      cryptoId: selectedCrypto.id,
      alertType: data.alertType,
      targetValue: parseFloat(data.targetValue),
      cooldownMinutes: parseInt(data.cooldownMinutes) || 5,
      notificationMethods: {
        push: true,
        email: data.emailNotification || false
      }
    });
  };

  const alertTypeLabels = {
    price_above: 'Price Above',
    price_below: 'Price Below',
    percentage_up: '24h Up %',
    percentage_down: '24h Down %',
    volume_above: 'Volume Above',
    volume_below: 'Volume Below',
    marketcap_above: 'Market Cap Above',
    marketcap_below: 'Market Cap Below'
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const alerts = alertsData?.data?.alerts || [];
  const stats = statsData?.data || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Price Alerts</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          + Create Alert
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Alerts</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalAlerts || 0}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Active Alerts</p>
          <p className="text-2xl font-bold text-green-500">{stats.activeAlerts || 0}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Triggered</p>
          <p className="text-2xl font-bold text-orange-500">{stats.triggeredAlerts || 0}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400">Total Triggers</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalTriggers || 0}</p>
        </div>
      </div>

      {/* Alerts List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Your Alerts</h2>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {alerts.map((alert) => (
            <div key={alert._id} className="p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50">
              <div className="flex items-center gap-4">
                {alert.cryptoImage && (
                  <img src={alert.cryptoImage} alt={alert.cryptoName} className="w-10 h-10 rounded-full" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 dark:text-white">{alert.cryptoName}</p>
                    <span className="text-sm text-gray-500 dark:text-gray-400">{alert.cryptoSymbol}</span>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{alert.description}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 text-xs rounded-full ${
                      alert.isActive
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}>
                      {alert.isActive ? 'Active' : 'Inactive'}
                    </span>
                    {alert.isTriggered && (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400">
                        Triggered
                      </span>
                    )}
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      Triggered {alert.triggerCount || 0} times
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {alert.isTriggered && (
                  <button
                    onClick={() => resetAlertMutation.mutate(alert._id)}
                    className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg"
                    title="Reset Alert"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={() => toggleAlertMutation.mutate(alert._id)}
                  className={`p-2 rounded-lg ${
                    alert.isActive
                      ? 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'
                      : 'text-green-500 hover:bg-green-50 dark:hover:bg-green-900/30'
                  }`}
                  title={alert.isActive ? 'Deactivate' : 'Activate'}
                >
                  {alert.isActive ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </button>
                <button
                  onClick={() => deleteAlertMutation.mutate(alert._id)}
                  className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg"
                  title="Delete"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
          {alerts.length === 0 && (
            <div className="p-8 text-center text-gray-500 dark:text-gray-400">
              No alerts yet. Create your first price alert!
            </div>
          )}
        </div>
      </div>

      {/* Add Alert Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Create Alert</h3>
              <button
                onClick={() => { setShowAddModal(false); reset(); setSelectedCrypto(null); }}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmitAlert)} className="p-4 space-y-4">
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
                    </div>
                    <button type="button" onClick={() => setSelectedCrypto(null)} className="text-gray-500">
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
                            <span>{coin.name}</span>
                            <span className="text-gray-500 uppercase">({coin.symbol})</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Alert Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Alert Type</label>
                <select
                  {...register('alertType', { required: 'Alert type is required' })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {Object.entries(alertTypeLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              {/* Target Value */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Target Value</label>
                <input
                  type="number"
                  step="any"
                  {...register('targetValue', { required: 'Target value is required', min: { value: 0, message: 'Must be positive' } })}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Enter target value"
                />
                {errors.targetValue && <p className="mt-1 text-sm text-red-500">{errors.targetValue.message}</p>}
              </div>

              {/* Cooldown */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Cooldown (minutes)</label>
                <input
                  type="number"
                  {...register('cooldownMinutes')}
                  defaultValue={5}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
              </div>

              {/* Email Notification */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="emailNotification"
                  {...register('emailNotification')}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <label htmlFor="emailNotification" className="text-sm text-gray-700 dark:text-gray-300">
                  Send email notification
                </label>
              </div>

              <button
                type="submit"
                disabled={createAlertMutation.isLoading}
                className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center"
              >
                {createAlertMutation.isLoading ? <LoadingSpinner size="sm" /> : 'Create Alert'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Alerts;
