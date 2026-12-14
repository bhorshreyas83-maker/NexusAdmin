import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  authAPI,
  clearAuthStorage,
  getStoredToken,
  getStoredUser,
  persistAuthStorage,
  updateStoredUser,
} from '../services/api';
import { useTheme } from './ThemeContext';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const { setTheme } = useTheme();
  const toast = useToast();

  const applyUserTheme = useCallback(
    (userObj) => {
      const preferred = userObj?.settings?.theme;
      if (preferred === 'light' || preferred === 'dark' || preferred === 'system') {
        setTheme(preferred);
      }
    },
    [setTheme]
  );

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const res = await authAPI.getMe();
      const freshUser = res.data.data.user;
      setUser(freshUser);
      updateStoredUser(freshUser);
      return freshUser;
    } catch {
      clearAuthStorage();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      toast.warning('Your session has expired. Please sign in again.', 'Session Expired');
    };
    window.addEventListener('nexus:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('nexus:unauthorized', handleUnauthorized);
  }, [toast]);

  const login = async ({ email, password, rememberMe }) => {
    const res = await authAPI.login({ email, password, rememberMe });
    const { user: loggedInUser, token } = res.data.data;
    persistAuthStorage({ token, user: loggedInUser, rememberMe });
    setUser(loggedInUser);
    applyUserTheme(loggedInUser);
    return loggedInUser;
  };

  const adminLogin = async ({ email, password, rememberMe }) => {
    const res = await authAPI.adminLogin({ email, password, rememberMe });
    const { user: loggedInUser, token } = res.data.data;
    persistAuthStorage({ token, user: loggedInUser, rememberMe });
    setUser(loggedInUser);
    applyUserTheme(loggedInUser);
    return loggedInUser;
  };

  const register = async ({ name, email, password, department }) => {
    const res = await authAPI.register({ name, email, password, department });
    const { user: createdUser, token } = res.data.data;
    persistAuthStorage({ token, user: createdUser, rememberMe: true });
    setUser(createdUser);
    return createdUser;
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await authAPI.logout();
      }
    } catch {
      // Proceed with local cleanup even if server session was already cleared
    } finally {
      clearAuthStorage();
      setUser(null);
    }
  };

  const syncUser = (updatedUser) => {
    setUser(updatedUser);
    updateStoredUser(updatedUser);
  };

  const isAuthenticated = Boolean(user && getStoredToken());
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        isAdmin,
        login,
        adminLogin,
        register,
        logout,
        refreshUser,
        syncUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
