import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { Award, Eye, FilePlus2, Heart, RefreshCw } from 'lucide-react';
import type {
  BenefitRequestResponseDto,
  BenefitType,
} from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';
import {
  CustomerBenefitStatusBadge,
  CustomerBenefitTypeBadge,
} from '../components/CustomerBenefitBadges';
import { formatBenefitDate } from '../config/customerBenefitConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/CustomerBenefitProcess.css';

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

  return (
    <PageLayout>
      <div className="cbp-page">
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
            style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}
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

        <section className="cbp-card">
          <div className="cbp-card__body" style={{ padding: 0 }}>
            {isLoading ? (
              <div className="cbp-empty-box">
                <CircularProgress />
              </div>
            ) : items.length === 0 ? (
              <div className="cbp-empty-box">
                Aún no ha enviado solicitudes de beneficio social.
              </div>
            ) : (
              <div className="cbp-table-wrap">
                <table className="cbp-table">
                  <thead>
                    <tr>
                      <th>N° Solicitud</th>
                      <th>Beneficio</th>
                      <th>Acometida</th>
                      <th>Estado</th>
                      <th>Fecha</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.requestId}>
                        <td>
                          <strong>{item.requestNumber}</strong>
                        </td>
                        <td>
                          <CustomerBenefitTypeBadge type={item.benefitType} />
                        </td>
                        <td>{item.connectionId ?? '—'}</td>
                        <td>
                          <CustomerBenefitStatusBadge status={item.status} />
                        </td>
                        <td>{formatBenefitDate(item.createdAt)}</td>
                        <td>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() =>
                              navigate(
                                `/benefit-process/requests/${item.requestId}`,
                              )
                            }
                            leftIcon={<Eye size={13} />}
                          >
                            Ver detalle
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
