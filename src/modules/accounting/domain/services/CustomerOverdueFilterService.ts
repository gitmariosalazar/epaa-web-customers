import type { OverduePayment } from '../models/OverdueReading';

export type CustomerOverdueSortDirection = 'asc' | 'desc';

export interface CustomerOverdueSortConfig {
  key: string;
  direction: CustomerOverdueSortDirection;
}

export interface CustomerOverdueFilterOptions {
  clientId?: string | null;
  cadastralKey?: string;
  sortConfig?: CustomerOverdueSortConfig | null;
}

function compareUnknownValues(
  valA: unknown,
  valB: unknown,
  direction: CustomerOverdueSortDirection
): number {
  if (valA === valB) return 0;
  if (valA === null || valA === undefined) return direction === 'asc' ? -1 : 1;
  if (valB === null || valB === undefined) return direction === 'asc' ? 1 : -1;

  if (typeof valA === 'number' && typeof valB === 'number') {
    return direction === 'asc' ? valA - valB : valB - valA;
  }

  const strA = String(valA);
  const strB = String(valB);
  const cmp = strA.localeCompare(strB);
  return direction === 'asc' ? cmp : -cmp;
}

/**
 * Pure domain service: scopes overdue payments to the authenticated customer
 * (when a clientId is provided), optionally filters by cadastral key, and sorts.
 */
export function filterAndSortCustomerOverduePayments(
  payments: OverduePayment[],
  options: CustomerOverdueFilterOptions
): OverduePayment[] {
  const normalizedClientId = (options.clientId ?? '').trim();
  const normalizedCadastralKey = (options.cadastralKey ?? '').trim().toLowerCase();

  let result = payments;

  if (normalizedClientId) {
    result = result.filter(
      (item) => (item.clientId ?? '').trim() === normalizedClientId
    );
  }

  if (normalizedCadastralKey) {
    result = result.filter((item) =>
      String(item.cadastralKey ?? '')
        .toLowerCase()
        .includes(normalizedCadastralKey)
    );
  }

  if (!options.sortConfig) {
    return result;
  }

  const { key, direction } = options.sortConfig;
  return [...result].sort((a, b) => {
    const recordA = a as unknown as Record<string, unknown>;
    const recordB = b as unknown as Record<string, unknown>;
    return compareUnknownValues(recordA[key], recordB[key], direction);
  });
}
