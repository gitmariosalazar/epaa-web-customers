import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Eye,
  FileText,
  History,
  Info,
  RefreshCw,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  SuspensionDocumentResponseDto,
  SuspensionRequestResponseDto,
} from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import {
  CustomerSuspensionDocStatusBadge,
  CustomerSuspensionStatusBadge,
  CustomerSuspensionTypeBadge,
} from '../components/CustomerSuspensionBadges';
import { CustomerSuspensionDocumentPreviewModal } from '../components/CustomerSuspensionDocumentPreviewModal';
import { CustomerSuspensionDocumentResubmitModal } from '../components/CustomerSuspensionDocumentResubmitModal';
import { CustomerSuspensionPaymentReceiptModal } from '../components/CustomerSuspensionPaymentReceiptModal';
import {
  CUSTOMER_SUSPENSION_TYPE_CONFIG,
  extractAdditionalDataString,
  findActivePaymentOrderReceipt,
  formatFileSize,
  formatSuspensionDate,
  getCustomerSuspensionStatusConfig,
} from '../config/customerSuspensionConfig';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/CustomerSuspensionProcess.css';

export const CustomerSuspensionRequestDetailPage: React.FC = () => {
  const { requestId = '' } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { getRequestDetailUseCase } = useCustomerSuspensionProcessContext();

  const [request, setRequest] = useState<SuspensionRequestResponseDto | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] =
    useState<SuspensionDocumentResponseDto | null>(null);
  const [resubmitOpen, setResubmitOpen] = useState(false);
  const [paymentUploadOpen, setPaymentUploadOpen] = useState(false);

  const refresh = useCallback(async () => {
    if (!requestId) return;
    setIsLoading(true);
    setError(null);
    try {
      const detail = await getRequestDetailUseCase.execute(requestId);
      setRequest(detail);
    } catch (err: unknown) {
      setError(
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo cargar el detalle de su solicitud.',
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
    const match = request.stepper.find(
      (st) => st.statusCode === request.status,
    );
    return match?.stepOrder ?? 0;
  }, [request]);

  if (isLoading) {
    return (
      <PageLayout>
        <div className="csp-page">
          <div className="csp-empty-box">
            <CircularProgress />
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error || !request) {
    return (
      <PageLayout>
        <div className="csp-page">
          <div className="csp-alert csp-alert--danger">
            <div className="csp-alert__content">
              <AlertTriangle size={18} />
              <span>{error || 'No se encontró la solicitud.'}</span>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate('/suspension-process/list')}
            leftIcon={<ArrowLeft size={14} />}
          >
            Volver a mis solicitudes
          </Button>
        </div>
      </PageLayout>
    );
  }

  const statusCfg = getCustomerSuspensionStatusConfig(request.status);
  const typeCfg = CUSTOMER_SUSPENSION_TYPE_CONFIG[request.suspensionType];
  const canResubmit = request.status === 'DOCS_REJECTED';
  const rejectedCount = request.documents.filter(
    (d) => d.status.toUpperCase() === 'RECHAZADO',
  ).length;

  const paymentOrderRefVal = extractAdditionalDataString(
    request.additionalData,
    'orden_pago_referencia',
  );
  const paymentRefVal = extractAdditionalDataString(
    request.additionalData,
    'referencia_pago',
  );
  const sealNumberVal = extractAdditionalDataString(
    request.additionalData,
    'numero_sello',
  );
  const cutoffReadingVal = extractAdditionalDataString(
    request.additionalData,
    'lectura_corte',
  );
  const workOrderCodeVal = extractAdditionalDataString(
    request.additionalData,
    'orden_trabajo_codigo',
  );
  const workOrderTypeVal = extractAdditionalDataString(
    request.additionalData,
    'orden_trabajo_tipo',
  );
  const scheduledCutDateVal = extractAdditionalDataString(
    request.additionalData,
    'fecha_programada_corte',
  );

  const activePaymentReceipt = findActivePaymentOrderReceipt(
    request.documents,
    request.additionalData,
  );
  const paymentReceiptStatus = (
    activePaymentReceipt?.status ?? ''
  ).toUpperCase();
  const isPaymentPending = request.status === 'PAGO_PENDIENTE';
  const canUploadPaymentReceipt =
    isPaymentPending && paymentReceiptStatus !== 'APROBADO';

  return (
    <PageLayout>
      <div className="csp-page">
        <header className="csp-header">
          <div className="csp-header__left">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/suspension-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="csp-header__icon">
              <XCircle size={22} />
            </div>
            <div>
              <h1 className="csp-header__title">{request.requestNumber}</h1>
              <p className="csp-header__subtitle">
                Suspensión de Servicio · Acometida{' '}
                <strong>{request.connectionId ?? '—'}</strong> · Enviada{' '}
                {formatSuspensionDate(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="csp-header__actions">
            <CustomerSuspensionTypeBadge type={request.suspensionType} />
            <CustomerSuspensionStatusBadge status={request.status} />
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
          <div className="csp-alert csp-alert--danger">
            <div className="csp-alert__content">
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
        ) : isPaymentPending ? (
          <div
            className={`csp-alert ${
              paymentReceiptStatus === 'RECHAZADO'
                ? 'csp-alert--danger'
                : activePaymentReceipt
                  ? 'csp-alert--info'
                  : 'csp-alert--warning'
            }`}
          >
            <div className="csp-alert__content">
              <CreditCard size={20} />
              <div>
                {paymentReceiptStatus === 'RECHAZADO' ? (
                  <>
                    <strong>
                      Comprobante de tasa ($25.00) rechazado — Acción requerida
                    </strong>
                    <div>
                      {activePaymentReceipt?.rejectionReason ||
                        'Por favor suba un nuevo comprobante claro y legible.'}
                    </div>
                  </>
                ) : activePaymentReceipt ? (
                  <>
                    <strong>Comprobante de pago enviado para verificación</strong>
                    <div>
                      Archivo: <code>{activePaymentReceipt.originalName}</code>
                      {paymentRefVal ? ` · Ref: ${paymentRefVal}` : ''}.
                      Recaudación validará su pago y le notificará.
                    </div>
                  </>
                ) : (
                  <>
                    <strong>
                      Orden de pago emitida ($25.00) — Suba su comprobante de
                      pago
                    </strong>
                    <div>
                      {paymentOrderRefVal
                        ? `Orden de pago #${paymentOrderRefVal}. `
                        : ''}
                      Cancele la tasa administrativa de suspensión ($25.00) y
                      adjunte aquí su comprobante (PDF o foto) para que
                      recaudación lo valide.
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="csp-header__actions">
              {activePaymentReceipt && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPreviewDoc(activePaymentReceipt)}
                  leftIcon={<Eye size={14} />}
                >
                  Ver comprobante
                </Button>
              )}
              {canUploadPaymentReceipt && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => setPaymentUploadOpen(true)}
                  leftIcon={<Upload size={14} />}
                >
                  {paymentReceiptStatus === 'RECHAZADO'
                    ? 'Subir nuevo comprobante'
                    : activePaymentReceipt
                      ? 'Reemplazar comprobante'
                      : 'Subir comprobante de pago'}
                </Button>
              )}
            </div>
          </div>
        ) : request.status === 'SUMINISTRO_ACTIVO' ? (
          <div className="csp-alert csp-alert--success">
            <div className="csp-alert__content">
              <ShieldCheck size={20} />
              <span>{statusCfg.citizenHint}</span>
            </div>
          </div>
        ) : (
          <div className="csp-alert csp-alert--info">
            <div className="csp-alert__content">
              <Info size={18} />
              <span>{statusCfg.citizenHint}</span>
            </div>
          </div>
        )}

        {/* Stepper */}
        {request.stepper.length > 0 && (
          <section className="csp-card">
            <div className="csp-card__body">
              <div className="csp-stepper">
                {request.stepper.map((st) => {
                  const isCurrent = st.statusCode === request.status;
                  const isRejectedStep =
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
                      className={`csp-step ${
                        isRejectedStep
                          ? 'is-rejected'
                          : isCurrent
                            ? 'is-current'
                            : isDone
                              ? 'is-done'
                              : ''
                      }`}
                    >
                      <span className="csp-step__num">{st.stepOrder}</span>
                      <span>{st.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <div className="csp-detail-layout">
          <div className="csp-stack">
            <section className="csp-card">
              <div className="csp-card__header">
                <div className="csp-card__header-left">
                  <XCircle size={16} />
                  <h2 className="csp-card__title">Detalles de Mi Trámite</h2>
                </div>
              </div>
              <div className="csp-card__body csp-stack">
                <div className="csp-info-grid">
                  <div className="csp-info-item">
                    <span className="csp-info-item__label">Acometida</span>
                    <span className="csp-info-item__value">
                      {request.connectionId ?? '—'}
                    </span>
                  </div>
                  <div className="csp-info-item">
                    <span className="csp-info-item__label">Modalidad</span>
                    <span className="csp-info-item__value">
                      {typeCfg.label}
                    </span>
                  </div>
                  <div className="csp-info-item">
                    <span className="csp-info-item__label">Clave catastral</span>
                    <span className="csp-info-item__value">
                      {request.cadastralKey ?? '—'}
                    </span>
                  </div>
                  <div className="csp-info-item">
                    <span className="csp-info-item__label">Dirección</span>
                    <span className="csp-info-item__value">
                      {request.address || '—'}
                    </span>
                  </div>
                  {paymentOrderRefVal && (
                    <div className="csp-info-item">
                      <span className="csp-info-item__label">
                        N° Orden de Pago
                      </span>
                      <span className="csp-info-item__value">
                        {paymentOrderRefVal}
                      </span>
                    </div>
                  )}
                  {paymentRefVal && (
                    <div className="csp-info-item">
                      <span className="csp-info-item__label">
                        Referencia de pago
                      </span>
                      <span className="csp-info-item__value">
                        {paymentRefVal}
                      </span>
                    </div>
                  )}
                  {sealNumberVal && (
                    <div className="csp-info-item">
                      <span className="csp-info-item__label">N° Precinto / Sello</span>
                      <span className="csp-info-item__value">
                        {sealNumberVal}
                      </span>
                    </div>
                  )}
                  {cutoffReadingVal && (
                    <div className="csp-info-item">
                      <span className="csp-info-item__label">Lectura de corte</span>
                      <span className="csp-info-item__value">
                        {cutoffReadingVal} m³
                      </span>
                    </div>
                  )}
                  {workOrderCodeVal && (
                    <div className="csp-info-item">
                      <span className="csp-info-item__label">
                        N° Orden de Trabajo (OT)
                      </span>
                      <span className="csp-info-item__value">
                        {workOrderCodeVal}
                        {workOrderTypeVal ? ` · ${workOrderTypeVal}` : ''}
                      </span>
                    </div>
                  )}
                  {scheduledCutDateVal && (
                    <div className="csp-info-item">
                      <span className="csp-info-item__label">
                        Fecha programada de corte
                      </span>
                      <span className="csp-info-item__value">
                        {scheduledCutDateVal}
                      </span>
                    </div>
                  )}
                </div>

                {request.reason && (
                  <div className="csp-resubmit-card">
                    <span className="csp-info-item__label">Motivo</span>
                    <span style={{ fontSize: '0.86rem' }}>{request.reason}</span>
                  </div>
                )}
              </div>
            </section>

            {/* Documentos */}
            <section className="csp-card">
              <div className="csp-card__header">
                <div className="csp-card__header-left">
                  <FileText size={16} />
                  <h2 className="csp-card__title">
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
              <div className="csp-card__body">
                {request.documents.length === 0 ? (
                  <div className="csp-empty-box">Sin documentos adjuntos.</div>
                ) : (
                  <div className="csp-doc-list">
                    {request.documents.map((doc) => (
                      <div key={doc.documentId} className="csp-doc-row">
                        <div className="csp-doc-row__info">
                          <div className="csp-doc-row__title">
                            <span>{doc.documentTypeName}</span>
                            <CustomerSuspensionDocStatusBadge
                              status={doc.status}
                            />
                          </div>
                          <span className="csp-doc-row__sub">
                            {doc.originalName} ·{' '}
                            {formatFileSize(doc.fileSizeBytes)} ·{' '}
                            {formatSuspensionDate(doc.createdAt)}
                          </span>
                          {doc.rejectionReason && (
                            <span className="csp-doc-row__reason">
                              Motivo rechazo: {doc.rejectionReason}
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

          <aside className="csp-card">
            <div className="csp-card__header">
              <div className="csp-card__header-left">
                <History size={16} />
                <h2 className="csp-card__title">
                  Seguimiento ({request.statusHistory.length})
                </h2>
              </div>
            </div>
            <div className="csp-card__body">
              {request.statusHistory.length === 0 ? (
                <div className="csp-empty-box">Sin movimientos aún.</div>
              ) : (
                <div className="csp-timeline">
                  {request.statusHistory.map((item) => (
                    <div key={item.historyId} className="csp-timeline-item">
                      <span className="csp-timeline-item__top">
                        {getCustomerSuspensionStatusConfig(item.newStatus).label}
                      </span>
                      {item.comment && (
                        <span className="csp-timeline-item__comment">
                          {item.comment}
                        </span>
                      )}
                      <span className="csp-timeline-item__date">
                        {formatSuspensionDate(item.changedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>

        <CustomerSuspensionDocumentPreviewModal
          isOpen={previewDoc !== null}
          onClose={() => setPreviewDoc(null)}
          document={previewDoc}
        />

        <CustomerSuspensionDocumentResubmitModal
          isOpen={resubmitOpen}
          onClose={() => setResubmitOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          onSuccess={() => void refresh()}
        />

        <CustomerSuspensionPaymentReceiptModal
          isOpen={paymentUploadOpen}
          onClose={() => setPaymentUploadOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          existingReceipt={activePaymentReceipt}
          defaultPaymentReference={paymentRefVal ?? ''}
          onSuccess={() => void refresh()}
        />
      </div>
    </PageLayout>
  );
};
