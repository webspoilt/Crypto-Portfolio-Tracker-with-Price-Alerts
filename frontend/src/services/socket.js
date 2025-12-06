import { io } from 'socket.io-client';
import { useCryptoStore, useAlertStore, useUIStore } from '../store';
import toast from 'react-hot-toast';

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  connect() {
    if (this.socket?.connected) {
      return;
    }

    const token = localStorage.getItem('token');

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
    });

    this.setupEventListeners();
  }

  setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      this.isConnected = true;
      this.reconnectAttempts = 0;
      useUIStore.getState().setOnlineStatus(true);

      // Join user room if authenticated
      const authData = localStorage.getItem('crypto-portfolio-auth');
      if (authData) {
        try {
          const { state } = JSON.parse(authData);
          if (state?.user?.id) {
            this.socket.emit('join-user', state.user.id);
          }
        } catch (e) {
          console.error('Error parsing auth data:', e);
        }
      }
    });

    this.socket.on('disconnect', () => {
      this.isConnected = false;
      useUIStore.getState().setOnlineStatus(false);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.reconnectAttempts++;
    });

    // Price updates
    this.socket.on('price-update', (data) => {
      if (data?.prices) {
        useCryptoStore.getState().bulkUpdatePrices(data.prices);
        useUIStore.getState().setLastPriceUpdate(data.timestamp);
      }
    });

    // Alert triggered
    this.socket.on('alert-triggered', (data) => {
      const { alert } = data;

      // Update alert in store
      useAlertStore.getState().triggerAlert(alert.alertId);

      // Show notification
      toast.success(
        `Alert Triggered: ${alert.description}`,
        {
          duration: 8000,
          icon: '🔔',
        }
      );

      // Add to UI notifications
      useUIStore.getState().addNotification({
        type: 'alert',
        title: 'Price Alert Triggered',
        message: alert.description,
        data: alert,
      });

      // Play notification sound if available
      this.playNotificationSound();
    });
  }

  playNotificationSound() {
    try {
      const audio = new Audio('/notification.mp3');
      audio.volume = 0.5;
      audio.play().catch(() => {
        // Ignore autoplay errors
      });
    } catch (e) {
      // Audio not available
    }
  }

  joinUserRoom(userId) {
    if (this.socket?.connected && userId) {
      this.socket.emit('join-user', userId);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  emit(event, data) {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

export const socketService = new SocketService();
