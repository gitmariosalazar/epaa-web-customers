import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import type { OverduePayment } from '../../../domain/models/OverdueReading';
import type { PendingReading } from '../../../domain/models/PendingReading';
import {
  filterAndSortCustomerOverduePayments,
  type CustomerOverdueSortConfig
} from '../../../domain/services/CustomerOverdueFilterService';
import { usePaymentsContext } from '../../context/payments/PaymentsContext';

const LIMIT_SIZE = 50000;

/**
 * Isolated ViewModel for the customer's "Cartera Vencida" tab.
 *
 * SOLID & Clean Architecture:
 * - SRP: Only manages overdue accounts and their row-level pending readings modal.
 * - ISP / DIP: Injects ONLY `findAllOverduePayments` and
 *   `findPendingReadingsByCadastralKeyOrCardId` from context — never invokes
 *   admin global summary endpoints.
 * - On-demand only: performs ZERO requests on mount; fetches exclusively when
 *   the user explicitly triggers `fetchOverdueAccounts`.
 */
export const useCustomerOverdueAccounts = () => {
  const {
    findAllOverduePayments,
    findPendingReadingsByCadastralKeyOrCardId
  } = usePaymentsContext();
  const { user } = useAuth();

  const [rawPayments, setRawPayments] = useState<OverduePayment[]>([]);
  const [cadastralKeyInput, setCadastralKeyInput] = useState('');
  const [appliedCadastralKey, setAppliedCadastralKey] = useState('');
  const [sortConfig, setSortConfig] =
    useState<CustomerOverdueSortConfig | null>(null);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Row-level Pending Readings Modal state
  const [pendingReadings, setPendingReadings] = useState<PendingReading[]>([]);
  const [isPendingLoading, setIsPendingLoading] = useState(false);
  const [pendingError, setPendingError] = useState<string | null>(null);
  const [isPendingModalOpen, setIsPendingModalOpen] = useState(false);

  const loadPage = useCallback(
    async (pageOffset: number, append: boolean, cadastralFilter: string) => {
      setIsLoading(true);
      setError(null);
      setAppliedCadastralKey(cadastralFilter.trim());

      try {
        const result = await findAllOverduePayments.execute(
          LIMIT_SIZE,
          pageOffset
        );
        const data = Array.isArray(result) ? result : [];
        setHasMore(data.length >= LIMIT_SIZE);
        setRawPayments((prev) => (append ? [...prev, ...data] : data));
        setHasFetched(true);
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Error al consultar la cartera vencida';
        setError(message);
        if (!append) {
          setRawPayments([]);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [findAllOverduePayments]
  );

  const fetchOverdueAccounts = useCallback(
    (cadastralKeyOverride?: string) => {
      const nextFilter =
        cadastralKeyOverride !== undefined
          ? cadastralKeyOverride
          : cadastralKeyInput;
      setOffset(0);
      return loadPage(0, false, nextFilter);
    },
    [cadastralKeyInput, loadPage]
  );

  const handleLoadMore = useCallback(() => {
    if (!hasMore || isLoading) return;
    const nextOffset = offset + LIMIT_SIZE;
    setOffset(nextOffset);
    loadPage(nextOffset, true, appliedCadastralKey);
  }, [hasMore, isLoading, offset, appliedCadastralKey, loadPage]);

  const handleSort = useCallback((key: string, direction?: 'asc' | 'desc') => {
    setSortConfig((prev) => ({
      key,
      direction:
        direction ??
        (prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc')
    }));
  }, []);

  const fetchPendingReadings = useCallback(
    async (searchValue: string) => {
      const trimmed = searchValue.trim();
      if (!trimmed) return;

      setIsPendingModalOpen(true);
      setIsPendingLoading(true);
      setPendingError(null);
      setPendingReadings([]);
      try {
        const result =
          await findPendingReadingsByCadastralKeyOrCardId.execute(trimmed);
        setPendingReadings(Array.isArray(result) ? result : []);
      } catch (err: unknown) {
        setPendingError(
          err instanceof Error
            ? err.message
            : 'Error al consultar las lecturas pendientes'
        );
      } finally {
        setIsPendingLoading(false);
      }
    },
    [findPendingReadingsByCadastralKeyOrCardId]
  );

  const overduePayments = useMemo(
    () =>
      filterAndSortCustomerOverduePayments(rawPayments, {
        clientId: user?.cardId,
        cadastralKey: appliedCadastralKey,
        sortConfig
      }),
    [rawPayments, user?.cardId, appliedCadastralKey, sortConfig]
  );

  return {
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
  };
};
