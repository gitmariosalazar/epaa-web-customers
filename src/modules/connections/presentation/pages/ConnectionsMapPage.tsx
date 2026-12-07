import '../styles/ConnectionsPage.css';
import React, { useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle } from 'lucide-react';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import {
  CircularProgress,
  useSimulatedProgress
} from '@/shared/presentation/components/CircularProgress';
import type { Coordinate } from '@/shared/utils/geoUtils';
import {
  useConnectionsMapViewModel,
  type ConnectionsMapInitialState
} from '../hooks/useConnectionsMapViewModel';
import { MyConnectionsFilters } from '../components/filters/MyConnectionsFilters';
import { ConnectionMapFeature } from '../components/Map/ConnectionMapFeature';

/**
 * Independent, dedicated page for "Mapa de Acometidas" (`/connections/map`).
 *
 * Clean Architecture & SOLID:
 * - Completely separated from `ConnectionsPage` (`/connections/list`) and its
 *   tabs (Cartera Vencida / Lecturas Pendientes).
 * - Renders the interactive map immediately and queries backend data ONLY when
 *   the user clicks "Consultar" (or receives instant handoff state when coming
 *   from "Ver en Mapa").
 */
export const ConnectionsMapPage: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navState = (location.state as ConnectionsMapInitialState | null) ?? undefined;

  const { state, actions } = useConnectionsMapViewModel(navState);
  const { setMapCenter, setMapZoom } = actions;
  const loadingProgress = useSimulatedProgress(state.isLoading);

  const handleCameraPersist = useCallback(
    (center: Coordinate, zoom: number) => {
      setMapCenter(center);
      setMapZoom(zoom);
    },
    [setMapCenter, setMapZoom]
  );

  const renderContent = () => {
    if (state.isLoading && state.filteredConnections.length === 0) {
      return (
        <div className="connections-loading">
          <CircularProgress
            progress={loadingProgress}
            size={112}
            strokeWidth={9}
            label={t('common.loading', 'Cargando...')}
          />
        </div>
      );
    }

    if (state.error) {
      return (
        <div className="connections-loading">
          <EmptyState
            message={t('common.error', 'Ocurrió un error')}
            description={state.error}
            icon={AlertCircle}
            variant="error"
            minHeight="300px"
          />
        </div>
      );
    }

    return (
      <ConnectionMapFeature
        connections={state.filteredConnections}
        selectedConnection={state.selectedConnection}
        mapCenter={state.mapCenter}
        mapZoom={state.mapZoom}
        hasMore={state.hasMore}
        isLoading={state.isLoading}
        onSelect={actions.setSelectedConnection}
        onLoadMore={actions.loadMore}
        onCameraPersist={handleCameraPersist}
      />
    );
  };

  return (
    <PageLayout
      className="connections-page connections-map-page"
      filters={
        <MyConnectionsFilters
          onFetch={actions.handleFetch}
          isLoading={state.isLoading}
          searchQuery={state.searchQuery}
          onSearchQueryChange={actions.setSearchQuery}
          searchField={state.searchField}
          onSearchFieldChange={actions.setSearchField}
          selectedStatus={state.selectedStatus}
          onStatusChange={actions.setSelectedStatus}
          selectedSewerage={state.selectedSewerage}
          onSewerageChange={actions.setSelectedSewerage}
          selectedIncidents={state.selectedIncidents}
          onIncidentsChange={actions.setSelectedIncidents}
          selectedCoordinates={state.selectedCoordinates}
          onCoordinatesChange={actions.setSelectedCoordinates}
        />
      }
    >
      <div className="connections-page-content">{renderContent()}</div>
    </PageLayout>
  );
};
