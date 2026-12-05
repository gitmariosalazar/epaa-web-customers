import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Eye,
  FileText,
  History,
  Info,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  BenefitDocumentResponseDto,
  BenefitRequestResponseDto,
} from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';
import {
  CustomerBenefitDocStatusBadge,
  CustomerBenefitStatusBadge,
  CustomerBenefitTypeBadge,
} from '../components/CustomerBenefitBadges';
import { CustomerBenefitDocumentPreviewModal } from '../components/CustomerBenefitDocumentPreviewModal';
import { CustomerBenefitResubmitModal } from '../components/CustomerBenefitResubmitModal';
import {
  CUSTOMER_BENEFIT_TYPE_CONFIG,
  formatBenefitDate,
  formatBenefitFileSize,
  formatBenefitOnlyDate,
  getCustomerBenefitStatusConfig,
} from '../config/customerBenefitConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/CustomerBenefitProcess.css';

export const CustomerBenefitRequestDetailPage: React.FC = () => {
  const { requestId = '' } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { getRequestDetailUseCase } = useCustomerBenefitProcessContext();

  const [request, setRequest] = useState<BenefitRequestResponseDto | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] =
    useState<BenefitDocumentResponseDto | null>(null);
  const [resubmitOpen, setResubmitOpen] = useState(false);

  const refresh = useCallback(async () => {
    if (!requestId) return;
    setIsLoading(true);
    setError(null);
    try {
      const detail = await getRequestDetailUseCase.execute(requestId);
      setRequest(detail);
    } catch (err: unknown) {
      setError(
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo cargar el detalle de su solicitud de beneficio.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [requestId, getRequestDetailUseCase]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const currentStepOrder = useMemo(() => {
    if (!request?.stepper?.length) return 0;
    return (
      request.stepper.find((st) => st.statusCode === request.status)
        ?.stepOrder ?? 0
    );
  }, [request]);

  if (isLoading) {
    return (
      <PageLayout>
        <div className="cbp-page">
          <div className="cbp-empty-box">
            <CircularProgress />
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error || !request) {
    return (
      <PageLayout>
        <div className="cbp-page">
          <div className="cbp-alert cbp-alert--danger">
            <div className="cbp-alert__content">
              <AlertTriangle size={18} />
              <span>{error || 'Solicitud de beneficio no encontrada.'}</span>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/benefit-process/list')}
            leftIcon={<ArrowLeft size={14} />}
          >
            Volver a mis solicitudes
          </Button>
        </div>
      </PageLayout>
    );
  }

  const statusCfg = getCustomerBenefitStatusConfig(request.status);
  const typeCfg = CUSTOMER_BENEFIT_TYPE_CONFIG[request.benefitType];
  const canResubmit = request.status === 'DOCS_REJECTED';
  const rejectedCount = request.documents.filter(
    (d) => d.status.toUpperCase() === 'RECHAZADO',
  ).length;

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
              Volver
            </Button>
            <div className="cbp-header__icon">
              <Award size={22} />
            </div>
            <div>
              <h1 className="cbp-header__title">{request.requestNumber}</h1>
              <p className="cbp-header__subtitle">
                {typeCfg.label} · Acometida{' '}
                <strong>{request.connectionId ?? '—'}</strong> · Enviada{' '}
                {formatBenefitDate(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="cbp-header__actions">
            <CustomerBenefitTypeBadge type={request.benefitType} />
            <CustomerBenefitStatusBadge status={request.status} />
            <Button
              size="sm"
              variant="outline"
              onClick={() => void refresh()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
          </div>
        </header>

        {/* Banner contextual */}
        {canResubmit ? (
          <div className="cbp-alert cbp-alert--danger">
            <div className="cbp-alert__content">
              <AlertTriangle size={20} />
              <div>
                <strong>
                  Acción requerida: {rejectedCount} documento(s) observado(s)
                </strong>
                <div>{request.rejectionReason || statusCfg.citizenHint}</div>
              </div>
            </div>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setResubmitOpen(true)}
              leftIcon={<Upload size={14} />}
            >
              Subir documentos corregidos
            </Button>
          </div>
        ) : request.status === 'SUMINISTRO_ACTIVO' ? (
          <div className="cbp-alert cbp-alert--success">
            <div className="cbp-alert__content">
              <ShieldCheck size={20} />
              <div>
                <strong>{statusCfg.citizenHint}</strong>
                {request.appliedBenefit && (
                  <div>
                    Vigencia desde:{' '}
                    {formatBenefitOnlyDate(request.appliedBenefit.startDate)}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="cbp-alert cbp-alert--info">
            <div className="cbp-alert__content">
              <Info size={18} />
              <span>{statusCfg.citizenHint}</span>
            </div>
          </div>
        )}

        {/* Stepper */}
        {request.stepper.length > 0 && (
          <section className="cbp-card">
            <div className="cbp-card__body">
              <div className="cbp-stepper">
                {request.stepper.map((st) => {
                  const isCurrent = st.statusCode === request.status;
                  const isRejected =
                    st.statusCode === 'DOCS_REJECTED' && isCurrent;
                  const isDone =
                    !isCurrent &&
                    currentStepOrder > 0 &&
                    st.stepOrder < currentStepOrder &&
                    st.statusCode !== 'DOCS_REJECTED' &&
                    st.statusCode !== 'ANULADA';
                  return (
                    <div
                      key={st.statusCode}
                      className={`cbp-step ${
                        isRejected
                          ? 'is-rejected'
                          : isCurrent
                            ? 'is-current'
                            : isDone
                              ? 'is-done'
                              : ''
                      }`}
                    >
                      <span className="cbp-step__num">{st.stepOrder}</span>
                      <span>{st.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <div className="cbp-detail-layout">
          <div className="cbp-stack">
            <section className="cbp-card">
              <div className="cbp-card__header">
                <div className="cbp-card__header-left">
                  <Award size={16} />
                  <h2 className="cbp-card__title">Detalles de Mi Trámite</h2>
                </div>
              </div>
              <div className="cbp-card__body">
                <div className="cbp-info-grid">
                  <div className="cbp-info-item">
                    <span className="cbp-info-item__label">Acometida</span>
                    <span className="cbp-info-item__value">
                      {request.connectionId ?? '—'}
                    </span>
                  </div>
                  <div className="cbp-info-item">
                    <span className="cbp-info-item__label">Modalidad</span>
                    <span className="cbp-info-item__value">{typeCfg.label}</span>
                  </div>
                  <div className="cbp-info-item">
                    <span className="cbp-info-item__label">Clave Catastral</span>
                    <span className="cbp-info-item__value">
                      {request.cadastralKey ?? '—'}
                    </span>
                  </div>
                  <div className="cbp-info-item">
                    <span className="cbp-info-item__label">Dirección</span>
                    <span className="cbp-info-item__value">
                      {request.address || '—'}
                    </span>
                  </div>
                  {request.benefitType === 'DISCAPACIDAD' && (
                    <>
                      <div className="cbp-info-item">
                        <span className="cbp-info-item__label">
                          Carnet CONADIS / MSP
                        </span>
                        <span className="cbp-info-item__value">
                          {request.conadisCard ?? '—'}
                        </span>
                      </div>
                      <div className="cbp-info-item">
                        <span className="cbp-info-item__label">
                          Porcentaje Discapacidad
                        </span>
                        <span className="cbp-info-item__value">
                          {request.disabilityPercentage !== null
                            ? `${request.disabilityPercentage}%`
                            : '—'}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Documentos */}
            <section className="cbp-card">
              <div className="cbp-card__header">
                <div className="cbp-card__header-left">
                  <FileText size={16} />
                  <h2 className="cbp-card__title">
                    Mis Documentos ({request.documents.length})
                  </h2>
                </div>
                {canResubmit && rejectedCount > 0 && (
                  <Button
                    size="xs"
                    variant="primary"
                    onClick={() => setResubmitOpen(true)}
                    leftIcon={<Upload size={13} />}
                  >
                    Corregir rechazados ({rejectedCount})
                  </Button>
                )}
              </div>
              <div className="cbp-card__body">
                {request.documents.length === 0 ? (
                  <div className="cbp-empty-box">Sin documentos adjuntos.</div>
                ) : (
                  <div className="cbp-doc-list">
                    {request.documents.map((doc) => (
                      <div key={doc.documentId} className="cbp-doc-row">
                        <div className="cbp-doc-row__info">
                          <div className="cbp-doc-row__title">
                            <span>{doc.documentTypeName}</span>
                            <CustomerBenefitDocStatusBadge status={doc.status} />
                          </div>
                          <span className="cbp-doc-row__sub">
                            {doc.originalName} ·{' '}
                            {formatBenefitFileSize(doc.fileSizeBytes)}
                          </span>
                          {doc.rejectionReason && (
                            <span className="cbp-doc-row__reason">
                              Observación: {doc.rejectionReason}
                            </span>
                          )}
                        </div>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setPreviewDoc(doc)}
                          leftIcon={<Eye size={13} />}
                        >
                          Ver
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className="cbp-stack">
            <section className="cbp-card">
              <div className="cbp-card__header">
                <div className="cbp-card__header-left">
                  <History size={16} />
                  <h2 className="cbp-card__title">
                    Seguimiento ({request.statusHistory.length})
                  </h2>
                </div>
              </div>
              <div className="cbp-card__body">
                {request.statusHistory.length === 0 ? (
                  <div className="cbp-empty-box">Sin eventos registrados.</div>
                ) : (
                  <div className="cbp-timeline">
                    {request.statusHistory.map((item) => (
                      <div key={item.historyId} className="cbp-timeline-item">
                        <span className="cbp-timeline-item__top">
                          {item.newStatus}
                        </span>
                        {item.comment && (
                          <span className="cbp-timeline-item__comment">
                            {item.comment}
                          </span>
                        )}
                        <span className="cbp-timeline-item__date">
                          {formatBenefitDate(item.changedAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>

        <CustomerBenefitDocumentPreviewModal
          document={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />

        <CustomerBenefitResubmitModal
          isOpen={resubmitOpen}
          onClose={() => setResubmitOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          onSuccess={() => void refresh()}
        />
      </div>
    </PageLayout>
  );
};
