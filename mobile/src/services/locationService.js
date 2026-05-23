import * as Location from 'expo-location';
import axiosInstance from '../api/axiosInstance';
import { API_ROUTES } from '../utils/constants';

let trackingIntervalId = null;

/**
 * Requests device GPS permissions.
 * @returns {Promise<Boolean>} - True if granted, false otherwise.
 */
export const requestLocationPermissions = async () => {
  try {
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
      console.warn('[Location Permission] Foreground access denied');
      return false;
    }
    return true;
  } catch (error) {
    console.error('[Location Permission] Request failed:', error.message);
    return false;
  }
};

/**
 * Starts periodic location updates during active deliveries.
 * @param {String} orderId - The active delivery Order ID.
 * @param {String} employeeId - The logged-in delivery partner ID.
 * @param {Object} socketContext - The SocketContext hooks (`emitLocationUpdate`).
 * @param {Function} onLocationSuccess - Callback triggered when coordinates change.
 * @param {Function} onLocationError - Callback triggered on tracking failure.
 * @param {Number} intervalMs - Frequency in milliseconds (default: 8000ms).
 */
export const startActiveDeliveryTracking = async (
  orderId,
  employeeId,
  socketContext,
  onLocationSuccess,
  onLocationError,
  intervalMs = 8000
) => {
  // Guard: Avoid double tracking intervals
  if (trackingIntervalId) {
    stopActiveDeliveryTracking();
  }

  const hasPermission = await requestLocationPermissions();
  if (!hasPermission) {
    if (onLocationError) {
      onLocationError(new Error('Location permission is required for active deliveries'));
    }
    return;
  }

  const fetchAndStreamCoordinates = async () => {
    try {
      // Fetch precise high-accuracy GPS coordinates
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude, speed, heading } = location.coords;
      const timestamp = new Date(location.timestamp);

      const telemetry = {
        employeeId,
        orderId,
        latitude,
        longitude,
        speed: speed || 0,
        heading: heading || 0,
        timestamp,
      };

      // 1. Emit live to Admin dashboard using Socket.IO
      if (socketContext && socketContext.emitLocationUpdate) {
        socketContext.emitLocationUpdate(telemetry);
      }

      // 2. Persist coordinates in MongoDB via Axios
      try {
        await axiosInstance.post(API_ROUTES.LOCATION.UPDATE, {
          orderId,
          latitude,
          longitude,
          speed,
          heading,
          timestamp,
        });
      } catch (apiErr) {
        console.warn('[Location API Sync] Failed to store coordinate log in Database:', apiErr.message);
      }

      // 3. Trigger UI update callbacks
      if (onLocationSuccess) {
        onLocationSuccess(telemetry);
      }
    } catch (err) {
      console.error('[Location Service] Tracking error:', err.message);
      if (onLocationError) {
        onLocationError(err);
      }
    }
  };

  // Immediate execution on boot, then start interval
  await fetchAndStreamCoordinates();
  trackingIntervalId = setInterval(fetchAndStreamCoordinates, intervalMs);
  console.log(`[Location Service] Started active tracking loop for Order: ${orderId} (Freq: ${intervalMs}ms)`);
};

/**
 * Stops the location tracking interval loop.
 */
export const stopActiveDeliveryTracking = () => {
  if (trackingIntervalId) {
    clearInterval(trackingIntervalId);
    trackingIntervalId = null;
    console.log('[Location Service] Stopped active tracking interval.');
  }
};
