import { useState, useCallback, useMemo } from 'react';
import { usePaymentsContext } from '../../context/payments/PaymentsContext';
import type { PendingReading } from '../../../domain/models/PendingReading';
import {
  groupPendingReadingsByCadastralKey,
  type ClientPendingBillGroup
} from '../../../domain/services/PendingBillsGroupingService';
import { useAuth } from '@/shared/presentation/context/AuthContext';

export type { ClientPendingBillGroup };

/**
 * Isolated, on-demand ViewModel for the customer's "Lecturas Pendientes" tab.
 * Performs ZERO requests on mount; queries exclusively when `fetchPendingBills`
 * is invoked via the "Consultar" button.
 */
export const useClientPendingBills = () => {
  const { findPendingReadingsByCadastralKeyOrCardId } = usePaymentsContext();
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingReadings, setPendingReadings] = useState<PendingReading[]>([]);

  const fetchPendingBills = useCallback(
    async (searchValue?: string) => {
      const normalizedSearch = searchValue?.trim() || user?.cardId?.trim();
      if (!normalizedSearch) {
        setError('No se pudo identificar al cliente logueado.');
        setPendingReadings([]);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const results =
          await findPendingReadingsByCadastralKeyOrCardId.execute(
            normalizedSearch
          );
        setPendingReadings(Array.isArray(results) ? results : []);
        setHasFetched(true);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Error al consultar las lecturas pendientes';
        setError(message);
        setPendingReadings([]);
      } finally {
        setIsLoading(false);
      }
    },
    [findPendingReadingsByCadastralKeyOrCardId, user?.cardId]
  );

  const groupedBills = useMemo(
    () => groupPendingReadingsByCadastralKey(pendingReadings),
    [pendingReadings]
  );

  return {
    isLoading,
    hasFetched,
    error,
    groupedBills,
    fetchPendingBills
  };
};
