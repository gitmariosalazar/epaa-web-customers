import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  Calendar,
  FilePlus2,
  Hash,
  History,
  MapPin,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import type { OwnerChangeStatus } from '../../domain/dto/owner-process.dto';
import { useMyOwnerRequestsViewModel } from '../hooks/useMyOwnerRequestsViewModel';
import { OwnerProcessStatusBadge } from '../components/OwnerProcessStatusBadge';
import {
  formatOwnerDate,
  getOwnerStatusConfig,
} from '../config/ownerProcessConfig';
import '../styles/CustomerOwnerProcess.css';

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

  return (
    <PageLayout>
      <div className="cop-page">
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

        {/* Resultados */}
        {isLoading ? (
          <div className="cop-empty-box">
            <CircularProgress />
          </div>
        ) : error ? (
          <div className="cop-alert cop-alert--danger">
            <div className="cop-alert__content">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          </div>
        ) : items.length === 0 ? (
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
        ) : (
          <section className="cop-request-grid">
            {items.map((req) => {
              const cfg = getOwnerStatusConfig(req.status);
              const needsAction = req.status === 'DOCS_REJECTED';
              return (
                <article
                  key={req.requestId}
                  className={`cop-request-card ${needsAction ? 'needs-action' : ''}`}
                  onClick={() =>
                    navigate(`/owner-process/requests/${req.requestId}`)
                  }
                >
                  <div className="cop-request-card__top">
                    <span className="cop-request-card__number">
                      {req.requestNumber}
                    </span>
                    <OwnerProcessStatusBadge status={req.status} compact />
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: '0.78rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {cfg.citizenHint}
                  </p>

                  <div className="cop-request-card__meta">
                    <span>
                      <Hash size={12} /> Acometida:{' '}
                      <strong>{req.connectionId ?? '—'}</strong>
                    </span>
                    <span>
                      <Calendar size={12} /> {formatOwnerDate(req.createdAt)}
                    </span>
                  </div>

                  <div className="cop-request-card__meta">
                    <span>
                      <MapPin size={12} /> {req.address || 'Sin dirección'}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </PageLayout>
  );
};
