import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  DataList,
  type Column,
} from '@/shared/presentation/components/Table/DataList';
import {
  AlertTriangle,
  ArrowUpDown,
  Calendar,
  Eye,
  FilePlus2,
  Hash,
  History,
  MapPin,
  RefreshCw,
  Search,
  XCircle,
} from 'lucide-react';
import type {
  SuspensionRequestResponseDto,
  SuspensionStatus,
} from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import {
  CustomerSuspensionStatusBadge,
  CustomerSuspensionTypeBadge,
} from '../components/CustomerSuspensionBadges';
import {
  formatSuspensionDate,
  getCustomerSuspensionStatusConfig,
} from '../config/customerSuspensionConfig';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/CustomerSuspensionProcess.css';
import '../styles/CustomerSuspensionRequestsListPage.css';

const TABS: readonly { label: string; value: SuspensionStatus | '' }[] = [
  { label: 'Todas', value: '' },
  { label: 'En Revisión', value: 'DOCS_SUBMITTED' },
  { label: 'Requieren Corrección', value: 'DOCS_REJECTED' },
  { label: 'Pago Pendiente', value: 'PAGO_PENDIENTE' },
  { label: 'En Campo', value: 'OT_INSTALACION_EMITIDA' },
  { label: 'Suspendidas', value: 'SUMINISTRO_ACTIVO' },
];

export const CustomerSuspensionRequestsListPage: React.FC = () => {
  const navigate = useNavigate();
  const { customerIdentity, listMyRequestsUseCase } =
    useCustomerSuspensionProcessContext();

  const [items, setItems] = useState<SuspensionRequestResponseDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<SuspensionStatus | ''>('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: keyof SuspensionRequestResponseDto | string;
    direction: 'asc' | 'desc';
  } | null>({ key: 'createdAt', direction: 'desc' });

  const refresh = useCallback(async () => {
    if (!customerIdentity.clientId) {
      setItems([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await listMyRequestsUseCase.execute({
        clientId: customerIdentity.clientId,
        status: statusFilter,
        limit: 50,
        offset: 0,
      });
      setItems(res.items);
    } catch (err: unknown) {
      setError(
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudieron cargar sus solicitudes de suspensión.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [customerIdentity.clientId, listMyRequestsUseCase, statusFilter]);

  useEffect(() => {
    if (!customerIdentity.isLoading) {
      void refresh();
    }
  }, [customerIdentity.isLoading, refresh]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [
        item.requestNumber,
        item.connectionId ?? '',
        item.suspensionType,
        item.reason ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [items, search]);

  const toggleSort = (key: keyof SuspensionRequestResponseDto) => {
    setSortConfig((prev) =>
      prev && prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );
  };

  const sortedItems = useMemo(() => {
    if (!sortConfig) return filtered;
    const { key, direction } = sortConfig;
    const factor = direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = String(
        (a as unknown as Record<string, unknown>)[String(key)] ?? '',
      );
      const vb = String(
        (b as unknown as Record<string, unknown>)[String(key)] ?? '',
      );
      return va.localeCompare(vb, 'es', { numeric: true }) * factor;
    });
  }, [filtered, sortConfig]);

  const columns = useMemo<Column<SuspensionRequestResponseDto>[]>(
    () => [
      {
        id: 'requestNumber',
        header: 'N° Solicitud',
        accessor: 'requestNumber',
        sortable: true,
        sortKey: 'requestNumber',
        filterValueGetter: (item) => item.requestNumber,
      },
      {
        id: 'connectionId',
        header: 'Acometida',
        accessor: (item) => item.connectionId ?? '—',
        sortable: true,
        sortKey: 'connectionId',
        filterValueGetter: (item) => item.connectionId ?? '',
      },
      {
        id: 'suspensionType',
        header: 'Modalidad',
        accessor: 'suspensionType',
        sortable: true,
        sortKey: 'suspensionType',
        filterValueGetter: (item) =>
          `${item.suspensionType} ${item.reason ?? ''}`,
      },
      {
        id: 'status',
        header: 'Estado',
        accessor: (item) => getCustomerSuspensionStatusConfig(item.status).label,
        sortable: true,
        sortKey: 'status',
        filterValueGetter: (item) =>
          getCustomerSuspensionStatusConfig(item.status).label,
      },
      {
        id: 'createdAt',
        header: 'Fecha',
        accessor: (item) => formatSuspensionDate(item.createdAt),
        sortable: true,
        sortKey: 'createdAt',
        filterValueGetter: (item) => formatSuspensionDate(item.createdAt),
      },
    ],
    [],
  );

  const kpis = useMemo(() => {
    const needsAction = items.filter(
      (i) => i.status === 'DOCS_REJECTED' || i.status === 'PAGO_PENDIENTE',
    ).length;
    const completed = items.filter(
      (i) => i.status === 'SUMINISTRO_ACTIVO',
    ).length;
    const inProgress = items.filter(
      (i) => i.status !== 'SUMINISTRO_ACTIVO' && i.status !== 'ANULADA',
    ).length;
    return { total: items.length, inProgress, needsAction, completed };
  }, [items]);

  const loadingList = isLoading || customerIdentity.isLoading;

  return (
    <PageLayout>
      <div className="csp-page csp-page--list">
        <header className="csp-header">
          <div className="csp-header__left">
            <div className="csp-header__icon">
              <XCircle size={22} />
            </div>
            <div>
              <h1 className="csp-header__title">
                Mis Solicitudes de Suspensión de Servicio
              </h1>
              <p className="csp-header__subtitle">
                Seguimiento en tiempo real de sus solicitudes de suspensión
                temporal o definitiva
              </p>
            </div>
          </div>

          <div className="csp-header__actions">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/suspension-process/history')}
              leftIcon={<History size={14} />}
            >
              Mi Historial
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate('/suspension-process/new')}
              leftIcon={<FilePlus2 size={14} />}
            >
              Solicitar Suspensión
            </Button>
          </div>
        </header>

        <section className="csp-kpi-grid">
          <div className="csp-kpi-card">
            <span className="csp-kpi-card__label">Total solicitudes</span>
            <span className="csp-kpi-card__value">{kpis.total}</span>
          </div>
          <div className="csp-kpi-card">
            <span className="csp-kpi-card__label">En trámite</span>
            <span className="csp-kpi-card__value" style={{ color: '#2563eb' }}>
              {kpis.inProgress}
            </span>
          </div>
          <div className="csp-kpi-card">
            <span className="csp-kpi-card__label">Acción requerida</span>
            <span className="csp-kpi-card__value" style={{ color: '#d97706' }}>
              {kpis.needsAction}
            </span>
          </div>
          <div className="csp-kpi-card">
            <span className="csp-kpi-card__label">Completadas</span>
            <span className="csp-kpi-card__value" style={{ color: '#dc2626' }}>
              {kpis.completed}
            </span>
          </div>
        </section>

        <section className="csp-card">
          <div className="csp-card__body csp-stack">
            <div className="csp-tabs">
              {TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={`csp-tab ${statusFilter === tab.value ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Input
              size="small"
              leftIcon={<Search size={14} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por número de solicitud, acometida o motivo..."
            />
          </div>
        </section>

        {error && (
          <div className="csp-alert csp-alert--danger">
            <div className="csp-alert__content">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="csp-list-board">
          {!loadingList && sortedItems.length > 0 && (
            <div className="csp-list-head" role="row">
              <button
                type="button"
                className={`csp-list-head__btn ${sortConfig?.key === 'requestNumber' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('requestNumber')}
              >
                <span>Solicitud</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`csp-list-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`csp-list-head__btn ${sortConfig?.key === 'suspensionType' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('suspensionType')}
              >
                <span>Modalidad / Motivo</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`csp-list-head__btn ${sortConfig?.key === 'status' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('status')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`csp-list-head__btn ${sortConfig?.key === 'createdAt' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('createdAt')}
              >
                <span>Fecha</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="csp-list-head__action">Acción</span>
            </div>
          )}

          <DataList<SuspensionRequestResponseDto>
            data={loadingList ? [] : sortedItems}
            columns={columns}
            isLoading={loadingList}
            loadingState={<CircularProgress />}
            emptyState={
              <div className="csp-empty-box">
                Aún no tiene solicitudes de suspensión registradas.
              </div>
            }
            gridClassName="csp-request-rows"
            containerClassName="csp-datalist-container"
            fullHeight={true}
            pagination={true}
            pageSize={12}
            showRowsPerPage={true}
            showColumnModal={true}
            showFilters={true}
            showTotalRecords={true}
            sortConfig={sortConfig}
            onSort={(key, direction) => setSortConfig({ key, direction })}
            renderItem={(item) => (
              <article
                key={item.requestId}
                className="csp-list-row"
                onClick={() =>
                  navigate(`/suspension-process/requests/${item.requestId}`)
                }
              >
                <div className="csp-list-row__cell">
                  <span className="csp-list-row__number">
                    {item.requestNumber}
                  </span>
                  <span className="csp-list-row__sub" title={item.address}>
                    <MapPin size={11} className="csp-list-row__sub-icon" />
                    {item.address || 'Sin dirección'}
                  </span>
                </div>

                <div className="csp-list-row__cell">
                  <span className="csp-list-row__conn-pill">
                    <Hash size={11} />
                    {item.connectionId ?? '—'}
                  </span>
                </div>

                <div className="csp-list-row__cell">
                  <CustomerSuspensionTypeBadge type={item.suspensionType} />
                  <span
                    className="csp-list-row__sub"
                    title={item.reason || undefined}
                  >
                    {item.reason || 'Sin motivo detallado'}
                  </span>
                </div>

                <div className="csp-list-row__cell">
                  <CustomerSuspensionStatusBadge status={item.status} />
                </div>

                <div className="csp-list-row__cell">
                  <span className="csp-list-row__date">
                    <Calendar size={12} />
                    {formatSuspensionDate(item.createdAt)}
                  </span>
                </div>

                <div className="csp-list-row__action">
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/suspension-process/requests/${item.requestId}`);
                    }}
                    leftIcon={<Eye size={13} />}
                  >
                    Ver detalle
                  </Button>
                </div>
              </article>
            )}
          />
        </div>
      </div>
    </PageLayout>
  );
};
