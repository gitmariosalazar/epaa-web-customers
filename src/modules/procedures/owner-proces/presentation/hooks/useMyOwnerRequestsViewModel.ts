import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  OwnerChangeRequestResponseDto,
  OwnerChangeStatus,
} from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

export interface MyOwnerRequestsKpis {
  total: number;
  inProgress: number;
  needsAction: number;
  completed: number;
}

export function useMyOwnerRequestsViewModel(
  initialStatus: OwnerChangeStatus | '' = '',
) {
  const { customerIdentity, listMyRequestsUseCase } =
    useCustomerOwnerProcessContext();

  const [items, setItems] = useState<OwnerChangeRequestResponseDto[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<OwnerChangeStatus | ''>(
    initialStatus,
  );
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    if (!customerIdentity.clientId) {
      setItems([]);
      setTotal(0);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const result = await listMyRequestsUseCase.execute({
        clientId: customerIdentity.clientId,
        status: statusFilter || undefined,
        limit: 50,
        offset: 0,
      });
      setItems(result.items);
      setTotal(result.total);
    } catch (err: unknown) {
      setError(
        extractOwnerProcessErrorMessage(
          err,
          'No se pudieron cargar sus solicitudes de cambio de propietario.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [customerIdentity.clientId, statusFilter, listMyRequestsUseCase]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.requestNumber.toLowerCase().includes(q) ||
        (item.connectionId ?? '').toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        (item.previousClientName ?? '').toLowerCase().includes(q),
    );
  }, [items, search]);

  const kpis = useMemo<MyOwnerRequestsKpis>(() => {
    let inProgress = 0;
    let needsAction = 0;
    let completed = 0;
    for (const item of items) {
      if (item.status === 'DOCS_REJECTED') {
        needsAction += 1;
      } else if (item.status === 'SUMINISTRO_ACTIVO') {
        completed += 1;
      } else if (item.status !== 'ANULADA') {
        inProgress += 1;
      }
    }
    return { total, inProgress, needsAction, completed };
  }, [items, total]);

  return {
    items: filteredItems,
    total,
    kpis,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    isLoading: isLoading || customerIdentity.isLoading,
    error,
    refresh: loadRequests,
  };
}
