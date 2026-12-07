import React, { useEffect } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { ConnectionMap } from './ConnectionMap.tsx';
import { ConnectionSidePanel } from './ConnectionSidePanel';
import type { ConnectionAndPropertyResponse } from '../../../domain/models/Connection';
import type { Coordinate } from '@/shared/utils/geoUtils';
import './ConnectionMap.css';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData.ts';

/**
 * ISP-compliant contract: receives ONLY the map data and callbacks it actually
 * uses, completely decoupled from CRUD/list ViewModels.
 */
export interface ConnectionMapFeatureProps {
  connections: ConnectionAndPropertyResponse[];
  selectedConnection: ConnectionAndPropertyResponse | null;
  mapCenter: Coordinate | null;
  mapZoom: number;
  hasMore: boolean;
  isLoading: boolean;
  onSelect: (conn: ConnectionAndPropertyResponse | null) => void;
  onLoadMore: () => void;
  onCameraPersist?: (center: Coordinate, zoom: number) => void;
}

export const ConnectionMapFeature: React.FC<ConnectionMapFeatureProps> = ({
  connections,
  selectedConnection,
  mapCenter,
  mapZoom,
  hasMore,
  isLoading,
  onSelect,
  onLoadMore,
  onCameraPersist
}) => {
  const fallbackCenter = FALLBACK_CENTER_ANTONIO_ANTE;
  const latestCameraRef = React.useRef<{
    center: Coordinate;
    zoom: number;
  }>({
    center: mapCenter || fallbackCenter,
    zoom: mapZoom
  });

  // Persist final camera position on unmount
  useEffect(() => {
    return () => {
      if (latestCameraRef.current && onCameraPersist) {
        onCameraPersist(
          latestCameraRef.current.center,
          latestCameraRef.current.zoom
        );
      }
    };
  }, [onCameraPersist]);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);

  return (
    <APIProvider apiKey={apiKey} libraries={['marker']}>
      <div className="map-feature-container">
        <ConnectionSidePanel
          connections={connections}
          selectedConnection={selectedConnection}
          onSelect={onSelect}
          hasMore={hasMore}
          isLoading={isLoading}
          onLoadMore={onLoadMore}
          collapsed={isSidebarCollapsed}
          onToggle={() => setIsSidebarCollapsed((prev) => !prev)}
        />

        <div className="map-view-container">
          <ConnectionMap
            connections={connections}
            selectedConnection={selectedConnection}
            onSelect={onSelect}
            center={mapCenter || undefined}
            zoom={mapZoom}
            mapId={mapId}
            onCameraChange={(center, zoom) => {
              latestCameraRef.current = { center, zoom };
            }}
          />
        </div>
      </div>
    </APIProvider>
  );
};
