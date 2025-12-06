import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      // Actions
      setUser: (user) => set({ user, isAuthenticated: !!user }),
      setToken: (token) => set({ token }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      
      logout: () => set({ 
        user: null, 
        token: null, 
        isAuthenticated: false,
        error: null 
      }),

      clearError: () => set({ error: null }),

      // Authenticate user
      login: (user, token) => {
        set({ 
          user, 
          token, 
          isAuthenticated: true, 
          error: null 
        });
      },
    }),
    {
      name: 'crypto-portfolio-auth',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token,
        isAuthenticated: state.isAuthenticated 
      }),
    }
  )
);

const usePortfolioStore = create(
  persist(
    (set, get) => ({
      // State
      portfolio: null,
      holdings: [],
      metrics: {},
      transactions: [],
      isLoading: false,
      error: null,

      // Actions
      setPortfolio: (portfolio) => set({ portfolio }),
      setHoldings: (holdings) => set({ holdings }),
      setMetrics: (metrics) => set({ metrics }),
      setTransactions: (transactions) => set({ transactions }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      
      clearError: () => set({ error: null }),

      // Update with price data
      updateWithPrices: (prices) => {
        const { holdings } = get();
        const updatedHoldings = holdings.map(holding => {
          const price = prices[holding.cryptoId];
          if (price) {
            const currentValue = holding.totalQuantity * price.usd;
            const unrealizedPnL = currentValue - holding.totalInvested;
            const unrealizedPnLPercentage = holding.totalInvested > 0 
              ? (unrealizedPnL / holding.totalInvested) * 100 
              : 0;

            return {
              ...holding,
              currentValue,
              unrealizedPnL,
              unrealizedPnLPercentage,
              priceChange24h: price.usd_24h_change || 0,
              lastUpdated: new Date().toISOString()
            };
          }
          return holding;
        });

        // Calculate total portfolio value and metrics
        const totalValue = updatedHoldings.reduce((sum, h) => sum + (h.currentValue || 0), 0);
        const totalInvested = updatedHoldings.reduce((sum, h) => sum + h.totalInvested, 0);
        const totalPnL = totalValue - totalInvested;
        const totalPnLPercentage = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;

        // Update allocation percentages
        const updatedHoldingsWithAllocation = updatedHoldings.map(holding => ({
          ...holding,
          allocationPercentage: totalValue > 0 ? (holding.currentValue / totalValue) * 100 : 0
        }));

        const metrics = {
          totalValue,
          totalInvested,
          totalPnL,
          totalPnLPercentage,
          assetCount: updatedHoldingsWithAllocation.length
        };

        set({ 
          holdings: updatedHoldingsWithAllocation,
          metrics 
        });
      },

      // Add transaction
      addTransaction: (transaction) => {
        const { transactions } = get();
        set({ transactions: [transaction, ...transactions] });
      },

      // Update transaction
      updateTransaction: (transactionId, updates) => {
        const { transactions } = get();
        const updatedTransactions = transactions.map(tx => 
          tx.id === transactionId ? { ...tx, ...updates } : tx
        );
        set({ transactions: updatedTransactions });
      },

      // Remove transaction
      removeTransaction: (transactionId) => {
        const { transactions } = get();
        const updatedTransactions = transactions.filter(tx => tx.id !== transactionId);
        set({ transactions: updatedTransactions });
      },
    }),
    {
      name: 'crypto-portfolio-data',
    }
  )
);

const useAlertStore = create(
  persist(
    (set, get) => ({
      // State
      alerts: [],
      isLoading: false,
      error: null,

      // Actions
      setAlerts: (alerts) => set({ alerts }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      
      clearError: () => set({ error: null }),

      // Add alert
      addAlert: (alert) => {
        const { alerts } = get();
        set({ alerts: [alert, ...alerts] });
      },

      // Update alert
      updateAlert: (alertId, updates) => {
        const { alerts } = get();
        const updatedAlerts = alerts.map(alert => 
          alert.id === alertId ? { ...alert, ...updates } : alert
        );
        set({ alerts: updatedAlerts });
      },

      // Remove alert
      removeAlert: (alertId) => {
        const { alerts } = get();
        const updatedAlerts = alerts.filter(alert => alert.id !== alertId);
        set({ alerts: updatedAlerts });
      },

      // Toggle alert
      toggleAlert: (alertId) => {
        const { alerts } = get();
        const updatedAlerts = alerts.map(alert => 
          alert.id === alertId ? { ...alert, isActive: !alert.isActive } : alert
        );
        set({ alerts: updatedAlerts });
      },

      // Reset triggered alerts
      resetTriggeredAlerts: () => {
        const { alerts } = get();
        const updatedAlerts = alerts.map(alert => ({
          ...alert,
          isTriggered: false,
          lastTriggered: null
        }));
        set({ alerts: updatedAlerts });
      },

      // Trigger alert
      triggerAlert: (alertId) => {
        const { alerts } = get();
        const updatedAlerts = alerts.map(alert => 
          alert.id === alertId 
            ? { 
                ...alert, 
                isTriggered: true, 
                lastTriggered: new Date().toISOString(),
                triggerCount: (alert.triggerCount || 0) + 1
              } 
            : alert
        );
        set({ alerts: updatedAlerts });
      },
    }),
    {
      name: 'crypto-portfolio-alerts',
    }
  )
);

const useUIStore = create(
  persist(
    (set, get) => ({
      // State
      theme: 'dark',
      sidebarOpen: true,
      isOnline: true,
      lastPriceUpdate: null,
      notifications: [],
      preferences: {
        currency: 'USD',
        priceFormat: 'USD',
        showPercentage: true,
        autoRefresh: true,
        refreshInterval: 5000
      },

      // Actions
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => {
        const { theme } = get();
        set({ theme: theme === 'dark' ? 'light' : 'dark' });
      },

      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => {
        const { sidebarOpen } = get();
        set({ sidebarOpen: !sidebarOpen });
      },

      setOnlineStatus: (online) => set({ isOnline: online }),
      setLastPriceUpdate: (timestamp) => set({ lastPriceUpdate: timestamp }),

      // Notifications
      addNotification: (notification) => {
        const { notifications } = get();
        const newNotification = {
          id: Date.now(),
          timestamp: new Date().toISOString(),
          ...notification
        };
        set({ notifications: [newNotification, ...notifications] });
        
        // Auto-remove after duration (default 5 seconds)
        setTimeout(() => {
          const currentNotifications = get().notifications;
          const filtered = currentNotifications.filter(n => n.id !== newNotification.id);
          set({ notifications: filtered });
        }, notification.duration || 5000);
      },

      removeNotification: (id) => {
        const { notifications } = get();
        const filtered = notifications.filter(n => n.id !== id);
        set({ notifications: filtered });
      },

      clearNotifications: () => set({ notifications: [] }),

      // Preferences
      updatePreferences: (updates) => {
        const { preferences } = get();
        set({ preferences: { ...preferences, ...updates } });
      },
    }),
    {
      name: 'crypto-portfolio-ui',
    }
  )
);

const useCryptoStore = create(
  (set, get) => ({
    // State
    cryptoList: [],
    selectedCrypto: 'bitcoin',
    priceData: {},
    isLoading: false,
    error: null,

    // Actions
    setCryptoList: (list) => set({ cryptoList: list }),
    setSelectedCrypto: (crypto) => set({ selectedCrypto: crypto }),
    setPriceData: (data) => set({ priceData: data }),
    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    
    clearError: () => set({ error: null }),

    // Update specific crypto data
    updateCryptoData: (cryptoId, data) => {
      const { priceData } = get();
      set({ 
        priceData: {
          ...priceData,
          [cryptoId]: {
            ...priceData[cryptoId],
            ...data
          }
        }
      });
    },

    // Bulk update price data
    bulkUpdatePrices: (priceData) => {
      set({ priceData });
    },
  })
);

export { useAuthStore, usePortfolioStore, useAlertStore, useUIStore, useCryptoStore };