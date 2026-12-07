import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Search } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import {
  CircularProgress,
  useSimulatedProgress
} from '@/shared/presentation/components/CircularProgress';
import { useConnectionsViewModel } from '../../hooks/useConnectionsViewModel';
import { MyConnectionsFilters } from '../filters/MyConnectionsFilters';
import { ConnectionDataList } from '../ConnectionDataList';
import { CreateConnectionWizard } from '../CreateConnectionWizard';

/**
 * Self-contained "Mis Acometidas" list tab.
 *
 * SRP & Isolation:
 * - Owns its own ViewModel, filters, loading progress, list view, and modals.
 * - Does NOT fetch automatically on mount — only queries when the user clicks
 *   "Consultar".
 * - Navigates to the independent `/connections/map` route when "Ver en Mapa"
 *   is clicked, passing already-loaded data via router state for instant focus.
 */
export const MyConnectionsTab: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const viewModel = useConnectionsViewModel();
  const { state, actions } = viewModel;

  const loadingProgress = useSimulatedProgress(state.isLoading);

  const renderBody = () => {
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

    if (!state.hasFetched && state.connections.length === 0) {
      return (
        <div className="connections-loading">
          <EmptyState
            message={t('connections.readyToConsult', 'Listo para consultar')}
            description={t(
              'connections.consultPrompt',
              'Pulsa el botón "Consultar" para cargar tus acometidas.'
            )}
            icon={Search}
            variant="info"
            minHeight="300px"
          />
        </div>
      );
    }

    if (!state.isLoading && state.filteredConnections.length === 0) {
      if (state.connections.length === 0) {
        return (
          <div className="connections-loading">
            <EmptyState
              message={t('common.noResults', 'Sin resultados')}
              description={t(
                'connections.noDataDescription',
                'No se encontraron Acometidas registradas para tu cuenta.'
              )}
              variant="info"
              minHeight="300px"
            />
          </div>
        );
      }

      return (
        <div className="connections-loading">
          <EmptyState
            message={t(
              'connections.noFilterResults',
              'Sin resultados para este filtro'
            )}
            description={t(
              'connections.noFilterResultsDescription',
              'Ninguna acometida coincide con los filtros aplicados. Prueba cambiando o limpiando los filtros.'
            )}
            variant="info"
            minHeight="300px"
          />
        </div>
      );
    }

    return (
      <ConnectionDataList
        data={state.filteredConnections}
        isLoading={state.isLoading}
        onEdit={actions.openEdit}
        onDelete={actions.openDelete}
        onSort={actions.handleSort}
        sortConfig={state.sortConfig}
        onEndReached={actions.loadMore}
        hasMore={state.hasMore}
        onViewOnMap={(conn) =>
          navigate(
            `/connections/map?connectionId=${encodeURIComponent(conn.connectionId)}`,
            {
              state: {
                selectedConnection: conn,
                connections: state.connections
              }
            }
          )
        }
        onViewIncidentsOnTable={(connectionId) =>
          navigate(
            `/incidents?connectionId=${encodeURIComponent(connectionId)}`
          )
        }
        onViewIncidentsOnMap={(connectionId) =>
          navigate(
            `/incidents/map?connectionId=${encodeURIComponent(connectionId)}`
          )
        }
      />
    );
  };

  return (
    <div className="connections-tab-panel">
      <section className="connections-tab-panel__filters">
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
      </section>

      <div className="connections-tab-panel__body">
        <div className="connections-page-content">{renderBody()}</div>
      </div>

      {state.isFormOpen && (
        <CreateConnectionWizard
          viewModel={viewModel}
          onClose={() => actions.setIsFormOpen(false)}
        />
      )}

      <Modal
        isOpen={state.isDeleteOpen}
        onClose={() => actions.setIsDeleteOpen(false)}
        title={t('connections.deleteTitle', 'Eliminar Conexión')}
        footer={
          <>
            <Button
              variant="subtle"
              onClick={() => actions.setIsDeleteOpen(false)}
            >
              {t('common.cancel', 'Cancelar')}
            </Button>
            <Button
              onClick={actions.handleDelete}
              disabled={state.isLoading}
              style={{ backgroundColor: 'var(--error)' }}
            >
              {t('common.delete', 'Eliminar')}
            </Button>
          </>
        }
      >
        <p>
          {t(
            'connections.deleteConfirm',
            '¿Está seguro que desea eliminar esta conexión? Esta acción no se puede deshacer.'
          )}
        </p>
      </Modal>
    </div>
  );
};
