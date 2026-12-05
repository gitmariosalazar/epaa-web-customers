import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { ArrowLeft, Award, RefreshCw } from 'lucide-react';
import type { BenefitRecordResponseDto } from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';
import { CustomerBenefitTypeBadge } from '../components/CustomerBenefitBadges';
import { formatBenefitOnlyDate } from '../config/customerBenefitConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/CustomerBenefitProcess.css';

export const CustomerBenefitHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { getMyBenefitRecordsUseCase } = useCustomerBenefitProcessContext();

  const [records, setRecords] = useState<BenefitRecordResponseDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getMyBenefitRecordsUseCase.execute();
      setRecords(res.items);
    } catch (err: unknown) {
      setError(
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo cargar su historial de beneficios sociales.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [getMyBenefitRecordsUseCase]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <PageLayout>
      <div className="cbp-page">
        <header className="cbp-header">
          <div className="cbp-header__left">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/benefit-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Mis Solicitudes
            </Button>
            <div className="cbp-header__icon">
              <Award size={22} />
            </div>
            <div>
              <h1 className="cbp-header__title">
                Mis Beneficios Activos e Históricos
              </h1>
              <p className="cbp-header__subtitle">
                Subsidios de Tercera Edad y Discapacidad registrados en sus
                acometidas
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadData()}
            leftIcon={<RefreshCw size={14} />}
          >
            Actualizar
          </Button>
        </header>

        {error && (
          <div className="cbp-alert cbp-alert--danger">
            <div className="cbp-alert__content">{error}</div>
          </div>
        )}

        <section className="cbp-card">
          <div className="cbp-card__body">
            {isLoading ? (
              <div className="cbp-empty-box">
                <CircularProgress />
              </div>
            ) : records.length === 0 ? (
              <div className="cbp-empty-box">
                No registra beneficios activos o históricos hasta el momento.
              </div>
            ) : (
              <div className="cbp-timeline">
                {records.map((rec) => {
                  const isActive = rec.status.toUpperCase() === 'ACTIVO';
                  return (
                    <div
                      key={rec.benefitId}
                      className="cbp-timeline-item"
                      style={{
                        borderLeftColor: isActive ? '#059669' : '#94a3b8',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <strong>Acometida {rec.connectionId}</strong>
                        <CustomerBenefitTypeBadge type={rec.benefitTypeCode} />
                        <span
                          className="cbp-pill"
                          style={
                            isActive
                              ? {
                                  color: '#059669',
                                  backgroundColor: 'rgba(5,150,105,0.16)',
                                }
                              : {
                                  color: '#dc2626',
                                  backgroundColor: 'rgba(220,38,38,0.14)',
                                }
                          }
                        >
                          {rec.status}
                        </span>
                      </div>
                      <span className="cbp-timeline-item__comment">
                        {rec.benefitTypeName}
                        {rec.resolutionNumber
                          ? ` · Trámite/Resolución: ${rec.resolutionNumber}`
                          : ''}
                      </span>
                      {rec.benefitTypeCode === 'DISCAPACIDAD' && (
                        <span className="cbp-timeline-item__comment">
                          Carnet CONADIS/MSP: {rec.conadisCard ?? '—'} · Grado:{' '}
                          {rec.disabilityPercentage !== null
                            ? `${rec.disabilityPercentage}%`
                            : '—'}
                        </span>
                      )}
                      <span className="cbp-timeline-item__date">
                        Vigencia desde: {formatBenefitOnlyDate(rec.startDate)}
                        {rec.expirationDate
                          ? ` · Vencimiento: ${formatBenefitOnlyDate(rec.expirationDate)}`
                          : ' · Vitalicio'}
                        {rec.endDate
                          ? ` · Finalizado: ${formatBenefitOnlyDate(rec.endDate)}`
                          : ''}
                      </span>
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
