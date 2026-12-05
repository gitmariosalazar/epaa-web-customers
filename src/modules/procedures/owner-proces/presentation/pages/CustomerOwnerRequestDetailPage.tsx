import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CreditCard,
  Eye,
  FileText,
  History,
  Info,
  RefreshCw,
  ShieldCheck,
  Upload,
  Users,
} from 'lucide-react';
import type { OwnerDocumentResponseDto } from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerRequestDetailViewModel } from '../hooks/useCustomerOwnerRequestDetailViewModel';
import {
  OwnerDocumentStatusBadge,
  OwnerProcessStatusBadge,
} from '../components/OwnerProcessStatusBadge';
import { CustomerDocumentPreviewModal } from '../components/CustomerDocumentPreviewModal';
import { CustomerDocumentResubmitModal } from '../components/CustomerDocumentResubmitModal';
import { CustomerPaymentReceiptUploadModal } from '../components/CustomerPaymentReceiptUploadModal';
import {
  extractAdditionalDataString,
  formatFileSize,
  formatOwnerDate,
  getOwnerStatusConfig,
  OWNER_PERSON_TYPE_LABELS,
} from '../config/ownerProcessConfig';
import '../styles/CustomerOwnerProcess.css';

export const CustomerOwnerRequestDetailPage: React.FC = () => {
  const { requestId = '' } = useParams<{ requestId: string }>();
  const navigate = useNavigate();

  const { request, isLoading, error, refresh } =
    useCustomerOwnerRequestDetailViewModel(requestId);

  const [previewDoc, setPreviewDoc] = useState<OwnerDocumentResponseDto | null>(
    null,
  );
  const [resubmitOpen, setResubmitOpen] = useState(false);
  const [paymentUploadOpen, setPaymentUploadOpen] = useState(false);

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
        <div className="cop-page">
          <div className="cop-empty-box">
            <CircularProgress />
          </div>
        </div>
      </PageLayout>
    );
  }

  if (error || !request) {
    return (
      <PageLayout>
        <div className="cop-page">
          <div className="cop-alert cop-alert--danger">
            <div className="cop-alert__content">
              <AlertTriangle size={18} />
              <span>{error || 'No se encontró la solicitud solicitada.'}</span>
            </div>
          </div>
          <div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver a mis solicitudes
            </Button>
          </div>
        </div>
      </PageLayout>
    );
  }

  const statusCfg = getOwnerStatusConfig(request.status);
  const canResubmit = request.status === 'DOCS_REJECTED';
  const rejectedCount = request.documents.filter(
    (d) => d.status.toUpperCase() === 'RECHAZADO',
  ).length;

  const cutoffReadingVal = extractAdditionalDataString(
    request.additionalData,
    'lectura_corte',
  );
  const supportDocVal = extractAdditionalDataString(
    request.additionalData,
    'documento_respaldo',
  );
  const paymentRefVal = extractAdditionalDataString(
    request.additionalData,
    'referencia_pago',
  );
  const activePaymentReceipt =
    request.documents.find(
      (d) => d.documentTypeCode.toUpperCase() === 'COMPROBANTE_PAGO',
    ) ?? null;
  const paymentReceiptStatus = (
    activePaymentReceipt?.status ?? ''
  ).toUpperCase();
  const isPaymentPending = request.status === 'PAGO_PENDIENTE';
  const canUploadPaymentReceipt =
    isPaymentPending && paymentReceiptStatus !== 'APROBADO';

  return (
    <PageLayout>
      <div className="cop-page">
        <header className="cop-header">
          <div className="cop-header__left">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="cop-header__icon">
              <Users size={22} />
            </div>
            <div>
              <h1 className="cop-header__title">{request.requestNumber}</h1>
              <p className="cop-header__subtitle">
                Cambio de Propietario · Acometida{' '}
                <strong>{request.connectionId ?? '—'}</strong> · Enviada{' '}
                {formatOwnerDate(request.createdAt)}
              </p>
            </div>
          </div>

          <div className="cop-header__actions">
            <OwnerProcessStatusBadge status={request.status} />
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

        {/* Banner contextual de estado para el ciudadano */}
        {canResubmit ? (
          <div className="cop-alert cop-alert--danger">
            <div className="cop-alert__content">
              <AlertTriangle size={20} />
              <div>
                <strong>
                  Acción requerida: {rejectedCount} documento(s) observado(s)
                </strong>
                <div>
                  {request.rejectionReason || statusCfg.citizenHint}
                </div>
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
            className={`cop-alert ${
              paymentReceiptStatus === 'RECHAZADO'
                ? 'cop-alert--danger'
                : activePaymentReceipt
                  ? 'cop-alert--info'
                  : 'cop-alert--warning'
            }`}
          >
            <div className="cop-alert__content">
              <CreditCard size={20} />
              <div>
                {paymentReceiptStatus === 'RECHAZADO' ? (
                  <>
                    <strong>
                      Comprobante de pago rechazado — Acción requerida
                    </strong>
                    <div>
                      {activePaymentReceipt?.rejectionReason ||
                        'Su comprobante anterior fue rechazado. Por favor suba un nuevo comprobante legible.'}
                    </div>
                  </>
                ) : activePaymentReceipt ? (
                  <>
                    <strong>Comprobante de pago enviado para verificación</strong>
                    <div>
                      Archivo adjunto: <code>{activePaymentReceipt.originalName}</code>
                      {paymentRefVal ? ` · Ref: ${paymentRefVal}` : ''}. Nuestro
                      equipo de recaudación validará su pago y le notificará.
                    </div>
                  </>
                ) : (
                  <>
                    <strong>
                      Orden de pago emitida — Suba su comprobante de pago
                    </strong>
                    <div>
                      Realice el pago del formulario de cambio de titular y
                      adjunte aquí su comprobante (PDF o foto) para que
                      recaudación lo valide.
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="cop-header__actions">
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
          <div className="cop-alert cop-alert--success">
            <div className="cop-alert__content">
              <ShieldCheck size={20} />
              <span>{statusCfg.citizenHint}</span>
            </div>
          </div>
        ) : (
          <div className="cop-alert cop-alert--info">
            <div className="cop-alert__content">
              <Info size={18} />
              <span>{statusCfg.citizenHint}</span>
            </div>
          </div>
        )}

        {/* Stepper visual */}
        {request.stepper.length > 0 && (
          <section className="cop-card">
            <div className="cop-card__body">
              <div className="cop-stepper">
                {request.stepper.map((step) => {
                  const isCurrent = step.statusCode === request.status;
                  const isRejectedStep =
                    step.statusCode === 'DOCS_REJECTED' && isCurrent;
                  const isDone =
                    !isCurrent &&
                    currentStepOrder > 0 &&
                    step.stepOrder < currentStepOrder &&
                    step.statusCode !== 'DOCS_REJECTED' &&
                    step.statusCode !== 'ANULADA';

                  return (
                    <div
                      key={step.statusCode}
                      className={`cop-step ${
                        isRejectedStep
                          ? 'is-rejected'
                          : isCurrent
                            ? 'is-current'
                            : isDone
                              ? 'is-done'
                              : ''
                      }`}
                    >
                      <span className="cop-step__num">{step.stepOrder}</span>
                      <span className="cop-step__label">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <div className="cop-detail-layout">
          <div className="cop-stack">
            {/* Datos de la transferencia */}
            <section className="cop-card">
              <div className="cop-card__header">
                <div className="cop-card__header-left">
                  <Users size={16} />
                  <h2 className="cop-card__title">Datos del Trámite</h2>
                </div>
                <span className="cop-pill cop-pill--neutral">
                  {OWNER_PERSON_TYPE_LABELS[
                    request.personType as 'NATURAL' | 'JURIDICA'
                  ] ?? request.personType}
                </span>
              </div>
              <div className="cop-card__body cop-stack">
                <div className="cop-owners-compare">
                  <div className="cop-owner-box">
                    <span className="cop-owner-box__tag">Titular anterior</span>
                    <span className="cop-owner-box__name">
                      {request.previousClientName ||
                        request.previousClientId ||
                        '—'}
                    </span>
                    <span className="cop-owner-box__id">
                      ID: {request.previousClientId || '—'}
                    </span>
                  </div>
                  <ArrowRight size={20} />
                  <div className="cop-owner-box cop-owner-box--new">
                    <span className="cop-owner-box__tag">Nuevo titular</span>
                    <span className="cop-owner-box__name">
                      {request.newClientName || request.newClientId}
                    </span>
                    <span className="cop-owner-box__id">
                      ID: {request.newClientId}
                    </span>
                  </div>
                </div>

                <div className="cop-info-grid">
                  <div className="cop-info-item">
                    <span className="cop-info-item__label">Acometida</span>
                    <span className="cop-info-item__value">
                      {request.connectionId ?? '—'}
                    </span>
                  </div>
                  <div className="cop-info-item">
                    <span className="cop-info-item__label">Clave catastral</span>
                    <span className="cop-info-item__value">
                      {request.cadastralKey ?? '—'}
                    </span>
                  </div>
                  <div className="cop-info-item">
                    <span className="cop-info-item__label">Dirección</span>
                    <span className="cop-info-item__value">
                      {request.address || '—'}
                    </span>
                  </div>
                  {cutoffReadingVal && (
                    <div className="cop-info-item">
                      <span className="cop-info-item__label">
                        Lectura de corte
                      </span>
                      <span className="cop-info-item__value">
                        {cutoffReadingVal} m³
                      </span>
                    </div>
                  )}
                  {supportDocVal && (
                    <div className="cop-info-item">
                      <span className="cop-info-item__label">
                        Referencia legal
                      </span>
                      <span className="cop-info-item__value">
                        {supportDocVal}
                      </span>
                    </div>
                  )}
                  {paymentRefVal && (
                    <div className="cop-info-item">
                      <span className="cop-info-item__label">
                        Referencia de pago
                      </span>
                      <span className="cop-info-item__value">
                        {paymentRefVal}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Documentos enviados */}
            <section className="cop-card">
              <div className="cop-card__header">
                <div className="cop-card__header-left">
                  <FileText size={16} />
                  <h2 className="cop-card__title">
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
              <div className="cop-card__body">
                {request.documents.length === 0 ? (
                  <div className="cop-empty-box">
                    No existen documentos adjuntos.
                  </div>
                ) : (
                  <div className="cop-doc-list">
                    {request.documents.map((doc) => (
                      <div key={doc.documentId} className="cop-doc-row">
                        <div className="cop-doc-row__info">
                          <div className="cop-doc-row__title">
                            <span>{doc.documentTypeName}</span>
                            <OwnerDocumentStatusBadge status={doc.status} />
                            {doc.replacedDocumentId && (
                              <span className="cop-pill cop-pill--neutral">
                                Corregido
                              </span>
                            )}
                          </div>
                          <span className="cop-doc-row__sub">
                            {doc.originalName} ·{' '}
                            {formatFileSize(doc.fileSizeBytes)} · Subido{' '}
                            {formatOwnerDate(doc.createdAt)}
                          </span>
                          {doc.rejectionReason && (
                            <span className="cop-doc-row__reason">
                              Motivo de rechazo: {doc.rejectionReason}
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

          {/* Historial de Estados */}
          <aside className="cop-card">
            <div className="cop-card__header">
              <div className="cop-card__header-left">
                <History size={16} />
                <h2 className="cop-card__title">
                  Seguimiento ({request.statusHistory.length})
                </h2>
              </div>
            </div>
            <div className="cop-card__body">
              {request.statusHistory.length === 0 ? (
                <div className="cop-empty-box">Sin movimientos aún.</div>
              ) : (
                <div className="cop-timeline">
                  {request.statusHistory.map((item) => (
                    <div key={item.historyId} className="cop-timeline-item">
                      <span className="cop-timeline-item__top">
                        {getOwnerStatusConfig(item.newStatus).label}
                      </span>
                      {item.comment && (
                        <span className="cop-timeline-item__comment">
                          {item.comment}
                        </span>
                      )}
                      <span className="cop-timeline-item__date">
                        {formatOwnerDate(item.changedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>

        <CustomerDocumentPreviewModal
          isOpen={previewDoc !== null}
          onClose={() => setPreviewDoc(null)}
          document={previewDoc}
        />

        <CustomerDocumentResubmitModal
          isOpen={resubmitOpen}
          onClose={() => setResubmitOpen(false)}
          requestId={request.requestId}
          requestNumber={request.requestNumber}
          documents={request.documents}
          onSuccess={() => void refresh()}
        />

        <CustomerPaymentReceiptUploadModal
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
