import React, { useMemo, useState } from 'react';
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
  ArrowRight,
  ArrowUpDown,
  Calendar,
  Eye,
  FilePlus2,
  Hash,
  History,
  MapPin,
  RefreshCw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  OwnerChangeRequestResponseDto,
  OwnerChangeStatus,
} from '../../domain/dto/owner-process.dto';
import { useMyOwnerRequestsViewModel } from '../hooks/useMyOwnerRequestsViewModel';
import { OwnerProcessStatusBadge } from '../components/OwnerProcessStatusBadge';
import {
  formatOwnerDate,
  getOwnerStatusConfig,
  OWNER_PERSON_TYPE_LABELS,
} from '../config/ownerProcessConfig';
import '../styles/CustomerOwnerProcess.css';
import '../styles/CustomerOwnerRequestsListPage.css';

interface StatusTab {
  label: string;
  value: OwnerChangeStatus | '';
}

const CUSTOMER_STATUS_TABS: readonly StatusTab[] = [
  { label: 'Todas', value: '' },
  { label: 'En Revisión', value: 'DOCS_SUBMITTED' },
  { label: 'Requieren Corrección', value: 'DOCS_REJECTED' },
  { label: 'Aprobadas', value: 'DOCS_APPROVED' },
  { label: 'Pago Pendiente', value: 'PAGO_PENDIENTE' },
  { label: 'Completadas', value: 'SUMINISTRO_ACTIVO' },
];

interface CustomerOwnerRequestsListPageProps {
  initialStatus?: OwnerChangeStatus | '';
}

export const CustomerOwnerRequestsListPage: React.FC<
  CustomerOwnerRequestsListPageProps
> = ({ initialStatus = '' }) => {
  const navigate = useNavigate();
  const {
    items,
    kpis,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    isLoading,
    error,
    refresh,
  } = useMyOwnerRequestsViewModel(initialStatus);

  const [sortConfig, setSortConfig] = useState<{
    key: keyof OwnerChangeRequestResponseDto | string;
    direction: 'asc' | 'desc';
  } | null>({ key: 'createdAt', direction: 'desc' });

  const toggleSort = (key: keyof OwnerChangeRequestResponseDto) => {
    setSortConfig((prev) =>
      prev && prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );
  };

  const sortedItems = useMemo(() => {
    if (!sortConfig) return items;
    const { key, direction } = sortConfig;
    const factor = direction === 'asc' ? 1 : -1;
    return [...items].sort((a, b) => {
      const va = String(
        (a as unknown as Record<string, unknown>)[String(key)] ?? '',
      );
      const vb = String(
        (b as unknown as Record<string, unknown>)[String(key)] ?? '',
      );
      return va.localeCompare(vb, 'es', { numeric: true }) * factor;
    });
  }, [items, sortConfig]);

  const columns = useMemo<Column<OwnerChangeRequestResponseDto>[]>(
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
        id: 'newClientName',
        header: 'Nuevo Titular',
        accessor: (item) => item.newClientName || item.newClientId,
        sortable: true,
        sortKey: 'newClientName',
        filterValueGetter: (item) =>
          `${item.previousClientName ?? ''} ${item.newClientName ?? ''} ${item.newClientId}`,
      },
      {
        id: 'personType',
        header: 'Persona',
        accessor: (item) =>
          OWNER_PERSON_TYPE_LABELS[item.personType as 'NATURAL' | 'JURIDICA'] ??
          item.personType,
        sortable: true,
        sortKey: 'personType',
        filterValueGetter: (item) => item.personType,
      },
      {
        id: 'status',
        header: 'Estado',
        accessor: (item) => getOwnerStatusConfig(item.status).label,
        sortable: true,
        sortKey: 'status',
        filterValueGetter: (item) => getOwnerStatusConfig(item.status).label,
      },
      {
        id: 'createdAt',
        header: 'Fecha',
        accessor: (item) => formatOwnerDate(item.createdAt),
        sortable: true,
        sortKey: 'createdAt',
        filterValueGetter: (item) => formatOwnerDate(item.createdAt),
      },
    ],
    [],
  );

  return (
    <PageLayout>
      <div className="cop-page cop-page--list">
        <header className="cop-header">
          <div className="cop-header__left">
            <div className="cop-header__icon">
              <Users size={22} />
            </div>
            <div>
              <h1 className="cop-header__title">
                Mis Solicitudes de Cambio de Propietario
              </h1>
              <p className="cop-header__subtitle">
                Consulte el estado en tiempo real de sus trámites y corrija
                documentos observados si fuera necesario
              </p>
            </div>
          </div>

          <div className="cop-header__actions">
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
              onClick={() => navigate('/owner-process/history')}
              leftIcon={<History size={14} />}
            >
              Mi Historial
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => navigate('/owner-process/new')}
              leftIcon={<FilePlus2 size={14} />}
            >
              Nueva Solicitud
            </Button>
          </div>
        </header>

        {/* KPIs */}
        <section className="cop-kpi-grid">
          <div className="cop-kpi-card">
            <span className="cop-kpi-card__label">Total solicitudes</span>
            <span className="cop-kpi-card__value">{kpis.total}</span>
          </div>
          <div className="cop-kpi-card">
            <span className="cop-kpi-card__label">En proceso</span>
            <span className="cop-kpi-card__value" style={{ color: '#2563eb' }}>
              {kpis.inProgress}
            </span>
          </div>
          <div className="cop-kpi-card">
            <span className="cop-kpi-card__label">Requieren corrección</span>
            <span className="cop-kpi-card__value" style={{ color: '#dc2626' }}>
              {kpis.needsAction}
            </span>
          </div>
          <div className="cop-kpi-card">
            <span className="cop-kpi-card__label">Completadas</span>
            <span className="cop-kpi-card__value" style={{ color: '#16a34a' }}>
              {kpis.completed}
            </span>
          </div>
        </section>

        {kpis.needsAction > 0 && (
          <div className="cop-alert cop-alert--danger">
            <div className="cop-alert__content">
              <AlertTriangle size={18} />
              <span>
                Tiene <strong>{kpis.needsAction}</strong> solicitud(es) con
                documentos observados. Ingrese al detalle para subir los
                archivos corregidos.
              </span>
            </div>
          </div>
        )}

        {/* Filtros */}
        <section className="cop-card">
          <div className="cop-card__body cop-stack">
            <div className="cop-tabs">
              {CUSTOMER_STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  className={`cop-tab ${statusFilter === tab.value ? 'is-active' : ''}`}
                  onClick={() => setStatusFilter(tab.value)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Input
              label="Buscar en mis solicitudes"
              size="small"
              leftIcon={<Search size={14} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="N° de solicitud, código de acometida o dirección..."
            />
          </div>
        </section>

        {error && (
          <div className="cop-alert cop-alert--danger">
            <div className="cop-alert__content">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Listado por filas tipo tabla con DataList */}
        <div className="cop-list-board">
          {!isLoading && sortedItems.length > 0 && (
            <div className="cop-list-head" role="row">
              <button
                type="button"
                className={`cop-list-head__btn ${sortConfig?.key === 'requestNumber' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('requestNumber')}
              >
                <span>Solicitud</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cop-list-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cop-list-head__btn ${sortConfig?.key === 'newClientName' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('newClientName')}
              >
                <span>Traspaso (Anterior → Nuevo)</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cop-list-head__btn ${sortConfig?.key === 'personType' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('personType')}
              >
                <span>Persona</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cop-list-head__btn ${sortConfig?.key === 'status' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('status')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cop-list-head__btn ${sortConfig?.key === 'createdAt' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('createdAt')}
              >
                <span>Fecha</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="cop-list-head__action">Acción</span>
            </div>
          )}

          <DataList<OwnerChangeRequestResponseDto>
            data={isLoading ? [] : sortedItems}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <div className="cop-empty-box cop-stack">
                <span>
                  Aún no registra solicitudes de cambio de propietario con este
                  filtro.
                </span>
                <div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => navigate('/owner-process/new')}
                    leftIcon={<FilePlus2 size={14} />}
                  >
                    Iniciar solicitud de cambio de titular
                  </Button>
                </div>
              </div>
            }
            gridClassName="cop-request-rows"
            containerClassName="cop-datalist-container"
            fullHeight={true}
            pagination={true}
            pageSize={12}
            showRowsPerPage={true}
            showColumnModal={true}
            showFilters={true}
            showTotalRecords={true}
            sortConfig={sortConfig}
            onSort={(key, direction) => setSortConfig({ key, direction })}
            renderItem={(req) => {
              const cfg = getOwnerStatusConfig(req.status);
              const needsAction = req.status === 'DOCS_REJECTED';
              return (
                <article
                  key={req.requestId}
                  className={`cop-list-row ${needsAction ? 'cop-list-row--needs-action' : ''}`}
                  onClick={() =>
                    navigate(`/owner-process/requests/${req.requestId}`)
                  }
                >
                  <div className="cop-list-row__cell">
                    <span className="cop-list-row__number">
                      {req.requestNumber}
                    </span>
                    <span className="cop-list-row__sub" title={req.address}>
                      <MapPin size={11} className="cop-list-row__sub-icon" />
                      {req.address || 'Sin dirección'}
                    </span>
                  </div>

                  <div className="cop-list-row__cell">
                    <span className="cop-list-row__conn-pill">
                      <Hash size={11} />
                      {req.connectionId ?? '—'}
                    </span>
                  </div>

                  <div className="cop-list-row__cell cop-list-row__cell--wide">
                    <div className="cop-list-row__transfer">
                      <span
                        className="cop-list-row__owner-prev"
                        title={
                          req.previousClientName || req.previousClientId || '—'
                        }
                      >
                        {req.previousClientName || req.previousClientId || '—'}
                      </span>
                      <ArrowRight
                        size={13}
                        className="cop-list-row__owner-arrow"
                      />
                      <span
                        className="cop-list-row__owner-new"
                        title={req.newClientName || req.newClientId}
                      >
                        {req.newClientName || req.newClientId}
                      </span>
                    </div>
                    <span className="cop-list-row__sub" title={cfg.citizenHint}>
                      {cfg.citizenHint}
                    </span>
                  </div>

                  <div className="cop-list-row__cell">
                    <span className="cop-list-row__person-pill">
                      <UserCheck size={11} />
                      {OWNER_PERSON_TYPE_LABELS[
                        req.personType as 'NATURAL' | 'JURIDICA'
                      ] ?? req.personType}
                    </span>
                  </div>

                  <div className="cop-list-row__cell">
                    <OwnerProcessStatusBadge status={req.status} compact />
                  </div>

                  <div className="cop-list-row__cell">
                    <span className="cop-list-row__date">
                      <Calendar size={12} />
                      {formatOwnerDate(req.createdAt)}
                    </span>
                  </div>

                  <div className="cop-list-row__action">
                    <Button
                      size="xs"
                      variant="dashed"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/owner-process/requests/${req.requestId}`);
                      }}
                      leftIcon={<Eye size={13} />}
                    >
                      Ver detalle
                    </Button>
                  </div>
                </article>
              );
            }}
          />
        </div>
      </div>
    </PageLayout>
  );
};
