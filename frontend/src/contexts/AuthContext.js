import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authAPI } from '../services/api';
import { useAuthStore } from '../store';
import { socketService } from '../services/socket';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const {
    user,
    token,
    isAuthenticated,
    setUser,
    setToken,
    login: storeLogin,
    logout: storeLogout,
    setLoading,
    isLoading
  } = useAuthStore();

  const [error, setError] = useState(null);

  // Check authentication status
  const checkAuth = useCallback(async () => {
    const storedToken = localStorage.getItem('token');

    if (!storedToken) {
      storeLogout();
      return false;
    }

    try {
      setLoading(true);
      const response = await authAPI.getMe();
      setUser(response.data.user);
      setToken(storedToken);
      return true;
    } catch (error) {
      localStorage.removeItem('token');
      storeLogout();
      return false;
    } finally {
      setLoading(false);
    }
  }, [setUser, setToken, storeLogout, setLoading]);

  // Register
  const register = useCallback(async (userData) => {
    try {
      setLoading(true);
      setError(null);

      const response = await authAPI.register(userData);
      const { token: newToken, user: newUser } = response.data;

      localStorage.setItem('token', newToken);
      storeLogin(newUser, newToken);
      socketService.connect();
      socketService.joinUserRoom(newUser.id);

      toast.success('Account created successfully!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed';
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, [storeLogin, setLoading]);

  // Login
  const login = useCallback(async (credentials) => {
    try {
      setLoading(true);
      setError(null);

      const response = await authAPI.login(credentials);
      const { token: newToken, user: newUser } = response.data;

      localStorage.setItem('token', newToken);
      storeLogin(newUser, newToken);
      socketService.connect();
      socketService.joinUserRoom(newUser.id);

      toast.success('Welcome back!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed';
      setError(message);
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, [storeLogin, setLoading]);

  // Logout
  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('token');
      storeLogout();
      socketService.disconnect();
      toast.success('Logged out successfully');
    }
  }, [storeLogout]);

  // Update profile
  const updateProfile = useCallback(async (data) => {
    try {
      setLoading(true);
      const response = await authAPI.updateProfile(data);
      setUser(response.data.user);
      toast.success('Profile updated successfully');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Update failed';
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, [setUser, setLoading]);

  // Change password
  const changePassword = useCallback(async (data) => {
    try {
      setLoading(true);
      await authAPI.changePassword(data);
      toast.success('Password changed successfully');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Password change failed';
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  const value = {
    user,
    token,
    isAuthenticated,
    isLoading,
    error,
    checkAuth,
    register,
    login,
    logout,
    updateProfile,
    changePassword,
    clearError: () => setError(null),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
