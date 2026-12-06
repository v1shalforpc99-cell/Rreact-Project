import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axiosClient';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  // Check current session on initial load
  const checkAuth = async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        setUser(res.data.user);
        setProfile(res.data.profile);
      }
    } catch (err) {
      setUser(null);
      setProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (email, password, captchaId, captchaText, role) => {
    try {
      const res = await api.post('/auth/login', {
        email,
        password,
        captchaId,
        captchaText,
        role
      });

      if (res.data.success) {
        setUser(res.data.user);
        // Fetch detailed role profile
        await checkAuth();
        toast.success(`Welcome back, ${res.data.user.name}!`);
        return { success: true, user: res.data.user };
      }
    } catch (error) {
      const msg = error.response?.data?.message || 'Login failed. Please check your credentials.';
      toast.error(msg);
      return {
        success: false,
        code: error.response?.data?.code,
        message: msg
      };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      // Ignore logout api error
    } finally {
      setUser(null);
      setProfile(null);
      setIsLocked(false);
      toast.success('Logged out successfully');
      window.location.href = '/login';
    }
  };

  const lockSession = () => {
    setIsLocked(true);
    toast('Session locked for security', { icon: '🔒' });
  };

  const unlockSession = async (password) => {
    try {
      const res = await api.post('/auth/unlock', { password });
      if (res.data.success) {
        setIsLocked(false);
        toast.success('Session unlocked');
        return true;
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Incorrect password');
      return false;
    }
  };

  const updatePinnedFilters = async (pinnedFilters) => {
    try {
      const res = await api.post('/auth/pinned', { pinnedFilters });
      if (res.data.success) {
        setUser((prev) => ({ ...prev, pinnedFilters: res.data.pinnedFilters }));
        toast.success('Pinned filters updated');
        return true;
      }
    } catch (err) {
      toast.error('Failed to update pinned filters');
      return false;
    }
  };

  const updateProfile = async (formData) => {
    try {
      const res = await api.put('/auth/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data.success) {
        setUser(res.data.user);
        toast.success(res.data.message || 'Profile updated');
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update profile';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role: user?.role || null,
        isAuthenticated: !!user,
        isLoading,
        isLocked,
        login,
        logout,
        lockSession,
        unlockSession,
        updatePinnedFilters,
        updateProfile,
        refreshUser: checkAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
