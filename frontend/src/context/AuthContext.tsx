import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

// Create global Axios instance configured to point to our FastAPI port 8000 backend
export const api = axios.create({
  baseURL: 'http://localhost:8000/api',
});

// Configure interceptor to automatically attach authorization header
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('flowmind_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

interface User {
  id: number;
  name: str;
  email: string;
  subscription_tier: string;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: str) => Promise<void>;
  register: (name: string, email: string, password: str) => Promise<void>;
  logout: () => void;
  updateUserTier: (tier: string) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('flowmind_token'));
  const [loading, setLoading] = useState(true);

  const fetchMe = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
    } catch (err) {
      // Clear token if validation fails
      localStorage.removeItem('flowmind_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchMe();
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (email: string, password: str) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const accessToken = res.data.access_token;
      localStorage.setItem('flowmind_token', accessToken);
      setToken(accessToken);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const register = async (name: string, email: string, password: str) => {
    setLoading(true);
    try {
      await api.post('/auth/register', { name, email, password });
      // Log in immediately after successful register
      await login(email, password);
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('flowmind_token');
    setToken(null);
    setUser(null);
  };

  const updateUserTier = (tier: string) => {
    if (user) {
      setUser({ ...user, subscription_tier: tier });
    }
  };

  const refreshUser = async () => {
    if (token) {
      try {
        const res = await api.get('/auth/me');
        setUser(res.data);
      } catch (err) {
        logout();
      }
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token, 
      loading, 
      login, 
      register, 
      logout, 
      updateUserTier,
      refreshUser
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
