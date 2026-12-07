import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Search } from 'lucide-react';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import {
  CircularProgress,
  useSimulatedProgress
} from '@/shared/presentation/components/CircularProgress';
import { OverduePaymentsTable } from '@/modules/accounting/presentation/components/overdue/OverduePaymentsTable';
import { PendingReadingsModal } from '@/modules/accounting/presentation/components/pending-readings/PendingReadingsModal';
import { useCustomerOverdueAccounts } from '@/modules/accounting/presentation/hooks/overdue/useCustomerOverdueAccounts';
import { CadastralKeySearchFilter } from '../filters/CadastralKeySearchFilter';

/**
 * Self-contained "Cartera Vencida" tab.
 *
 * SRP & Isolation:
 * - Uses the lean `useCustomerOverdueAccounts` hook — zero global summary
 *   endpoints, zero queries on mount.
 * - Executes ONLY `findAllOverduePayments` when the user clicks "Consultar".
 * - Executes `findPendingReadingsByCadastralKeyOrCardId` ONLY when the user
 *   explicitly opens the row-level pending readings modal.
 */
export const OverdueAccountsTab: React.FC = () => {
  const { t } = useTranslation();
  const {
    cadastralKeyInput,
    setCadastralKeyInput,
    overduePayments,
    sortConfig,
    hasMore,
    hasFetched,
    isLoading,
    error,
    fetchOverdueAccounts,
    handleLoadMore,
    handleSort,
    pendingReadings,
    isPendingLoading,
    pendingError,
    isPendingModalOpen,
    setIsPendingModalOpen,
    fetchPendingReadings
  } = useCustomerOverdueAccounts();

  const loadingProgress = useSimulatedProgress(isLoading);

  const renderBody = () => {
    if (isLoading && overduePayments.length === 0) {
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
              'connections.overdueReadyToConsult',
              'Consultar Cartera Vencida'
            )}
            description={t(
              'connections.overdueConsultPrompt',
              'Opcionalmente ingresa una clave catastral y pulsa "Consultar" para ver tus cuentas en mora.'
            )}
            icon={Search}
            variant="info"
            minHeight="300px"
          />
        </div>
      );
    }

    return (
      <OverduePaymentsTable
        data={overduePayments}
        isLoading={isLoading}
        sortConfig={sortConfig}
        onSort={handleSort}
        onEndReached={handleLoadMore}
        onViewPendingReadings={fetchPendingReadings}
        hasMore={hasMore}
      />
    );
  };

  return (
    <div className="connections-tab-panel">
      <section className="connections-tab-panel__filters">
        <CadastralKeySearchFilter
          value={cadastralKeyInput}
          onChange={setCadastralKeyInput}
          onFetch={() => fetchOverdueAccounts()}
          isLoading={isLoading}
        />
      </section>

      <div className="connections-tab-panel__body">
        <div className="connections-page-content">{renderBody()}</div>
      </div>

      <PendingReadingsModal
        isOpen={isPendingModalOpen}
        onClose={() => setIsPendingModalOpen(false)}
        data={pendingReadings}
        isLoading={isPendingLoading}
        error={pendingError}
      />
    </div>
  );
};
