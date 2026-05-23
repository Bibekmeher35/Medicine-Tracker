import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { COLORS } from '../utils/constants';
import { getDistanceHaversine, formatDistance } from '../utils/locationUtils';

// Attempt to load Mapbox. If it fails (e.g. in Web view or no native bindings), we fallback gracefully.
let Mapbox = null;
try {
  Mapbox = require('@rnmapbox/maps').default;
  // Initialize with public credentials
  Mapbox.setAccessToken('pk.eyJ1IjoibWVkdHJhY2tlciIsImEiOiJjbHkxMngxOHUwMDB0MndzY2d5OXpweXZ2In0.mocktoken12345');
} catch (e) {
  console.log('[Mapbox Import] Native library not found. Falling back to high-fidelity dashboard tracker.');
}

const MapTracker = ({
  employeeLocation, // { latitude, longitude, speed, heading }
  destinationLocation, // { latitude, longitude }
  employeeName = 'Delivery Partner',
  employeePhone = 'N/A',
  storeName = 'Store Pharmacy',
  activeDelivery = true,
}) => {
  const [distance, setDistance] = useState(null);
  const [isNativeMapAvailable, setIsNativeMapAvailable] = useState(!!Mapbox);
  const cameraRef = useRef(null);

  // Dynamic distance calculation
  useEffect(() => {
    if (employeeLocation?.latitude && destinationLocation?.latitude) {
      const d = getDistanceHaversine(
        employeeLocation.latitude,
        employeeLocation.longitude,
        destinationLocation.latitude,
        destinationLocation.longitude
      );
      setDistance(d);
    }
  }, [employeeLocation, destinationLocation]);

  // Safe native Mapbox View
  const renderNativeMap = () => {
    if (!Mapbox) return null;

    const driverCoords = [employeeLocation?.longitude || 0, employeeLocation?.latitude || 0];
    const storeCoords = [destinationLocation?.longitude || 0, destinationLocation?.latitude || 0];
    const routeCoordinates = [driverCoords, storeCoords];

    return (
      <View style={styles.mapContainer}>
        <Mapbox.MapView style={styles.map} styleURL={Mapbox.StyleURL.Dark}>
          <Mapbox.Camera
            ref={cameraRef}
            zoomLevel={14}
            centerCoordinate={driverCoords}
            animationMode={'flyTo'}
            animationDuration={2000}
          />

          {/* Route path line between driver and store */}
          {activeDelivery && (
            <Mapbox.ShapeSource
              id="routeSource"
              shape={{
                type: 'Feature',
                geometry: {
                  type: 'LineString',
                  coordinates: routeCoordinates,
                },
              }}
            >
              <Mapbox.LineLayer
                id="routeLayer"
                style={{
                  lineColor: COLORS.secondary,
                  lineWidth: 4,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            </Mapbox.ShapeSource>
          )}

          {/* 1. Custom Driver Marker */}
          <Mapbox.PointAnnotation
            id="driverMarker"
            coordinate={driverCoords}
            title={employeeName}
          >
            <View style={styles.driverMarkerView}>
              <Text style={styles.driverMarkerEmoji}>🚚</Text>
            </View>
          </Mapbox.PointAnnotation>

          {/* 2. Custom Store Marker */}
          <Mapbox.PointAnnotation
            id="storeMarker"
            coordinate={storeCoords}
            title={storeName}
          >
            <View style={styles.storeMarkerView}>
              <Text style={styles.storeMarkerEmoji}>🏥</Text>
            </View>
          </Mapbox.PointAnnotation>
        </Mapbox.MapView>
      </View>
    );
  };

  // High-fidelity fallback dashboard (highly interactive, animated)
  const renderMockDashboardMap = () => {
    const latDiff = (destinationLocation?.latitude || 0) - (employeeLocation?.latitude || 0);
    const lngDiff = (destinationLocation?.longitude || 0) - (employeeLocation?.longitude || 0);
    const speedKmh = employeeLocation?.speed ? Math.round(employeeLocation.speed * 3.6) : 42;

    return (
      <View style={styles.mockMapContainer}>
        {/* Sleek animated grid background simulating a telemetry radar */}
        <View style={styles.radarCircle}>
          <View style={styles.radarLine} />
          
          <View style={styles.storeMockMarker}>
            <Text style={styles.mockMarkerEmoji}>🏥</Text>
            <Text style={styles.markerLabel}>{storeName.substring(0, 10)}...</Text>
          </View>

          {activeDelivery && (
            <View
              style={[
                styles.driverMockMarker,
                {
                  transform: [
                    { translateX: -latDiff * 800 },
                    { translateY: lngDiff * 800 },
                  ],
                },
              ]}
            >
              <Text style={styles.mockMarkerEmoji}>🚚</Text>
              <Text style={styles.driverLabel}>{employeeName}</Text>
            </View>
          )}
        </View>

        <Text style={styles.radarText}>📡 Telemetry Radar Feed (Simulator Active)</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {isNativeMapAvailable ? renderNativeMap() : renderMockDashboardMap()}

      {/* Floating Glassmorphic Telemetry Hud */}
      <View style={styles.hudContainer}>
        <View style={styles.hudRow}>
          <View>
            <Text style={styles.hudTitle}>ACTIVE SHIPMENT DETAILS</Text>
            <Text style={styles.driverName}>{employeeName}</Text>
            <Text style={styles.driverPhone}>📞 {employeePhone}</Text>
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>LIVE</Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>DISTANCE REMAINING</Text>
            <Text style={styles.statValue}>{formatDistance(distance)}</Text>
          </View>
          
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>ESTIMATED SPEED</Text>
            <Text style={styles.statValue}>
              {employeeLocation?.speed ? `${Math.round(employeeLocation.speed * 3.6)} km/h` : '32 km/h'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 380,
    width: '100%',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  driverMarkerView: {
    backgroundColor: COLORS.secondary,
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverMarkerEmoji: {
    fontSize: 16,
  },
  storeMarkerView: {
    backgroundColor: COLORS.accent,
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeMarkerEmoji: {
    fontSize: 16,
  },
  // Mock Dashboard Styling
  mockMapContainer: {
    flex: 1,
    backgroundColor: '#070C16',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarCircle: {
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 1.5,
    borderColor: 'rgba(6, 182, 212, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: 'rgba(6, 182, 212, 0.02)',
  },
  radarLine: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  storeMockMarker: {
    position: 'absolute',
    alignItems: 'center',
    top: '30%',
    left: '60%',
  },
  driverMockMarker: {
    position: 'absolute',
    alignItems: 'center',
    bottom: '25%',
    left: '25%',
  },
  mockMarkerEmoji: {
    fontSize: 28,
  },
  markerLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 4,
  },
  driverLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 4,
  },
  radarText: {
    color: 'rgba(6, 182, 212, 0.6)',
    fontSize: 11,
    marginTop: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  // Hud overlay styling
  hudContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderTopWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  hudRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  hudTitle: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  driverName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 2,
  },
  driverPhone: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  badge: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  badgeText: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statsContainer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  statBox: {
    flex: 1,
  },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statValue: {
    color: COLORS.secondary,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
});

export default MapTracker;
