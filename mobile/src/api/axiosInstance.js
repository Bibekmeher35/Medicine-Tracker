import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// In Expo React Native, environment variables can be configured or defaulted.
// We fallback to standard local IP (10.0.2.2 for Android emulator, localhost for iOS/web)
const API_URL = 'http://localhost:5050';

const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token from AsyncStorage
axiosInstance.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('[Axios Request Interceptor] AsyncStorage Error:', error.message);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Format error payloads cleanly
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    let errorMessage = 'Something went wrong. Please check your network connection.';
    
    if (error.response) {
      // Server responded with an error code (4xx, 5xx)
      errorMessage = error.response.data?.message || errorMessage;
      
      // Auto logout on 401 Unauthorized token failures
      if (error.response.status === 401) {
        AsyncStorage.removeItem('token');
        AsyncStorage.removeItem('user');
        // Custom events can be registered to notify contexts if needed
      }
    } else if (error.request) {
      // Request was made but no response was received
      errorMessage = 'Unable to connect to the Medicine Tracker server. Is it running?';
    }

    return Promise.reject(new Error(errorMessage));
  }
);

export default axiosInstance;
