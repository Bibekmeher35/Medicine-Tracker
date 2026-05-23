import React, { createContext, useState, useEffect, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axiosInstance from '../api/axiosInstance';
import { API_ROUTES } from '../utils/constants';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load persistent user data on boot
  useEffect(() => {
    const loadStorageData = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('token');
        const storedUser = await AsyncStorage.getItem('user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
          
          // Verify session is active by refreshing profile
          try {
            const res = await axiosInstance.get(API_ROUTES.AUTH.PROFILE);
            if (res.data.success) {
              const freshUser = res.data.data;
              setUser(freshUser);
              await AsyncStorage.setItem('user', JSON.stringify(freshUser));
            }
          } catch (err) {
            console.log('[Auth Boot] Token expired or server unreachable, logging out');
            await logout();
          }
        }
      } catch (e) {
        console.error('[Auth Context] Boot loading failed:', e.message);
      } finally {
        setIsLoading(false);
      }
    };

    loadStorageData();
  }, []);

  // Login handler
  const login = async (email, password) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await axiosInstance.post(API_ROUTES.AUTH.LOGIN, { email, password });
      
      if (res.data.success) {
        const { token: userToken, ...profile } = res.data.data;
        
        await AsyncStorage.setItem('token', userToken);
        await AsyncStorage.setItem('user', JSON.stringify(profile));
        
        setToken(userToken);
        setUser(profile);
        return { success: true, role: profile.role };
      } else {
        throw new Error(res.data.message || 'Login failed');
      }
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  };

  // Registration handler
  const register = async (name, email, phone, password, role, address) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await axiosInstance.post(API_ROUTES.AUTH.REGISTER, {
        name,
        email,
        phone,
        password,
        role,
        address,
      });

      if (res.data.success) {
        const { token: userToken, ...profile } = res.data.data;

        await AsyncStorage.setItem('token', userToken);
        await AsyncStorage.setItem('user', JSON.stringify(profile));

        setToken(userToken);
        setUser(profile);
        return { success: true, role: profile.role };
      } else {
        throw new Error(res.data.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  };

  // Sign out handler
  const logout = async () => {
    setIsLoading(true);
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
    } catch (e) {
      console.error('[Auth Context] Logout error:', e.message);
    }
    setToken(null);
    setUser(null);
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        error,
        login,
        register,
        logout,
        setError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
