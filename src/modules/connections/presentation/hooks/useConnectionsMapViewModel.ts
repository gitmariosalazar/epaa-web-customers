import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { decodeEWKBPoint, type Coordinate } from '@/shared/utils/geoUtils';
import type { ConnectionAndPropertyResponse } from '../../domain/models/Connection';
import {
  applyConnectionLocalFilters,
  belongsToClient
} from '../../domain/services/ConnectionFilterService';
import { useConnectionsContext } from '../context/ConnectionContext';

const LIMIT_SIZE = 1000;
const DEFAULT_MAP_ZOOM = 13;

export interface ConnectionsMapInitialState {
  connections?: ConnectionAndPropertyResponse[];
  selectedConnection?: ConnectionAndPropertyResponse | null;
}

type MapConnectionItem = ConnectionAndPropertyResponse & {
  latitude?: number;
  longitude?: number;
};

function enrichCoordinates(
  items: ConnectionAndPropertyResponse[]
): MapConnectionItem[] {
  return items.map((conn) => {
    if (conn.connectionCoordinates) {
      const decoded = decodeEWKBPoint(conn.connectionCoordinates);
      if (decoded) {
        return { ...conn, latitude: decoded.lat, longitude: decoded.lng };
      }
    }
    return conn;
  });
}

function resolveInitialCenter(
  selected: ConnectionAndPropertyResponse | null | undefined
): Coordinate | null {
  if (!selected?.connectionCoordinates) return null;
  return decodeEWKBPoint(selected.connectionCoordinates);
}

/**
 * Lean, isolated ViewModel strictly for "Mapa de Acometidas" (`/connections/map`).
 *
 * SOLID & Clean Architecture:
 * - SRP: Manages only map connections, local filtering, selection, and camera state.
 * - ISP / DIP: Injects ONLY `findConnectionAndPropertyByCadastralKeyOrCardIdUseCase`
 *   — never depends on CRUD, rates, customer, or accounting use cases.
 * - On-demand only: performs ZERO requests on mount; queries ONLY when the user
 *   clicks "Consultar" (while supporting instant handoff from "Ver en Mapa").
 */
export const useConnectionsMapViewModel = (
  initialState?: ConnectionsMapInitialState
) => {
  const { findConnectionAndPropertyByCadastralKeyOrCardIdUseCase } =
    useConnectionsContext();
  const { user } = useAuth();
  const userCardId = user?.cardId;

  const initialConnections = useMemo(
    () =>
      initialState?.connections && initialState.connections.length > 0
        ? enrichCoordinates(initialState.connections)
        : [],
    // Snapshot initial navigation state once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [connections, setConnections] =
    useState<MapConnectionItem[]>(initialConnections);
  const [selectedConnection, setSelectedConnection] =
    useState<ConnectionAndPropertyResponse | null>(
      initialState?.selectedConnection ?? null
    );
  const [mapCenter, setMapCenter] = useState<Coordinate | null>(() =>
    resolveInitialCenter(initialState?.selectedConnection)
  );
  const [mapZoom, setMapZoom] = useState<number>(
    initialState?.selectedConnection ? 17 : DEFAULT_MAP_ZOOM
  );

  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(initialConnections.length > 0);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  // Local filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedSewerage, setSelectedSewerage] = useState('');
  const [selectedIncidents, setSelectedIncidents] = useState('');
  const [selectedCoordinates, setSelectedCoordinates] = useState('');

  const fetchConnectionsPage = useCallback(
    async (pageOffset: number, append: boolean) => {
      setIsLoading(true);
      setError(null);
      try {
        if (!userCardId) {
          throw new Error('No se pudo identificar al cliente logueado.');
        }

        const rawChunk =
          await findConnectionAndPropertyByCadastralKeyOrCardIdUseCase.execute(
            userCardId,
            LIMIT_SIZE,
            pageOffset
          );

        const ownedChunk = rawChunk.filter((c) =>
          belongsToClient(c.clientId, userCardId)
        );
        const enriched = enrichCoordinates(ownedChunk);

        setConnections((prev) => (append ? [...prev, ...enriched] : enriched));
        setHasFetched(true);
        setHasMore(rawChunk.length >= LIMIT_SIZE);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Error al consultar las acometidas para el mapa';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    [findConnectionAndPropertyByCadastralKeyOrCardIdUseCase, userCardId]
  );

  const handleFetch = useCallback(() => {
    setOffset(0);
    setHasMore(false);
    fetchConnectionsPage(0, false);
  }, [fetchConnectionsPage]);

  const loadMore = useCallback(() => {
    if (!hasMore || isLoading) return;
    const nextOffset = offset + LIMIT_SIZE;
    setOffset(nextOffset);
    fetchConnectionsPage(nextOffset, true);
  }, [hasMore, isLoading, offset, fetchConnectionsPage]);

  const filteredConnections = useMemo(
    () =>
      applyConnectionLocalFilters(
        connections as unknown as Record<string, unknown>[],
        {
          searchQuery,
          searchField,
          selectedStatus,
          selectedSewerage,
          selectedIncidents,
          selectedCoordinates
        },
        null
      ) as unknown as ConnectionAndPropertyResponse[],
    [
      connections,
      searchQuery,
      searchField,
      selectedStatus,
      selectedSewerage,
      selectedIncidents,
      selectedCoordinates
    ]
  );

  return {
    state: {
      connections,
      filteredConnections,
      selectedConnection,
      mapCenter,
      mapZoom,
      isLoading,
      hasFetched,
      error,
      hasMore,
      searchQuery,
      searchField,
      selectedStatus,
      selectedSewerage,
      selectedIncidents,
      selectedCoordinates
    },
    actions: {
      handleFetch,
      loadMore,
      setSelectedConnection,
      setMapCenter,
      setMapZoom,
      setSearchQuery,
      setSearchField,
      setSelectedStatus,
      setSelectedSewerage,
      setSelectedIncidents,
      setSelectedCoordinates
    }
  };
};
