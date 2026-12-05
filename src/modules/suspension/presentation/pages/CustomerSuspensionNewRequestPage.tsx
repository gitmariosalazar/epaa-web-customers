import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Droplets,
  MapPin,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import type {
  CustomerOwnedConnectionForSuspensionDto,
  SubmitSuspensionResponseDto,
  SuspensionRequirementResponseDto,
  SuspensionType,
} from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import {
  CUSTOMER_SUSPENSION_TYPE_CONFIG,
  INITIAL_MANDATORY_SUSPENSION_DOC_CODES,
} from '../config/customerSuspensionConfig';
import { CustomerSuspensionTypeBadge } from '../components/CustomerSuspensionBadges';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/CustomerSuspensionProcess.css';

type WizardStep = 1 | 2 | 3 | 4;

export const CustomerSuspensionNewRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    customerIdentity,
    listMyOwnedConnectionsUseCase,
    getRequirementsUseCase,
    submitRequestUseCase,
  } = useCustomerSuspensionProcessContext();

  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: Mis propias acometidas (cero búsqueda de terceros)
  const [ownedConnections, setOwnedConnections] = useState<
    CustomerOwnedConnectionForSuspensionDto[]
  >([]);
  const [loadingConnections, setLoadingConnections] = useState(true);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);
  const [localFilter, setLocalFilter] = useState('');
  const [selectedConnection, setSelectedConnection] =
    useState<CustomerOwnedConnectionForSuspensionDto | null>(null);

  // Step 2: Modalidad y motivo
  const [suspensionType, setSuspensionType] =
    useState<SuspensionType>('TEMPORAL');
  const [reason, setReason] = useState('');
  const [observation, setObservation] = useState('');

  // Step 3: Requisitos
  const [requirements, setRequirements] = useState<
    SuspensionRequirementResponseDto[]
  >([]);
  const [loadingReqs, setLoadingReqs] = useState(false);
  const [filesByCode, setFilesByCode] = useState<Record<string, File>>({});

  // Step 4: Submit
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] =
    useState<SubmitSuspensionResponseDto | null>(null);

  const loadOwnedConnections = useCallback(async () => {
    const clientId = customerIdentity.clientId.trim();
    if (!clientId) {
      setOwnedConnections([]);
      setSelectedConnection(null);
      setLoadingConnections(false);
      return;
    }
    setLoadingConnections(true);
    setConnectionsError(null);
    try {
      const list = await listMyOwnedConnectionsUseCase.execute(clientId);
      setOwnedConnections(list);
      setSelectedConnection((prev) => {
        if (prev) {
          const match = list.find((c) => c.connectionId === prev.connectionId);
          if (match) return match;
        }
        return list.length === 1 ? list[0] : null;
      });
    } catch (err: unknown) {
      setOwnedConnections([]);
      setConnectionsError(
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudieron cargar sus acometidas registradas.',
        ),
      );
    } finally {
      setLoadingConnections(false);
    }
  }, [customerIdentity.clientId, listMyOwnedConnectionsUseCase]);

  useEffect(() => {
    if (!customerIdentity.isLoading) {
      void loadOwnedConnections();
    }
  }, [customerIdentity.isLoading, loadOwnedConnections]);

  useEffect(() => {
    let cancelled = false;
    setLoadingReqs(true);
    getRequirementsUseCase
      .execute()
      .then((list) => {
        if (!cancelled) {
          // Excluimos evidencia de campo (ID 9) y comprobante de tasa $25.00 (ID 25),
          // que se sube únicamente después de autorizar la solicitud y emitir la orden de pago.
          setRequirements(
            list.filter(
              (r) =>
                r.documentTypeCode !== 'EVIDENCIA_SUSPENSION' &&
                r.documentTypeCode !== 'COMPROBANTE_TASA_SUSPENSION',
            ),
          );
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          MessageToastCustom(
            'error',
            extractSuspensionProcessErrorMessage(
              err,
              'No se pudieron cargar los requisitos oficiales.',
            ),
            'Error',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingReqs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [getRequirementsUseCase]);

  const filteredConnections = useMemo(() => {
    const q = localFilter.trim().toLowerCase();
    if (!q) return ownedConnections;
    return ownedConnections.filter((conn) =>
      [
        conn.connectionId,
        conn.cadastralKey,
        conn.meterNumber ?? '',
        conn.address ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [ownedConnections, localFilter]);

  const isSelectedAlreadyDefinitive =
    selectedConnection?.stateId === 15 || selectedConnection?.stateId === 5;
  const isSelectedAlreadyTemporal = selectedConnection?.stateId === 3;

  useEffect(() => {
    if (isSelectedAlreadyTemporal && !isSelectedAlreadyDefinitive) {
      setSuspensionType('DEFINITIVA');
    }
  }, [isSelectedAlreadyTemporal, isSelectedAlreadyDefinitive]);

  const uploadedEntries = useMemo(
    () =>
      Object.entries(filesByCode).map(([code, file]) => ({
        documentTypeCode: code,
        file,
      })),
    [filesByCode],
  );

  const missingInitialMandatory = useMemo(
    () =>
      requirements.filter(
        (req) =>
          INITIAL_MANDATORY_SUSPENSION_DOC_CODES.includes(
            req.documentTypeCode,
          ) && !filesByCode[req.documentTypeCode],
      ),
    [requirements, filesByCode],
  );

  const allInitialMandatoryUploaded =
    requirements.length > 0 && missingInitialMandatory.length === 0;

  const handleSelectFile = (
    req: SuspensionRequirementResponseDto,
    file: File | null,
  ) => {
    if (file && req.maxSizeMb > 0 && file.size > req.maxSizeMb * 1024 * 1024) {
      MessageToastCustom(
        'warning',
        `El archivo "${file.name}" supera el límite de ${req.maxSizeMb} MB.`,
        'Tamaño excedido',
      );
      return;
    }
    setFilesByCode((prev) => {
      const next = { ...prev };
      if (file) next[req.documentTypeCode] = file;
      else delete next[req.documentTypeCode];
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!selectedConnection || !allInitialMandatoryUploaded) return;
    setIsSubmitting(true);
    try {
      const res = await submitRequestUseCase.execute({
        connectionId: selectedConnection.connectionId,
        suspensionType,
        reason: reason.trim(),
        personType: customerIdentity.personType,
        address: selectedConnection.address || undefined,
        cadastralKey: selectedConnection.cadastralKey || undefined,
        observation: observation.trim() || undefined,
        files: uploadedEntries.map((e) => e.file),
        documentTypeCodes: uploadedEntries.map((e) => e.documentTypeCode),
      });
      setCreatedResult(res);
      MessageToastCustom(
        'success',
        `¡Solicitud ${res.requestNumber} enviada! Le notificaremos conforme avance la revisión.`,
        'Solicitud enviada',
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo enviar su solicitud de suspensión.',
        ),
        'Error al enviar',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdResult) {
    return (
      <PageLayout>
        <div className="csp-page">
          <section className="csp-card">
            <div className="csp-card__body csp-stack">
              <div className="csp-alert csp-alert--success">
                <div className="csp-alert__content">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>
                      ¡Solicitud {createdResult.requestNumber} enviada con éxito!
                    </strong>{' '}
                    Adjuntó <strong>{createdResult.linkedDocumentsCount}</strong>{' '}
                    documento(s). Un analista verificará su expediente.
                  </div>
                </div>
              </div>
              <div className="csp-info-grid">
                <div className="csp-info-item">
                  <span className="csp-info-item__label">N° Solicitud</span>
                  <span className="csp-info-item__value">
                    {createdResult.requestNumber}
                  </span>
                </div>
                <div className="csp-info-item">
                  <span className="csp-info-item__label">Acometida</span>
                  <span className="csp-info-item__value">
                    {createdResult.connectionId}
                  </span>
                </div>
                <div className="csp-info-item">
                  <span className="csp-info-item__label">Modalidad</span>
                  <span className="csp-info-item__value">
                    <CustomerSuspensionTypeBadge
                      type={createdResult.suspensionType}
                    />
                  </span>
                </div>
              </div>
              <div className="csp-header__actions">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    navigate(
                      `/suspension-process/requests/${createdResult.requestId}`,
                    )
                  }
                >
                  Ver seguimiento
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate('/suspension-process/list')}
                >
                  Ir a mis solicitudes
                </Button>
              </div>
            </div>
          </section>
        </div>
      </PageLayout>
    );
  }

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
              <h1 className="csp-header__title">
                Solicitar Suspensión del Servicio
              </h1>
              <p className="csp-header__subtitle">
                Seleccione una de sus acometidas e indique si solicita suspensión
                temporal o definitiva
              </p>
            </div>
          </div>
        </header>

        <div className="csp-wizard-steps">
          {[
            { num: 1 as WizardStep, label: '1. Elegir Mi Acometida' },
            { num: 2 as WizardStep, label: '2. Modalidad y Motivo' },
            { num: 3 as WizardStep, label: '3. Subir Requisitos' },
            { num: 4 as WizardStep, label: '4. Confirmar y Enviar' },
          ].map((s) => (
            <div
              key={s.num}
              className={`csp-wizard-step ${
                step === s.num ? 'is-active' : step > s.num ? 'is-done' : ''
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <section className="csp-card">
            <div className="csp-card__header">
              <div className="csp-card__header-left">
                <Droplets size={16} />
                <h2 className="csp-card__title">
                  Paso 1: Seleccionar una de Mis Acometidas (
                  {ownedConnections.length})
                </h2>
              </div>
              <Button
                size="xs"
                variant="outline"
                onClick={() => void loadOwnedConnections()}
                leftIcon={<RefreshCw size={13} />}
              >
                Actualizar
              </Button>
            </div>
            <div className="csp-card__body csp-stack">
              {ownedConnections.length > 1 && (
                <Input
                  label="Filtrar entre mis acometidas"
                  size="small"
                  leftIcon={<Search size={14} />}
                  value={localFilter}
                  onChange={(e) => setLocalFilter(e.target.value)}
                  placeholder="Buscar por código, clave catastral, medidor o dirección..."
                />
              )}

              {loadingConnections || customerIdentity.isLoading ? (
                <div className="csp-empty-box">
                  <CircularProgress />
                </div>
              ) : connectionsError ? (
                <div className="csp-alert csp-alert--danger">
                  <div className="csp-alert__content">
                    <AlertTriangle size={16} />
                    <span>{connectionsError}</span>
                  </div>
                </div>
              ) : ownedConnections.length === 0 ? (
                <div className="csp-empty-box">
                  No tiene acometidas registradas a su nombre (
                  <strong>{customerIdentity.clientId}</strong>).
                </div>
              ) : (
                <div className="csp-owned-grid">
                  {filteredConnections.map((conn) => {
                    const isSelected =
                      selectedConnection?.connectionId === conn.connectionId;
                    const alreadyFinal =
                      conn.stateId === 15 || conn.stateId === 5;
                    return (
                      <button
                        key={conn.connectionId}
                        type="button"
                        disabled={alreadyFinal}
                        className={`csp-owned-card ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedConnection(conn)}
                      >
                        <div className="csp-owned-card__head">
                          <span className="csp-owned-card__title">
                            {isSelected && (
                              <CheckCircle2 size={16} color="#dc2626" />
                            )}
                            Acometida {conn.connectionId}
                          </span>
                          {conn.status && (
                            <span className="csp-pill csp-pill--neutral">
                              {conn.status}
                            </span>
                          )}
                        </div>
                        <div className="csp-owned-card__meta">
                          <span>
                            <strong>Catastral:</strong> {conn.cadastralKey}
                          </span>
                          <span>
                            <strong>Medidor:</strong>{' '}
                            {conn.meterNumber ?? 'Sin medidor'}
                          </span>
                          <span>
                            <strong>Sector / Cta:</strong> {conn.sector ?? '—'}{' '}
                            / {conn.account ?? '—'}
                          </span>
                          <span>
                            <strong>Tarifa:</strong> {conn.rateName ?? '—'}
                          </span>
                        </div>
                        {conn.address && (
                          <div
                            style={{
                              fontSize: '0.75rem',
                              color: 'var(--text-secondary)',
                              display: 'flex',
                              gap: '0.3rem',
                            }}
                          >
                            <MapPin size={13} style={{ flexShrink: 0 }} />
                            <span>{conn.address}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="csp-modal-footer csp-modal-footer--end">
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!selectedConnection || isSelectedAlreadyDefinitive}
                  onClick={() => setStep(2)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Continuar al Paso 2
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2 */}
        {step === 2 && selectedConnection && (
          <section className="csp-card">
            <div className="csp-card__header">
              <div className="csp-card__header-left">
                <XCircle size={16} />
                <h2 className="csp-card__title">
                  Paso 2: Elegir Modalidad (Temporal o Definitiva) y Motivo
                </h2>
              </div>
            </div>
            <div className="csp-card__body csp-stack">
              <div className="csp-modality-grid">
                {(['TEMPORAL', 'DEFINITIVA'] as const).map((typeKey) => {
                  const cfg = CUSTOMER_SUSPENSION_TYPE_CONFIG[typeKey];
                  const disabled =
                    typeKey === 'TEMPORAL' && isSelectedAlreadyTemporal;
                  const selected = suspensionType === typeKey;
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      disabled={disabled}
                      className={`csp-modality-card ${
                        typeKey === 'TEMPORAL' ? 'is-temporal' : 'is-definitiva'
                      } ${selected ? 'is-selected' : ''}`}
                      onClick={() => setSuspensionType(typeKey)}
                    >
                      <div className="csp-modality-card__title">
                        <span>{cfg.label}</span>
                        {selected && <CheckCircle2 size={16} color={cfg.color} />}
                      </div>
                      <span className="csp-modality-card__desc">
                        {cfg.summary}
                      </span>
                      <ul className="csp-modality-card__bullets">
                        <li>{cfg.billingRule}</li>
                        <li>{cfg.readingRule}</li>
                      </ul>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="csp-field-label">
                  Motivo de la suspensión (obligatorio, mín. 5 caracteres) *
                </label>
                <textarea
                  className="csp-textarea"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    suspensionType === 'TEMPORAL'
                      ? 'Ej. Viaje al exterior y casa desocupada por 6 meses...'
                      : 'Ej. Demolición del inmueble / retiro definitivo del medidor...'
                  }
                />
              </div>

              <div>
                <label className="csp-field-label">
                  Observaciones adicionales (opcional)
                </label>
                <textarea
                  className="csp-textarea"
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Horario sugerido para visita de cuadrilla, referencias del predio..."
                />
              </div>

              <div className="csp-modal-footer">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStep(1)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Paso anterior
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={reason.trim().length < 5}
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Continuar a requisitos
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <section className="csp-card">
            <div className="csp-card__header">
              <div className="csp-card__header-left">
                <Upload size={16} />
                <h2 className="csp-card__title">
                  Paso 3: Adjuntar Requisitos del Trámite
                </h2>
              </div>
              <span
                className={`csp-pill ${
                  allInitialMandatoryUploaded
                    ? 'csp-pill--success'
                    : 'csp-pill--warn'
                }`}
              >
                Adjuntados: {uploadedEntries.length} / {requirements.length}
              </span>
            </div>
            <div className="csp-card__body csp-stack">
              <div className="csp-alert csp-alert--info">
                <div className="csp-alert__content">
                  <ShieldCheck size={16} />
                  <span>
                    Adjunte los <strong>3 requisitos obligatorios iniciales</strong>.
                    Una vez que EPAA valide su expediente y emita la orden de pago
                    (<strong>$25.00</strong>), se habilitará el botón para subir
                    su comprobante de pago.
                  </span>
                </div>
              </div>

              {!loadingReqs && missingInitialMandatory.length > 0 && (
                <div className="csp-alert csp-alert--warning">
                  <div className="csp-alert__content">
                    <AlertTriangle size={16} />
                    <span>
                      Debe adjuntar los documentos obligatorios para ingresar:{' '}
                      <strong>
                        {missingInitialMandatory
                          .map((r) => r.documentTypeName)
                          .join(', ')}
                      </strong>
                      .
                    </span>
                  </div>
                </div>
              )}

              {loadingReqs ? (
                <div className="csp-empty-box">Cargando requisitos...</div>
              ) : (
                requirements.map((req) => {
                  const chosen = filesByCode[req.documentTypeCode];
                  const isInitialRequired =
                    INITIAL_MANDATORY_SUSPENSION_DOC_CODES.includes(
                      req.documentTypeCode,
                    );
                  return (
                    <div key={req.requirementId} className="csp-resubmit-card">
                      <div className="csp-doc-row__title">
                        <span>
                          {req.order}. {req.documentTypeName}
                        </span>
                        {chosen ? (
                          <span className="csp-pill csp-pill--success">
                            Cargado
                          </span>
                        ) : isInitialRequired ? (
                          <span className="csp-pill csp-pill--danger">
                            Obligatorio
                          </span>
                        ) : (
                          <span className="csp-pill csp-pill--warn">
                            Opcional ahora / Pago $25.00
                          </span>
                        )}
                        {req.cost > 0 && (
                          <span className="csp-pill csp-pill--warn">
                            ${req.cost.toFixed(2)} USD
                          </span>
                        )}
                      </div>
                      <span className="csp-doc-row__sub">
                        {req.description}
                        {req.note ? ` · ${req.note}` : ''} · Formatos:{' '}
                        {req.allowedExtensions.join(', ').toUpperCase()} (máx.{' '}
                        {req.maxSizeMb} MB)
                      </span>
                      <div className="csp-search-row">
                        <label className="csp-file-drop">
                          <Upload size={14} />
                          <span>
                            {chosen
                              ? `Listo: ${chosen.name} (${(chosen.size / 1024).toFixed(1)} KB)`
                              : 'Seleccionar archivo desde su dispositivo'}
                          </span>
                          <input
                            type="file"
                            accept={req.allowedExtensions
                              .map((ext) => `.${ext}`)
                              .join(',')}
                            onChange={(e) =>
                              handleSelectFile(req, e.target.files?.[0] ?? null)
                            }
                          />
                        </label>
                        {chosen && (
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => handleSelectFile(req, null)}
                          >
                            Quitar
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              <div className="csp-modal-footer">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStep(2)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Paso anterior
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!allInitialMandatoryUploaded}
                  onClick={() => setStep(4)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Revisar resumen
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 4 */}
        {step === 4 && selectedConnection && (
          <section className="csp-card">
            <div className="csp-card__header">
              <div className="csp-card__header-left">
                <ShieldCheck size={16} />
                <h2 className="csp-card__title">
                  Paso 4: Confirmar y Enviar Solicitud de Suspensión
                </h2>
              </div>
            </div>
            <div className="csp-card__body csp-stack">
              <div className="csp-info-grid">
                <div className="csp-info-item">
                  <span className="csp-info-item__label">Acometida</span>
                  <span className="csp-info-item__value">
                    {selectedConnection.connectionId}
                  </span>
                </div>
                <div className="csp-info-item">
                  <span className="csp-info-item__label">Titular</span>
                  <span className="csp-info-item__value">
                    {customerIdentity.fullName || customerIdentity.clientId}
                  </span>
                </div>
                <div className="csp-info-item">
                  <span className="csp-info-item__label">Modalidad</span>
                  <span className="csp-info-item__value">
                    <CustomerSuspensionTypeBadge type={suspensionType} />
                  </span>
                </div>
                <div className="csp-info-item">
                  <span className="csp-info-item__label">Documentos</span>
                  <span className="csp-info-item__value">
                    {uploadedEntries.length} archivo(s)
                  </span>
                </div>
              </div>

              <div className="csp-resubmit-card">
                <span className="csp-info-item__label">Motivo</span>
                <span style={{ fontSize: '0.86rem' }}>{reason.trim()}</span>
              </div>

              <div className="csp-modal-footer">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setStep(3)}
                  leftIcon={<ArrowLeft size={14} />}
                >
                  Volver a requisitos
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  isLoading={isSubmitting}
                  onClick={() => void handleSubmit()}
                  leftIcon={<Send size={14} />}
                >
                  Enviar solicitud
                </Button>
              </div>
            </div>
          </section>
        )}
      </div>
    </PageLayout>
  );
};
