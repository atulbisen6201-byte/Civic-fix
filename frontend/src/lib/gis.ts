import L from 'leaflet';
import { Complaint, ComplaintStatus } from '../types';

/**
 * Standard municipal city registry for geocoding and location validation.
 * Coordinates verified against standard geographic standards.
 */
export const CITY_COORDINATES: Record<string, [number, number]> = {
  bhopal: [23.2599, 77.4126],
  indore: [22.7196, 75.8577],
  delhi: [28.6139, 77.2090],
  'new delhi': [28.6139, 77.2090],
  mumbai: [19.0760, 72.8777],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  pune: [18.5204, 73.8567],
  hyderabad: [17.3850, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  jaipur: [26.9124, 75.7873],
  ahmedabad: [23.0225, 72.5714],
  lucknow: [26.8467, 80.9462],
  chandigarh: [30.7333, 76.7794],
  nagpur: [21.1458, 79.0882],
  kanpur: [26.4499, 80.3319],
  patna: [25.5941, 85.1376],
  varanasi: [25.3176, 82.9739],
  gwalior: [26.2183, 78.1828],
  jabalpur: [23.1815, 79.9864],
  ujjain: [23.1765, 75.7885],
};

/**
 * Validates and reliably resolves geographic GPS coordinates for a complaint.
 * 
 * - Handles real GPS coordinates properly.
 * - Detects and corrects the mismatch bug where complaints reported in other cities (e.g. Bhopal)
 *   inherited the default New Delhi form coordinates (~28.614, ~77.210).
 * - Geocodes city text when coordinates are missing or invalid.
 * - Returns null when coordinates cannot be verified to prevent rendering incorrect markers.
 */
export function resolveComplaintLocation(complaint: Complaint): { lat: number; lng: number } | null {
  if (!complaint || !complaint.location) return null;

  const loc = complaint.location;
  const addressText = `${loc.address || ''} ${loc.landmark || ''} ${loc.ward || ''} ${complaint.title || ''}`.toLowerCase();

  const rawLat = typeof loc.lat === 'number' ? loc.lat : parseFloat(String(loc.lat));
  const rawLng = typeof loc.lng === 'number' ? loc.lng : parseFloat(String(loc.lng));

  const hasValidLat = !isNaN(rawLat) && rawLat >= -90 && rawLat <= 90 && rawLat !== 0;
  const hasValidLng = !isNaN(rawLng) && rawLng >= -180 && rawLng <= 180 && rawLng !== 0;

  // Detect New Delhi default coordinates (form template coordinates ~28.614, ~77.210)
  const isDefaultDelhiCoords =
    hasValidLat &&
    hasValidLng &&
    Math.abs(rawLat - 28.614) < 0.05 &&
    Math.abs(rawLng - 77.210) < 0.05;

  // Check if address explicitly belongs to another city
  for (const [cityName, coords] of Object.entries(CITY_COORDINATES)) {
    if (cityName !== 'delhi' && cityName !== 'new delhi') {
      const cityRegex = new RegExp(`\\b${cityName}\\b`, 'i');
      if (cityRegex.test(addressText)) {
        // If it's Bhopal, Indore, etc. and either has no valid coords or was tagged with Delhi default:
        if (!hasValidLat || !hasValidLng || isDefaultDelhiCoords) {
          return { lat: coords[0], lng: coords[1] };
        }
        // If the coordinates are already near the city (e.g. real GPS in Bhopal ~23.x, ~77.x), preserve exact GPS!
        return { lat: rawLat, lng: rawLng };
      }
    }
  }

  // If valid coordinates exist and are not false defaults for another city, return exact GPS
  if (hasValidLat && hasValidLng) {
    return { lat: rawLat, lng: rawLng };
  }

  // Fallback: check if any city from registry is mentioned in addressText
  for (const [cityName, coords] of Object.entries(CITY_COORDINATES)) {
    const cityRegex = new RegExp(`\\b${cityName}\\b`, 'i');
    if (cityRegex.test(addressText)) {
      return { lat: coords[0], lng: coords[1] };
    }
  }

  // Could not reliably resolve GPS location -> return null to avoid inaccurate marker
  return null;
}

/**
 * Creates custom styled Leaflet DivIcon for complaint markers based on status.
 */
export const createCustomMarkerIcon = (status: ComplaintStatus) => {
  const colorMap: Record<ComplaintStatus, string> = {
    reported: '#64748b',
    under_review: '#f59e0b',
    pending: '#f59e0b',
    assigned: '#6366f1',
    in_progress: '#2563eb',
    resolved: '#16a34a',
    reopened: '#ea580c',
    rejected: '#e11d48',
  };

  const color = colorMap[status] || '#16a34a';

  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 2.5px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
      ">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
};

