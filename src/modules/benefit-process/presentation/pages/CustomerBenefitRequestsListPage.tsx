import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  DataList,
  type Column,
} from '@/shared/presentation/components/Table/DataList';
import {
  ArrowUpDown,
  Award,
  Calendar,
  Eye,
  FilePlus2,
  Hash,
  Heart,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import type {
  BenefitRequestResponseDto,
  BenefitType,
} from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';
import {
  CustomerBenefitStatusBadge,
  CustomerBenefitTypeBadge,
} from '../components/CustomerBenefitBadges';
import {
  formatBenefitDate,
  getCustomerBenefitStatusConfig,
} from '../config/customerBenefitConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/CustomerBenefitProcess.css';
import '../styles/CustomerBenefitRequestsListPage.css';

export const CustomerBenefitRequestsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialParam = searchParams.get('type')?.toUpperCase();
  const initialType: BenefitType | '' =
    initialParam === 'TERCERA_EDAD' || initialParam === 'DISCAPACIDAD'
      ? initialParam
      : '';

  const { listMyRequestsUseCase } = useCustomerBenefitProcessContext();
  const [benefitType, setBenefitType] = useState<BenefitType | ''>(initialType);
  const [items, setItems] = useState<BenefitRequestResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{
    key: keyof BenefitRequestResponseDto | string;
    direction: 'asc' | 'desc';
  } | null>({ key: 'createdAt', direction: 'desc' });

  useEffect(() => {
    setBenefitType(initialType);
  }, [initialType]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listMyRequestsUseCase.execute({
        benefitType: benefitType || undefined,
        limit: 50,
        offset: 0,
      });
      setItems(res.items);
    } catch (err: unknown) {
      setError(
        extractBenefitProcessErrorMessage(
          err,
          'No se pudieron cargar sus solicitudes de beneficios.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [listMyRequestsUseCase, benefitType]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleSort = (key: keyof BenefitRequestResponseDto) => {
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

  const columns = useMemo<Column<BenefitRequestResponseDto>[]>(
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
        id: 'benefitType',
        header: 'Beneficio',
        accessor: 'benefitType',
        sortable: true,
        sortKey: 'benefitType',
        filterValueGetter: (item) =>
          `${item.benefitType} ${item.conadisCard ?? ''}`,
      },
      {
        id: 'status',
        header: 'Estado',
        accessor: (item) => getCustomerBenefitStatusConfig(item.status).label,
        sortable: true,
        sortKey: 'status',
        filterValueGetter: (item) =>
          getCustomerBenefitStatusConfig(item.status).label,
      },
      {
        id: 'createdAt',
        header: 'Fecha',
        accessor: (item) => formatBenefitDate(item.createdAt),
        sortable: true,
        sortKey: 'createdAt',
        filterValueGetter: (item) => formatBenefitDate(item.createdAt),
      },
    ],
    [],
  );

  return (
    <PageLayout>
      <div className="cbp-page cbp-page--list">
        <header className="cbp-header">
          <div className="cbp-header__left">
            <div className="cbp-header__icon">
              <Heart size={22} />
            </div>
            <div>
              <h1 className="cbp-header__title">
                Mis Solicitudes de Beneficios Sociales
              </h1>
              <p className="cbp-header__subtitle">
                Seguimiento de trámites de Tercera Edad (65+) y Personas con
                Discapacidad
              </p>
            </div>
          </div>

          <div className="cbp-header__actions">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/benefit-process/history')}
              leftIcon={<Award size={14} />}
            >
              Mis Beneficios Activos
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                navigate(
                  benefitType
                    ? `/benefit-process/new?type=${benefitType}`
                    : '/benefit-process/new',
                )
              }
              leftIcon={<FilePlus2 size={14} />}
            >
              Solicitar Beneficio
            </Button>
          </div>
        </header>

        <section className="cbp-card">
          <div
            className="cbp-card__body"
            style={{
              display: 'flex',
              gap: '0.6rem',
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <select
              className="cbp-select"
              style={{ maxWidth: 260 }}
              value={benefitType}
              onChange={(e) =>
                setBenefitType(e.target.value as BenefitType | '')
              }
            >
              <option value="">Todos los beneficios</option>
              <option value="TERCERA_EDAD">Tercera Edad (Adulto Mayor)</option>
              <option value="DISCAPACIDAD">Personas con Discapacidad</option>
            </select>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadData()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
          </div>
        </section>

        {error && (
          <div className="cbp-alert cbp-alert--danger">
            <div className="cbp-alert__content">{error}</div>
          </div>
        )}

        <div className="cbp-list-board">
          {!isLoading && sortedItems.length > 0 && (
            <div className="cbp-list-head" role="row">
              <button
                type="button"
                className={`cbp-list-head__btn ${sortConfig?.key === 'requestNumber' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('requestNumber')}
              >
                <span>Solicitud</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cbp-list-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cbp-list-head__btn ${sortConfig?.key === 'benefitType' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('benefitType')}
              >
                <span>Modalidad / CONADIS</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cbp-list-head__btn ${sortConfig?.key === 'status' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('status')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`cbp-list-head__btn ${sortConfig?.key === 'createdAt' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('createdAt')}
              >
                <span>Fecha</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="cbp-list-head__action">Acción</span>
            </div>
          )}

          <DataList<BenefitRequestResponseDto>
            data={isLoading ? [] : sortedItems}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <div className="cbp-empty-box">
                Aún no ha enviado solicitudes de beneficio social.
              </div>
            }
            gridClassName="cbp-request-rows"
            containerClassName="cbp-datalist-container"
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
                className="cbp-list-row"
                onClick={() =>
                  navigate(`/benefit-process/requests/${item.requestId}`)
                }
              >
                <div className="cbp-list-row__cell">
                  <span className="cbp-list-row__number">
                    {item.requestNumber}
                  </span>
                  <span className="cbp-list-row__sub" title={item.address}>
                    <MapPin size={11} className="cbp-list-row__sub-icon" />
                    {item.address || 'Sin dirección'}
                  </span>
                </div>

                <div className="cbp-list-row__cell">
                  <span className="cbp-list-row__conn-pill">
                    <Hash size={11} />
                    {item.connectionId ?? '—'}
                  </span>
                </div>

                <div className="cbp-list-row__cell">
                  <CustomerBenefitTypeBadge type={item.benefitType} />
                  <span className="cbp-list-row__sub">
                    {item.benefitType === 'DISCAPACIDAD'
                      ? `${item.conadisCard ?? '—'}${
                          item.disabilityPercentage !== null
                            ? ` · ${item.disabilityPercentage}%`
                            : ''
                        }`
                      : 'Adulto Mayor (65+)'}
                  </span>
                </div>

                <div className="cbp-list-row__cell">
                  <CustomerBenefitStatusBadge status={item.status} />
                </div>

                <div className="cbp-list-row__cell">
                  <span className="cbp-list-row__date">
                    <Calendar size={12} />
                    {formatBenefitDate(item.createdAt)}
                  </span>
                </div>

                <div className="cbp-list-row__action">
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/benefit-process/requests/${item.requestId}`);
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
