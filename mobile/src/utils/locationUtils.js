/**
 * Calculates the distance between two coordinates using the Haversine formula.
 * @param {Number} lat1 - Latitude of starting point
 * @param {Number} lon1 - Longitude of starting point
 * @param {Number} lat2 - Latitude of destination
 * @param {Number} lon2 - Longitude of destination
 * @returns {Number} - Distance in kilometers
 */
export const getDistanceHaversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Radius of Earth in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in kilometers

  return Number(distance.toFixed(2));
};

/**
 * Formats a distance value for readable UI representation.
 * @param {Number} distanceKm - Distance in kilometers
 * @returns {String} - Formatted distance string (e.g. "450 m" or "2.3 km")
 */
export const formatDistance = (distanceKm) => {
  if (distanceKm === undefined || distanceKm === null) return '--';
  
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }
  
  return `${distanceKm.toFixed(1)} km`;
};
