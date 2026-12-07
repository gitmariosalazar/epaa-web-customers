import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Search } from 'lucide-react';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import {
  CircularProgress,
  useSimulatedProgress
} from '@/shared/presentation/components/CircularProgress';
import { ClientPendingBillsList } from '@/modules/accounting/presentation/components/pending-readings/ClientPendingBillsList';
import { useClientPendingBills } from '@/modules/accounting/presentation/hooks/pending-readings/useClientPendingBills';
import { CadastralKeySearchFilter } from '../filters/CadastralKeySearchFilter';

/**
 * Self-contained "Lecturas Pendientes" tab.
 *
 * SRP & Isolation:
 * - Mounts ONLY `useClientPendingBills({ autoFetch: false })`.
 * - Performs ZERO requests on mount — queries ONLY when the user clicks
 *   "Consultar".
 */
export const PendingReadingsTab: React.FC = () => {
  const { t } = useTranslation();
  const [cadastralKeyInput, setCadastralKeyInput] = useState('');
  const { isLoading, hasFetched, error, groupedBills, fetchPendingBills } =
    useClientPendingBills();

  const loadingProgress = useSimulatedProgress(isLoading);

  const renderBody = () => {
    if (isLoading && groupedBills.length === 0) {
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

    if (error) {
      return (
        <div className="connections-loading">
          <EmptyState
            message={t('common.error', 'Ocurrió un error')}
            description={error}
            icon={AlertCircle}
            variant="error"
            minHeight="300px"
          />
        </div>
      );
    }

    if (!hasFetched) {
      return (
        <div className="connections-loading">
          <EmptyState
            message={t(
              'connections.pendingReadyToConsult',
              'Consultar Lecturas Pendientes'
            )}
            description={t(
              'connections.pendingConsultPrompt',
              'Opcionalmente ingresa una clave catastral y pulsa "Consultar" para ver tus planillas pendientes.'
            )}
            icon={Search}
            variant="info"
            minHeight="300px"
          />
        </div>
      );
    }

    if (groupedBills.length === 0) {
      return (
        <div className="connections-loading">
          <EmptyState
            message={t('common.noResults', 'Sin deudas pendientes')}
            description="No se encontraron facturas pendientes para esta consulta."
            variant="info"
            minHeight="300px"
          />
        </div>
      );
    }

    return (
      <ClientPendingBillsList groups={groupedBills} isLoading={isLoading} />
    );
  };

  return (
    <div className="connections-tab-panel">
      <section className="connections-tab-panel__filters">
        <CadastralKeySearchFilter
          value={cadastralKeyInput}
          onChange={setCadastralKeyInput}
          onFetch={() => fetchPendingBills(cadastralKeyInput)}
          isLoading={isLoading}
        />
      </section>

      <div className="connections-tab-panel__body">
        <div className="connections-page-content">{renderBody()}</div>
      </div>
    </div>
  );
};
