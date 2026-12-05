import React, { useCallback, useEffect, useMemo, useState } from 'react';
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

  return (
    <PageLayout>
      <div className="csp-page">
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

            {isLoading || customerIdentity.isLoading ? (
              <div className="csp-empty-box">
                <CircularProgress />
              </div>
            ) : error ? (
              <div className="csp-alert csp-alert--danger">
                <div className="csp-alert__content">
                  <AlertTriangle size={16} />
                  <span>{error}</span>
                </div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="csp-empty-box">
                Aún no tiene solicitudes de suspensión registradas.
              </div>
            ) : (
              <div className="csp-request-grid">
                {filtered.map((item) => {
                  const cfg = getCustomerSuspensionStatusConfig(item.status);
                  return (
                    <div
                      key={item.requestId}
                      className="csp-request-card"
                      onClick={() =>
                        navigate(
                          `/suspension-process/requests/${item.requestId}`,
                        )
                      }
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.5rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <strong style={{ fontSize: '0.92rem' }}>
                          <Hash size={13} style={{ verticalAlign: 'middle' }} />{' '}
                          {item.requestNumber}
                        </strong>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          <CustomerSuspensionTypeBadge
                            type={item.suspensionType}
                          />
                          <CustomerSuspensionStatusBadge status={item.status} />
                        </div>
                      </div>

                      <div style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
                        Acometida: <strong>{item.connectionId ?? '—'}</strong>
                      </div>

                      {item.reason && (
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {item.reason}
                        </div>
                      )}

                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-secondary)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px solid var(--border-color)',
                          paddingTop: '0.5rem',
                        }}
                      >
                        <span>
                          <Calendar
                            size={12}
                            style={{ verticalAlign: 'middle' }}
                          />{' '}
                          {formatSuspensionDate(item.createdAt)}
                        </span>
                        <span style={{ fontWeight: 700, color: cfg.color }}>
                          Ver seguimiento →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
