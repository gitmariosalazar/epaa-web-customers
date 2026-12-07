import { ACTIVE_STATES } from '../models/ConnectionState';

export type ConnectionSortDirection = 'asc' | 'desc';

export interface ConnectionSortConfig {
  key: string;
  direction: ConnectionSortDirection;
}

export interface ConnectionLocalFilterCriteria {
  searchQuery: string;
  searchField: string;
  selectedStatus: string;
  selectedSewerage: string;
  selectedIncidents: string;
  selectedCoordinates: string;
}

interface FilterablePerson {
  firstName?: string | null;
  lastName?: string | null;
}

interface FilterableCompany {
  businessName?: string | null;
  commercialName?: string | null;
}

export interface FilterableConnectionItem {
  connectionId?: string | null;
  connectionMeterNumber?: string | null;
  connectionMeterNumberCurrent?: string | null;
  connectionCadastralKey?: string | null;
  connectionAddress?: string | null;
  connectionContractNumber?: string | null;
  clientId?: string | null;
  connectionRateName?: string | null;
  connectionReference?: string | null;
  connectionSector?: string | number | null;
  connectionAccount?: string | number | null;
  connectionStatus?: string | null;
  connectionSewerage?: boolean | null;
  incidents?: string | number | null;
  connectionCoordinates?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  person?: FilterablePerson | null;
  company?: FilterableCompany | null;
  [key: string]: unknown;
}

/**
 * Pure domain policy: validates strict ownership so a customer only accesses
 * their own connections.
 */
export function belongsToClient(
  connectionClientId: string | null | undefined,
  loggedClientId: string | null | undefined
): boolean {
  const normalizedOwner = (connectionClientId ?? '').trim();
  const normalizedUser = (loggedClientId ?? '').trim();
  return normalizedUser.length > 0 && normalizedOwner === normalizedUser;
}

function getFieldSearchText(
  item: FilterableConnectionItem,
  searchField: string
): string {
  switch (searchField) {
    case 'address':
      return String(item.connectionAddress ?? '');
    case 'meter':
      return String(
        item.connectionMeterNumberCurrent ?? item.connectionMeterNumber ?? ''
      );
    case 'name': {
      const personName = item.person
        ? `${item.person.firstName ?? ''} ${item.person.lastName ?? ''}`.trim()
        : '';
      const companyName = item.company
        ? `${item.company.businessName ?? ''} ${item.company.commercialName ?? ''}`.trim()
        : '';
      return `${personName} ${companyName} ${item.connectionRateName ?? ''}`.trim();
    }
    default:
      return String(item[searchField] ?? '');
  }
}

export function applyConnectionSort<T extends FilterableConnectionItem>(
  data: T[],
  sortConfig: ConnectionSortConfig | null
): T[] {
  if (!sortConfig) return data;
  const { key, direction } = sortConfig;

  return [...data].sort((a, b) => {
    const rawA = a[key];
    const rawB = b[key];

    if (rawA === rawB) return 0;
    if (rawA === null || rawA === undefined) return direction === 'asc' ? -1 : 1;
    if (rawB === null || rawB === undefined) return direction === 'asc' ? 1 : -1;

    const numA = Number(rawA);
    const numB = Number(rawB);
    const bothNumeric =
      rawA !== '' && rawB !== '' && !Number.isNaN(numA) && !Number.isNaN(numB);

    if (bothNumeric) {
      return direction === 'asc' ? numA - numB : numB - numA;
    }

    const cmp = String(rawA).localeCompare(String(rawB));
    return direction === 'asc' ? cmp : -cmp;
  });
}

/**
 * Pure domain service: filters and sorts a customer's loaded connections
 * without any presentation or infrastructure side effects.
 */
export function applyConnectionLocalFilters<T extends FilterableConnectionItem>(
  data: T[],
  criteria: ConnectionLocalFilterCriteria,
  sortConfig: ConnectionSortConfig | null
): T[] {
  let result = data;

  const trimmedQuery = criteria.searchQuery.toLowerCase().trim();
  if (trimmedQuery) {
    if (criteria.searchField === 'all') {
      result = result.filter((item) => {
        return (
          (item.connectionId ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.connectionMeterNumber ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.connectionMeterNumberCurrent ?? '')
            .toLowerCase()
            .includes(trimmedQuery) ||
          (item.connectionCadastralKey ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.connectionAddress ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.connectionContractNumber ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.clientId ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.connectionRateName ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.connectionReference ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.connectionSector?.toString() ?? '')
            .toLowerCase()
            .includes(trimmedQuery) ||
          (item.connectionAccount?.toString() ?? '')
            .toLowerCase()
            .includes(trimmedQuery)
        );
      });
    } else {
      result = result.filter((item) =>
        getFieldSearchText(item, criteria.searchField)
          .toLowerCase()
          .trim()
          .includes(trimmedQuery)
      );
    }
  }

  if (criteria.selectedStatus !== '') {
    if (criteria.selectedStatus === 'active') {
      result = result.filter(
        (item) =>
          typeof item.connectionStatus === 'string' &&
          ACTIVE_STATES.has(item.connectionStatus)
      );
    } else {
      result = result.filter(
        (item) =>
          typeof item.connectionStatus !== 'string' ||
          !ACTIVE_STATES.has(item.connectionStatus)
      );
    }
  }

  if (criteria.selectedSewerage !== '') {
    const sewerageFilter = criteria.selectedSewerage === 'yes';
    result = result.filter((item) => item.connectionSewerage === sewerageFilter);
  }

  if (criteria.selectedIncidents === 'with') {
    result = result.filter((item) => Number(item.incidents ?? 0) > 0);
  } else if (criteria.selectedIncidents === 'without') {
    result = result.filter((item) => Number(item.incidents ?? 0) === 0);
  }

  if (criteria.selectedCoordinates !== '') {
    const hasCoordsFilter = criteria.selectedCoordinates === 'yes';
    result = result.filter((item) => {
      const hasCoords =
        Boolean(item.connectionCoordinates && item.connectionCoordinates !== '') ||
        (item.latitude !== undefined &&
          item.latitude !== null &&
          item.longitude !== undefined &&
          item.longitude !== null);
      return hasCoordsFilter ? hasCoords : !hasCoords;
    });
  }

  return applyConnectionSort(result, sortConfig);
}
