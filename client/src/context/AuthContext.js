'use client';

import { scheduleLoad } from '@/services/scheduleLoad';

import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { setAccessToken, getAccessToken } from '../services/api.js';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [notifCount, setNotifCount] = useState(0);

  const _normalizeSubscription = (sub) => {
    if (!sub) return null;
    return {
      ...sub,
      credits: sub.credits ?? sub.creditsRemaining ?? 0,
      creditsRemaining: sub.creditsRemaining ?? sub.credits ?? 0,
      currentPeriodEnd: sub.currentPeriodEnd || sub.endDate || null,
    };
  };

  const _refreshNotifCount = async () => {
    try {
      const res = await api.get('/analytics/notifications');
      const list = res.data?.data?.notifications || [];
      setNotifCount(list.filter((n) => !n.isRead && !n.read).length);
    } catch {
      // ignore if notifications fail to fetch silently
    }
  };

  const _applyUserData = (data) => {
    setUser(data.user);
    setSubscription(_normalizeSubscription(data.subscription));
    setProfile(data.profile || null);
    setSkills(data.skills || []);
    setIsAuthenticated(true);
    _refreshNotifCount();
  };

  const _clearState = () => {
    setUser(null);
    setSubscription(null);
    setProfile(null);
    setSkills([]);
    setIsAuthenticated(false);
    setNotifCount(0);
    setAccessToken('');
  };

  const loadMe = async () => {
    try {
      const token = getAccessToken();
      if (token) {
        try {
          const meRes = await api.get('/auth/me');
          if (meRes.data?.data) {
            _applyUserData(meRes.data.data);
            return;
          }
        } catch (meError) {
          console.warn('[AuthContext] /auth/me failed with current token. Attempting silent refresh...', meError.message);
        }
      }

      // Silent refresh — only if we likely have a refresh cookie
      const refreshRes = await api.post('/auth/refresh');
      if (refreshRes.data?.accessToken) {
        setAccessToken(refreshRes.data.accessToken);
        const meRes = await api.get('/auth/me');
        if (meRes.data?.data) _applyUserData(meRes.data.data);
      } else {
        _clearState();
      }
    } catch {
      _clearState();
    } finally {
      setLoading(false);
    }
  };

  const loadInitialProfile = React.useEffectEvent(() => loadMe());
  useEffect(() => {
    const cancelLoad = scheduleLoad(() => loadInitialProfile());
    const handleLogout = () => _clearState();
    window.addEventListener('auth-logout', handleLogout);
    return () => { cancelLoad(); window.removeEventListener('auth-logout', handleLogout); };
  }, []);

  // ─── Login ──────────────────────────────────────────────────────────────────

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      setAccessToken(res.data.accessToken);
      const meRes = await api.get('/auth/me');
      if (meRes.data?.data) _applyUserData(meRes.data.data);
      return { success: true };
    } catch (err) {
      const errData = err.response?.data;
      return {
        success: false,
        message: errData?.message || 'Login failed.',
        requiresOTP: errData?.data?.requiresOTP || false,
        email: errData?.data?.email || email,
      };
    } finally {
      setLoading(false);
    }
  };

  // ─── Register (step 1 — sends OTP) ──────────────────────────────────────────

  const register = async (name, email, password) => {
    try {
      const res = await api.post('/auth/register', { name, email, password });
      return {
        success: true,
        requiresOTP: res.data?.data?.requiresOTP,
        email: res.data?.data?.email || email,
        message: res.data?.message,
      };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Registration failed.',
      };
    }
  };

  // ─── Verify OTP ──────────────────────────────────────────────────────────────

  const verifyOTP = async (email, otp) => {
    try {
      const res = await api.post('/auth/verify-otp', { email, otp });
      if (res.data?.accessToken) {
        setAccessToken(res.data.accessToken);
        const meRes = await api.get('/auth/me');
        if (meRes.data?.data) _applyUserData(meRes.data.data);
      }
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'OTP verification failed.' };
    }
  };

  // ─── Resend OTP ───────────────────────────────────────────────────────────────

  const resendOTP = async (email, type = 'verification') => {
    try {
      const res = await api.post('/auth/resend-otp', { email, type });
      return { success: true, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to resend OTP.' };
    }
  };

  // ─── Forgot Password ──────────────────────────────────────────────────────────

  const forgotPassword = async (email) => {
    try {
      const res = await api.post('/auth/forgot-password', { email });
      return { success: true, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed.' };
    }
  };

  // ─── Reset Password ───────────────────────────────────────────────────────────

  const resetPassword = async (email, otp, newPassword) => {
    try {
      const res = await api.post('/auth/reset-password', { email, otp, newPassword });
      return { success: true, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Reset failed.' };
    }
  };

  // ─── Change Password ──────────────────────────────────────────────────────────

  const changePassword = async (currentPassword, newPassword) => {
    try {
      const res = await api.post('/auth/change-password', { currentPassword, newPassword });
      return { success: true, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed.' };
    }
  };

  // ─── Update Profile ───────────────────────────────────────────────────────────

  const updateProfile = async (profileData) => {
    try {
      const res = await api.patch('/auth/profile', profileData);
      if (res.data?.data) {
        setUser(res.data.data.user);
        setProfile(res.data.data.profile);
        setSkills(res.data.data.skills || []);
      }
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed.' };
    }
  };

  // ─── Logout ───────────────────────────────────────────────────────────────────

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    _clearState();
  };

  return (
    <AuthContext.Provider
      value={{
        user, subscription, profile, skills, loading,
        isAuthenticated, notifCount, setNotifCount,
        login, register, verifyOTP, resendOTP,
        forgotPassword, resetPassword, changePassword,
        updateProfile, logout, reloadProfile: loadMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
