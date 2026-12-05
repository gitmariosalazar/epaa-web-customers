import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Droplets,
  FileText,
  Gauge,
  IdCard,
  MapPin,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  CustomerOwnedConnectionDto,
  OwnerPersonType,
  OwnerRequirementResponseDto,
  SubmitOwnerChangeResponseDto,
} from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { OWNER_PERSON_TYPE_LABELS } from '../config/ownerProcessConfig';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import '../styles/CustomerOwnerProcess.css';

type WizardStep = 1 | 2 | 3 | 4;

export const CustomerOwnerNewRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    customerIdentity,
    listMyOwnedConnectionsUseCase,
    getRequirementsUseCase,
    submitRequestUseCase,
  } = useCustomerOwnerProcessContext();

  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: Mis acometidas registradas a mi nombre (sin búsqueda de terceros)
  const [ownedConnections, setOwnedConnections] = useState<
    CustomerOwnedConnectionDto[]
  >([]);
  const [loadingConnections, setLoadingConnections] = useState(true);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);
  const [localFilter, setLocalFilter] = useState('');
  const [selectedConnection, setSelectedConnection] =
    useState<CustomerOwnedConnectionDto | null>(null);

  // Step 2: Datos del nuevo titular al que se traspasa la acometida
  const [newClientId, setNewClientId] = useState('');
  const [personType, setPersonType] = useState<OwnerPersonType>('NATURAL');
  const [address, setAddress] = useState('');
  const [supportDocument, setSupportDocument] = useState('');
  const [cutoffReading, setCutoffReading] = useState('');
  const [observation, setObservation] = useState('');

  // Step 3: Requisitos dinámicos
  const [requirements, setRequirements] = useState<
    OwnerRequirementResponseDto[]
  >([]);
  const [loadingRequirements, setLoadingRequirements] = useState(false);
  const [filesByCode, setFilesByCode] = useState<Record<string, File>>({});

  // Step 4: Submit
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] =
    useState<SubmitOwnerChangeResponseDto | null>(null);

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
          const stillOwned = list.find(
            (item) => item.connectionId === prev.connectionId,
          );
          if (stillOwned) return stillOwned;
        }
        return list.length === 1 ? list[0] : null;
      });
    } catch (err: unknown) {
      setOwnedConnections([]);
      setSelectedConnection(null);
      setConnectionsError(
        extractOwnerProcessErrorMessage(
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
    setLoadingRequirements(true);
    getRequirementsUseCase
      .execute(personType)
      .then((list) => {
        if (!cancelled) setRequirements(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          MessageToastCustom(
            'error',
            extractOwnerProcessErrorMessage(
              err,
              'No se pudieron cargar los requisitos oficiales.',
            ),
            'Error cargando requisitos',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRequirements(false);
      });
    return () => {
      cancelled = true;
    };
  }, [personType, getRequirementsUseCase]);

  const filteredConnections = useMemo(() => {
    const q = localFilter.trim().toLowerCase();
    if (!q) return ownedConnections;
    return ownedConnections.filter((conn) =>
      [
        conn.connectionId,
        conn.cadastralKey,
        conn.meterNumber ?? '',
        conn.address ?? '',
        conn.rateName ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [ownedConnections, localFilter]);

  const trimmedNewClientId = newClientId.trim();
  const isSameAsCurrentOwner = Boolean(
    trimmedNewClientId &&
      customerIdentity.clientId &&
      trimmedNewClientId === customerIdentity.clientId.trim(),
  );
  const isNewClientIdValid =
    trimmedNewClientId.length >= 5 && !isSameAsCurrentOwner;

  const uploadedEntries = useMemo(() => {
    const allowedCodes = new Set(requirements.map((r) => r.documentTypeCode));
    return Object.entries(filesByCode)
      .filter(([code]) => allowedCodes.size === 0 || allowedCodes.has(code))
      .map(([code, file]) => ({
        documentTypeCode: code,
        file,
      }));
  }, [filesByCode, requirements]);

  const missingMandatoryRequirements = useMemo(
    () =>
      requirements.filter(
        (req) => req.isMandatory && !filesByCode[req.documentTypeCode],
      ),
    [requirements, filesByCode],
  );

  const allMandatoryUploaded =
    requirements.length > 0 && missingMandatoryRequirements.length === 0;

  const handleSelectFile = (
    req: OwnerRequirementResponseDto,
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
      if (file) {
        next[req.documentTypeCode] = file;
      } else {
        delete next[req.documentTypeCode];
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    if (!selectedConnection || !isNewClientIdValid) return;
    if (!allMandatoryUploaded) {
      MessageToastCustom(
        'warning',
        `Debe subir todos los documentos obligatorios antes de enviar: ${missingMandatoryRequirements.map((r) => r.documentTypeName).join(', ')}.`,
        'Documentos incompletos',
      );
      setStep(3);
      return;
    }

    const parsedReading =
      cutoffReading.trim() !== '' ? Number(cutoffReading) : null;
    if (
      parsedReading !== null &&
      (!Number.isFinite(parsedReading) || parsedReading < 0)
    ) {
      MessageToastCustom(
        'warning',
        'La lectura de corte debe ser mayor o igual a 0.',
        'Lectura inválida',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitRequestUseCase.execute({
        connectionId: selectedConnection.connectionId,
        newClientId: trimmedNewClientId,
        personType,
        address: address.trim() || undefined,
        cadastralKey: selectedConnection.cadastralKey || undefined,
        channelCode: 'WEB_CLIENTES',
        supportDocument: supportDocument.trim() || undefined,
        cutoffReading: parsedReading,
        observation: observation.trim() || undefined,
        files: uploadedEntries.map((item) => item.file),
        documentTypeCodes: uploadedEntries.map((item) => item.documentTypeCode),
      });

      setCreatedResult(res);
      MessageToastCustom(
        'success',
        `¡Solicitud ${res.requestNumber} enviada! Recibirá notificaciones conforme avance su revisión.`,
        'Solicitud enviada',
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo enviar su solicitud de cambio de propietario.',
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
        <div className="cop-page">
          <section className="cop-card">
            <div className="cop-card__body cop-stack">
              <div className="cop-alert cop-alert--success">
                <div className="cop-alert__content">
                  <CheckCircle2 size={20} />
                  <div>
                    <strong>
                      ¡Solicitud {createdResult.requestNumber} registrada con
                      éxito!
                    </strong>{' '}
                    Su expediente fue enviado a revisión documental con{' '}
                    <strong>{createdResult.linkedDocumentsCount}</strong>{' '}
                    documento(s).
                  </div>
                </div>
              </div>

              <div className="cop-info-grid">
                <div className="cop-info-item">
                  <span className="cop-info-item__label">N° de solicitud</span>
                  <span className="cop-info-item__value">
                    {createdResult.requestNumber}
                  </span>
                </div>
                <div className="cop-info-item">
                  <span className="cop-info-item__label">Acometida</span>
                  <span className="cop-info-item__value">
                    {createdResult.connectionId}
                  </span>
                </div>
                <div className="cop-info-item">
                  <span className="cop-info-item__label">Nuevo titular</span>
                  <span className="cop-info-item__value">
                    {createdResult.newClientId}
                  </span>
                </div>
                <div className="cop-info-item">
                  <span className="cop-info-item__label">Estado actual</span>
                  <span className="cop-info-item__value">
                    En Revisión Documental
                  </span>
                </div>
              </div>

              <div className="cop-modal-footer__actions">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    navigate(`/owner-process/requests/${createdResult.requestId}`)
                  }
                >
                  Ver seguimiento de mi solicitud
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate('/owner-process/list')}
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
              <h1 className="cop-header__title">
                Solicitar Cambio de Propietario
              </h1>
              <p className="cop-header__subtitle">
                Seleccione una de sus acometidas e indique los datos del nuevo
                titular al que desea traspasar el servicio
              </p>
            </div>
          </div>
        </header>

        <div className="cop-wizard-steps">
          {[
            { num: 1 as WizardStep, label: '1. Elegir Mi Acometida' },
            { num: 2 as WizardStep, label: '2. Nuevo Propietario' },
            { num: 3 as WizardStep, label: '3. Subir Requisitos' },
            { num: 4 as WizardStep, label: '4. Confirmar y Enviar' },
          ].map((s) => (
            <div
              key={s.num}
              className={`cop-wizard-step ${
                step === s.num ? 'is-active' : step > s.num ? 'is-done' : ''
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* STEP 1: Elegir únicamente entre las acometidas propias del cliente */}
        {step === 1 && (
          <section className="cop-card">
            <div className="cop-card__header">
              <div className="cop-card__header-left">
                <Droplets size={16} />
                <h2 className="cop-card__title">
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
            <div className="cop-card__body cop-stack">
              <div className="cop-owner-box">
                <span className="cop-owner-box__tag">
                  Titular actual autenticado
                </span>
                <span className="cop-owner-box__name">
                  {customerIdentity.fullName || customerIdentity.clientId}
                </span>
                <span className="cop-owner-box__id">
                  Cédula / RUC: {customerIdentity.clientId}
                  {customerIdentity.email ? ` · ${customerIdentity.email}` : ''}
                </span>
              </div>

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
                <div className="cop-empty-box">
                  <CircularProgress />
                </div>
              ) : connectionsError ? (
                <div className="cop-alert cop-alert--danger">
                  <div className="cop-alert__content">
                    <AlertTriangle size={16} />
                    <span>{connectionsError}</span>
                  </div>
                </div>
              ) : ownedConnections.length === 0 ? (
                <div className="cop-empty-box">
                  No se encontraron acometidas vigentes registradas a su nombre (
                  <strong>{customerIdentity.clientId}</strong>). Solo el
                  propietario actual puede iniciar un traspaso desde el portal
                  de clientes.
                </div>
              ) : filteredConnections.length === 0 ? (
                <div className="cop-empty-box">
                  Ninguna de sus acometidas coincide con el filtro ingresado.
                </div>
              ) : (
                <div className="cop-owned-grid">
                  {filteredConnections.map((conn) => {
                    const isSelected =
                      selectedConnection?.connectionId === conn.connectionId;
                    return (
                      <button
                        key={conn.connectionId}
                        type="button"
                        className={`cop-owned-card ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedConnection(conn)}
                      >
                        <div className="cop-owned-card__head">
                          <span className="cop-owned-card__title">
                            {isSelected && (
                              <CheckCircle2 size={16} color="#d97706" />
                            )}
                            Acometida {conn.connectionId}
                          </span>
                          {conn.status && (
                            <span className="cop-pill cop-pill--neutral">
                              {conn.status}
                            </span>
                          )}
                        </div>
                        <div className="cop-owned-card__meta">
                          <span>
                            <strong>Catastral:</strong> {conn.cadastralKey}
                          </span>
                          <span>
                            <strong>Medidor:</strong>{' '}
                            {conn.meterNumber ?? 'Sin medidor'}
                          </span>
                          <span>
                            <strong>Sector / Cta:</strong>{' '}
                            {conn.sector ?? '—'} / {conn.account ?? '—'}
                          </span>
                          <span>
                            <strong>Tarifa:</strong> {conn.rateName ?? '—'}
                          </span>
                        </div>
                        {conn.address && (
                          <div className="cop-owned-card__address">
                            <MapPin size={13} style={{ flexShrink: 0 }} />
                            <span>{conn.address}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="cop-modal-footer cop-modal-footer--end">
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!selectedConnection}
                  onClick={() => setStep(2)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Continuar al Paso 2
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2: Datos del nuevo titular y respaldo legal */}
        {step === 2 && selectedConnection && (
          <section className="cop-card">
            <div className="cop-card__header">
              <div className="cop-card__header-left">
                <UserCheck size={16} />
                <h2 className="cop-card__title">
                  Paso 2: Indicar el Nuevo Propietario y Datos de Respaldo
                </h2>
              </div>
            </div>
            <div className="cop-card__body cop-stack">
              <div className="cop-owner-box">
                <span className="cop-owner-box__tag">
                  Acometida a traspasar (titular actual: usted)
                </span>
                <span className="cop-owner-box__name">
                  Acometida {selectedConnection.connectionId} ·{' '}
                  {customerIdentity.fullName || customerIdentity.clientId}
                </span>
                <span className="cop-owner-box__id">
                  Clave catastral: {selectedConnection.cadastralKey} · Medidor:{' '}
                  {selectedConnection.meterNumber ?? 'Sin medidor'}
                </span>
              </div>

              <div className="cop-form-grid">
                <Input
                  label="Cédula o RUC del Nuevo Propietario *"
                  size="small"
                  leftIcon={<IdCard size={14} />}
                  value={newClientId}
                  onChange={(e) => setNewClientId(e.target.value)}
                  placeholder="Ej. 1003938477 o 1091234567001"
                />

                <Select
                  label="Tipo de Persona del Nuevo Titular *"
                  size="small"
                  value={personType}
                  onChange={(e) =>
                    setPersonType(e.target.value as OwnerPersonType)
                  }
                >
                  <option value="NATURAL">
                    Persona Natural (Formulario $3.00)
                  </option>
                  <option value="JURIDICA">
                    Persona Jurídica (Formulario $5.00)
                  </option>
                </Select>

                <Input
                  label="Dirección del predio (opcional)"
                  size="small"
                  leftIcon={<MapPin size={14} />}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={
                    selectedConnection.address ||
                    'Si se omite se usa la dirección de la acometida'
                  }
                />
                <Input
                  label="Referencia de escritura (opcional)"
                  size="small"
                  leftIcon={<FileText size={14} />}
                  value={supportDocument}
                  onChange={(e) => setSupportDocument(e.target.value)}
                  placeholder="Ej. Escritura Notaría 2da / Partida 4589"
                />
                <Input
                  label="Lectura actual del medidor (opcional)"
                  type="number"
                  min="0"
                  step="0.01"
                  size="small"
                  leftIcon={<Gauge size={14} />}
                  value={cutoffReading}
                  onChange={(e) => setCutoffReading(e.target.value)}
                  placeholder="Ej. 145.20"
                />
              </div>

              {isSameAsCurrentOwner && (
                <div className="cop-alert cop-alert--warning">
                  <div className="cop-alert__content">
                    <AlertTriangle size={16} />
                    <span>
                      El nuevo propietario no puede ser su misma cédula/RUC (
                      <strong>{customerIdentity.clientId}</strong>). Ingrese la
                      identificación de la persona o empresa que recibirá la
                      acometida.
                    </span>
                  </div>
                </div>
              )}

              <div className="cop-alert cop-alert--info">
                <div className="cop-alert__content">
                  <ShieldCheck size={16} />
                  <span>
                    El nuevo propietario debe encontrarse registrado previamente
                    en el padrón de clientes de EPAA. Los requisitos del Paso 3
                    se ajustan automáticamente según el tipo de persona
                    seleccionado.
                  </span>
                </div>
              </div>

              <div>
                <label className="cop-field-label">
                  Observaciones (opcional)
                </label>
                <textarea
                  className="cop-textarea"
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Ej. Venta de inmueble, cesión, donación..."
                />
              </div>

              <div className="cop-modal-footer">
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
                  disabled={!isNewClientIdValid}
                  onClick={() => setStep(3)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Continuar a requisitos
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 3: Requisitos documentales obligatorios */}
        {step === 3 && (
          <section className="cop-card">
            <div className="cop-card__header">
              <div className="cop-card__header-left">
                <Upload size={16} />
                <h2 className="cop-card__title">
                  Paso 3: Adjuntar Requisitos (
                  {OWNER_PERSON_TYPE_LABELS[personType]})
                </h2>
              </div>
              <span
                className={`cop-pill ${
                  allMandatoryUploaded ? 'cop-pill--success' : 'cop-pill--warn'
                }`}
              >
                Adjuntados: {uploadedEntries.length} / {requirements.length}
              </span>
            </div>
            <div className="cop-card__body cop-stack">
              {!loadingRequirements &&
                missingMandatoryRequirements.length > 0 && (
                  <div className="cop-alert cop-alert--warning">
                    <div className="cop-alert__content">
                      <AlertTriangle size={16} />
                      <span>
                        Debe adjuntar{' '}
                        <strong>todos los documentos obligatorios</strong> para
                        enviar su solicitud a validación. Faltan{' '}
                        <strong>{missingMandatoryRequirements.length}</strong>:{' '}
                        {missingMandatoryRequirements
                          .map((r) => r.documentTypeName)
                          .join(', ')}
                        .
                      </span>
                    </div>
                  </div>
                )}

              {!loadingRequirements && allMandatoryUploaded && (
                <div className="cop-alert cop-alert--success">
                  <div className="cop-alert__content">
                    <CheckCircle2 size={16} />
                    <span>
                      ¡Expediente completo! Todos los requisitos obligatorios
                      están cargados y listos para revisión.
                    </span>
                  </div>
                </div>
              )}

              {loadingRequirements ? (
                <div className="cop-empty-box">Cargando requisitos...</div>
              ) : (
                requirements.map((req) => {
                  const chosen = filesByCode[req.documentTypeCode];
                  return (
                    <div key={req.requirementId} className="cop-resubmit-card">
                      <div className="cop-doc-row__title">
                        <span>
                          {req.order}. {req.documentTypeName}
                        </span>
                        {chosen ? (
                          <span className="cop-pill cop-pill--success">
                            Cargado
                          </span>
                        ) : req.isMandatory ? (
                          <span className="cop-pill cop-pill--danger">
                            Obligatorio
                          </span>
                        ) : null}
                        {req.cost > 0 && (
                          <span className="cop-pill cop-pill--warn">
                            ${req.cost.toFixed(2)} USD
                          </span>
                        )}
                      </div>
                      <span className="cop-doc-row__sub">
                        {req.description}
                        {req.note ? ` · ${req.note}` : ''} · Formatos:{' '}
                        {req.allowedExtensions.join(', ').toUpperCase()} (máx.{' '}
                        {req.maxSizeMb} MB)
                      </span>
                      <div className="cop-search-row">
                        <label className="cop-file-drop">
                          <Upload size={15} />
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

              <div className="cop-modal-footer">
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
                  disabled={!allMandatoryUploaded}
                  onClick={() => setStep(4)}
                  rightIcon={<ArrowRight size={14} />}
                >
                  Revisar resumen
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* STEP 4: Confirmar y enviar */}
        {step === 4 && selectedConnection && (
          <section className="cop-card">
            <div className="cop-card__header">
              <div className="cop-card__header-left">
                <ShieldCheck size={16} />
                <h2 className="cop-card__title">
                  Paso 4: Confirmar y Enviar Solicitud de Traspaso
                </h2>
              </div>
            </div>
            <div className="cop-card__body cop-stack">
              <div className="cop-owners-compare">
                <div className="cop-owner-box">
                  <span className="cop-owner-box__tag">
                    Titular actual (usted)
                  </span>
                  <span className="cop-owner-box__name">
                    {customerIdentity.fullName || customerIdentity.clientId}
                  </span>
                  <span className="cop-owner-box__id">
                    ID: {customerIdentity.clientId} · Acometida:{' '}
                    {selectedConnection.connectionId}
                  </span>
                </div>
                <ArrowRight size={20} />
                <div className="cop-owner-box cop-owner-box--new">
                  <span className="cop-owner-box__tag">Nuevo titular</span>
                  <span className="cop-owner-box__name">
                    {trimmedNewClientId}
                  </span>
                  <span className="cop-owner-box__id">
                    Tipo: {OWNER_PERSON_TYPE_LABELS[personType]}
                  </span>
                </div>
              </div>

              <div className="cop-info-grid">
                <div className="cop-info-item">
                  <span className="cop-info-item__label">
                    Archivos adjuntos
                  </span>
                  <span className="cop-info-item__value">
                    {uploadedEntries.length} documento(s)
                  </span>
                </div>
                <div className="cop-info-item">
                  <span className="cop-info-item__label">Referencia legal</span>
                  <span className="cop-info-item__value">
                    {supportDocument.trim() || '—'}
                  </span>
                </div>
                <div className="cop-info-item">
                  <span className="cop-info-item__label">Lectura de corte</span>
                  <span className="cop-info-item__value">
                    {cutoffReading.trim() ? `${cutoffReading} m³` : '—'}
                  </span>
                </div>
              </div>

              <div className="cop-modal-footer">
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
