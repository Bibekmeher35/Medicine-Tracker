import React, { createContext, useState, useEffect, useContext } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext({});

const API_URL = 'http://localhost:5050';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { token, user } = useAuth();

  useEffect(() => {
    let socketClient = null;

    if (token && user) {
      // Connect to Socket.IO Server with auth handshakes
      socketClient = io(API_URL, {
        auth: { token },
        transports: ['websocket'],
      });

      socketClient.on('connect', () => {
        setIsConnected(true);
        console.log(`[Socket] Connected to server: ${socketClient.id}`);
      });

      socketClient.on('disconnect', () => {
        setIsConnected(false);
        console.log('[Socket] Disconnected from server');
      });

      setSocket(socketClient);
    } else {
      // Clear socket if user logs out
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
    }

    return () => {
      if (socketClient) {
        socketClient.disconnect();
      }
    };
  }, [token]);

  // Command Admin to track a specific order
  const joinOrderRoom = (orderId) => {
    if (socket && isConnected) {
      socket.emit('adminTrackOrder', { orderId });
      console.log(`[Socket Client] Emitted join track order room for order: ${orderId}`);
    }
  };

  // Command Admin to stop tracking an order
  const leaveOrderRoom = (orderId) => {
    if (socket && isConnected) {
      socket.emit('adminUntrackOrder', { orderId });
      console.log(`[Socket Client] Emitted leave tracking room for order: ${orderId}`);
    }
  };

  // Command Employee to stream their coordinates
  const emitLocationUpdate = (telemetry) => {
    // telemetry: { employeeId, orderId, latitude, longitude, speed, heading, timestamp }
    if (socket && isConnected) {
      socket.emit('employeeLocationUpdate', telemetry);
      console.log(`[Socket Client] Emitted coordinates telemetry for order: ${telemetry.orderId}`);
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        joinOrderRoom,
        leaveOrderRoom,
        emitLocationUpdate,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
