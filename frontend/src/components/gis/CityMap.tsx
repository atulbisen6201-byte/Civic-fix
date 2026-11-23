import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Link, useLocation } from 'react-router-dom';
import { Complaint } from '../../types';
import { StatusBadge } from '../common/Badge';
import { ErrorBoundary } from '../feedback/ErrorBoundary';
import { resolveComplaintLocation, createCustomMarkerIcon } from '../../lib/gis';

export interface CityMapProps {
  complaints: Complaint[];
  selectedIssue?: Complaint | null;
  onSelectIssue?: (issue: Complaint) => void;
  height?: string;
  className?: string;
  showCardOnMobile?: boolean;
}

interface ValidMarker {
  complaint: Complaint;
  position: [number, number];
}

/**
 * Sub-component to dynamically adjust map center and zoom bounds based on actual markers.
 */
const MapBoundsHandler: React.FC<{
  points: [number, number][];
  selectedPoint?: [number, number] | null;
}> = ({ points, selectedPoint }) => {
  const map = useMap();

  useEffect(() => {
    // If a specific issue is actively selected, center and zoom in on it
    if (selectedPoint) {
      map.setView(selectedPoint, 15, { animate: true });
      return;
    }

    if (points.length === 0) {
      // Default neutral pan when no complaint points exist
      map.setView([22.9734, 78.6569], 5, { animate: true });
    } else if (points.length === 1) {
      // Exactly one complaint (e.g. Bhopal): center directly on that location
      map.setView(points[0], 14, { animate: true });
    } else {
      // Multiple complaints: dynamically fit map bounds around all markers
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15, animate: true });
    }
  }, [map, points, selectedPoint]);

  return null;
};

export const CityMap: React.FC<CityMapProps> = ({
  complaints,
  selectedIssue,
  onSelectIssue,
  height = '100%',
  className = '',
  showCardOnMobile = false,
}) => {
  const location = useLocation();
  const isCitizenPortal = location.pathname.startsWith('/citizen');

  // Resolve valid GPS coordinates for each complaint safely
  const validMarkers: ValidMarker[] = useMemo(() => {
    const list: ValidMarker[] = [];
    for (const c of complaints) {
      const resolved = resolveComplaintLocation(c);
      if (resolved) {
        list.push({
          complaint: c,
          position: [resolved.lat, resolved.lng],
        });
      }
    }
    return list;
  }, [complaints]);

  const allPoints: [number, number][] = useMemo(() => {
    return validMarkers.map((m) => m.position);
  }, [validMarkers]);

  const selectedPoint: [number, number] | null = useMemo(() => {
    if (!selectedIssue) return null;
    const resolved = resolveComplaintLocation(selectedIssue);
    return resolved ? [resolved.lat, resolved.lng] : null;
  }, [selectedIssue]);

  // Initial center fallback (Bhopal/Central India if no points, or first point)
  const initialCenter: [number, number] = allPoints.length > 0 ? allPoints[0] : [23.2599, 77.4126];

  return (
    <div className={`relative w-full overflow-hidden ${className}`} style={{ height }}>
      <ErrorBoundary
        isolateWidget={true}
        fallbackTitle="City Map unavailable"
        fallbackMessage="Unable to load interactive map tiles. Please check your network connection."
      >
        <MapContainer
          center={initialCenter}
          zoom={allPoints.length === 1 ? 14 : 5}
          scrollWheelZoom={true}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapBoundsHandler points={allPoints} selectedPoint={selectedPoint} />

          {validMarkers.map(({ complaint: item, position }) => (
            <Marker
              key={item.id}
              position={position}
              icon={createCustomMarkerIcon(item.status)}
              eventHandlers={{
                click: () => onSelectIssue?.(item),
              }}
            >
              <Popup>
                <div className="p-1 space-y-2 max-w-[220px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-forest-900">
                      {item.ticket_number}
                    </span>
                    <StatusBadge status={item.status} className="text-[10px] px-1.5 py-0.5" />
                  </div>
                  <p className="font-bold text-xs text-navy-900 line-clamp-2">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {item.location.address}
                  </p>
                  <Link
                    to={isCitizenPortal ? `/citizen/issues/${item.id}` : `/issues/${item.id}`}
                    className="inline-block text-xs font-bold text-forest-800 hover:underline pt-1"
                  >
                    View Complaint Timeline →
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </ErrorBoundary>

      {/* Floating Card for Selected Issue on Mobile */}
      {showCardOnMobile && selectedIssue && (
        <div className="md:hidden absolute bottom-3 left-3 right-3 z-[1000] bg-white/95 backdrop-blur-md rounded-2xl p-3.5 border border-slate-300 shadow-elevated">
          <div className="flex items-center justify-between mb-1">
            <span className="font-mono text-[11px] font-bold text-forest-900 bg-forest-100/80 px-2 py-0.5 rounded">
              {selectedIssue.ticket_number}
            </span>
            <div className="flex items-center gap-1.5">
              <StatusBadge status={selectedIssue.status} className="text-[10px] px-1.5 py-0.5" />
              <button
                type="button"
                onClick={() => onSelectIssue?.(null as any)}
                className="w-5 h-5 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs ml-1"
              >
                ✕
              </button>
            </div>
          </div>
          <h4 className="font-bold text-xs text-navy-900 truncate mt-1">
            {selectedIssue.title}
          </h4>
          <p className="text-[11px] text-slate-500 truncate">
            {selectedIssue.location.address} {selectedIssue.location.ward ? `• ${selectedIssue.location.ward}` : ''}
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-500">
              Tap marker for info
            </span>
            <Link
              to={isCitizenPortal ? `/citizen/issues/${selectedIssue.id}` : `/issues/${selectedIssue.id}`}
              className="text-xs font-bold text-forest-800 hover:underline flex items-center gap-1"
            >
              View Details →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default CityMap;

