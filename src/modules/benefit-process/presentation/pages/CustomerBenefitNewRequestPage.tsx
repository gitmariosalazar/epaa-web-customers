import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  Accessibility,
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Droplets,
  FileText,
  Heart,
  MapPin,
  RefreshCw,
  Search,
  Send,
} from 'lucide-react';
import type {
  BenefitConnectionStatusResponseDto,
  BenefitRequirementResponseDto,
  BenefitType,
  CustomerOwnedConnectionForBenefitDto,
  SubmitBenefitResponseDto,
} from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';
import {
  CUSTOMER_BENEFIT_TYPE_CONFIG,
  formatBenefitOnlyDate,
} from '../config/customerBenefitConfig';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';
import '../styles/CustomerBenefitProcess.css';

export const CustomerBenefitNewRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialParam = searchParams.get('type')?.toUpperCase();

  const {
    customerIdentity,
    listMyOwnedConnectionsUseCase,
    getConnectionStatusUseCase,
    getRequirementsUseCase,
    submitRequestUseCase,
  } = useCustomerBenefitProcessContext();

  const [benefitType, setBenefitType] = useState<BenefitType>(
    initialParam === 'DISCAPACIDAD' ? 'DISCAPACIDAD' : 'TERCERA_EDAD',
  );
  const [ownedConnections, setOwnedConnections] = useState<
    CustomerOwnedConnectionForBenefitDto[]
  >([]);
  const [loadingConnections, setLoadingConnections] = useState(true);
  const [connectionsError, setConnectionsError] = useState<string | null>(null);
  const [localFilter, setLocalFilter] = useState('');
  const [selectedConnection, setSelectedConnection] =
    useState<CustomerOwnedConnectionForBenefitDto | null>(null);
  const [selectedStatus, setSelectedStatus] =
    useState<BenefitConnectionStatusResponseDto | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  const [conadisCard, setConadisCard] = useState('');
  const [disabilityPercentage, setDisabilityPercentage] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [observation, setObservation] = useState('');

  const [allRequirements, setAllRequirements] = useState<
    BenefitRequirementResponseDto[]
  >([]);
  const [filesByDocCode, setFilesByDocCode] = useState<Record<string, File>>(
    {},
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdResult, setCreatedResult] =
    useState<SubmitBenefitResponseDto | null>(null);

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
        extractBenefitProcessErrorMessage(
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
    if (!selectedConnection) {
      setSelectedStatus(null);
      return;
    }
    let cancelled = false;
    setLoadingStatus(true);
    getConnectionStatusUseCase
      .execute(selectedConnection.connectionId)
      .then((st) => {
        if (!cancelled) setSelectedStatus(st);
      })
      .catch(() => {
        if (!cancelled) setSelectedStatus(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingStatus(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedConnection, getConnectionStatusUseCase]);

  useEffect(() => {
    getRequirementsUseCase
      .execute()
      .then(setAllRequirements)
      .catch(() => setAllRequirements([]));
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
        conn.rateName ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [ownedConnections, localFilter]);

  const activeRequirements = useMemo(
    () => allRequirements.filter((r) => r.benefitType === benefitType),
    [allRequirements, benefitType],
  );

  const handleFileChange = (docCode: string, file: File | null) => {
    setFilesByDocCode((prev) => {
      const next = { ...prev };
      if (file) next[docCode] = file;
      else delete next[docCode];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConnection) {
      MessageToastCustom(
        'error',
        'Seleccione la acometida donde desea aplicar el beneficio.',
        'Acometida requerida',
      );
      return;
    }

    if (selectedStatus?.activeRequestNumber) {
      MessageToastCustom(
        'error',
        `Esta acometida ya tiene una solicitud de beneficio en curso (${selectedStatus.activeRequestNumber}).`,
        'Solicitud en curso',
      );
      return;
    }

    const missing = activeRequirements.filter(
      (r) => r.isMandatory && !filesByDocCode[r.documentTypeCode],
    );
    if (missing.length > 0) {
      MessageToastCustom(
        'error',
        `Faltan documentos obligatorios: ${missing.map((m) => m.documentTypeName).join(', ')}.`,
        'Documentos incompletos',
      );
      return;
    }

    const ordered = activeRequirements
      .filter((r) => Boolean(filesByDocCode[r.documentTypeCode]))
      .map((r) => ({
        code: r.documentTypeCode,
        file: filesByDocCode[r.documentTypeCode],
      }));

    setIsSubmitting(true);
    try {
      const res = await submitRequestUseCase.execute({
        connectionId: selectedConnection.connectionId,
        benefitType,
        personType: customerIdentity.personType,
        address: selectedConnection.address ?? undefined,
        cadastralKey: selectedConnection.cadastralKey,
        conadisCard:
          benefitType === 'DISCAPACIDAD' ? conadisCard.trim() : undefined,
        disabilityPercentage:
          benefitType === 'DISCAPACIDAD' && disabilityPercentage.trim()
            ? Number(disabilityPercentage.trim())
            : undefined,
        expirationDate:
          benefitType === 'DISCAPACIDAD' && expirationDate.trim()
            ? expirationDate.trim()
            : undefined,
        observation: observation.trim() || undefined,
        files: ordered.map((item) => item.file),
        documentTypeCodes: ordered.map((item) => item.code),
      });

      setCreatedResult(res);
      MessageToastCustom(
        'success',
        `Su solicitud ${res.requestNumber} fue enviada exitosamente.`,
        'Solicitud Enviada',
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractBenefitProcessErrorMessage(
          err,
          'No se pudo enviar su solicitud de beneficio.',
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
        <div className="cbp-page">
          <section className="cbp-card">
            <div
              className="cbp-card__body cbp-stack"
              style={{
                alignItems: 'center',
                textAlign: 'center',
                padding: '2rem',
              }}
            >
              <CheckCircle2 size={46} color="#059669" />
              <h2 style={{ margin: 0 }}>
                ¡Solicitud {createdResult.requestNumber} Enviada!
              </h2>
              <p
                style={{
                  margin: 0,
                  maxWidth: 520,
                  color: 'var(--text-secondary)',
                }}
              >
                Recibimos su solicitud de{' '}
                <strong>
                  {CUSTOMER_BENEFIT_TYPE_CONFIG[createdResult.benefitType].label}
                </strong>{' '}
                para la acometida <strong>{createdResult.connectionId}</strong>{' '}
                con {createdResult.linkedDocumentsCount} documento(s). Un
                analista revisará su expediente y le notificará.
              </p>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    navigate(
                      `/benefit-process/requests/${createdResult.requestId}`,
                    )
                  }
                >
                  Ver estado de mi solicitud
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate('/benefit-process/list')}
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
              <h1 className="cbp-header__title">
                Solicitar Beneficio Social (Tercera Edad / Discapacidad)
              </h1>
              <p className="cbp-header__subtitle">
                Seleccione una de sus acometidas, el tipo de descuento y adjunte
                sus requisitos ($1.00)
              </p>
            </div>
          </div>
        </header>

        <form className="cbp-stack" onSubmit={(e) => void handleSubmit(e)}>
          {/* Paso 1: Tipo de beneficio */}
          <section className="cbp-card">
            <div className="cbp-card__header">
              <div className="cbp-card__header-left">
                <Heart size={16} />
                <h2 className="cbp-card__title">1. Seleccione su Beneficio</h2>
              </div>
            </div>
            <div className="cbp-card__body">
              <div className="cbp-type-grid">
                {(['TERCERA_EDAD', 'DISCAPACIDAD'] as const).map((type) => {
                  const cfg = CUSTOMER_BENEFIT_TYPE_CONFIG[type];
                  const selected = benefitType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      className={`cbp-type-option ${selected ? 'is-selected' : ''}`}
                      style={
                        {
                          '--cbp-accent': cfg.color,
                          '--cbp-accent-bg': cfg.bgColor,
                        } as React.CSSProperties
                      }
                      onClick={() => {
                        setBenefitType(type);
                        setFilesByDocCode({});
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            fontWeight: 800,
                            color: cfg.color,
                          }}
                        >
                          {type === 'TERCERA_EDAD' ? (
                            <Heart size={16} />
                          ) : (
                            <Accessibility size={16} />
                          )}
                          {cfg.label}
                        </span>
                        <span
                          className="cbp-pill"
                          style={{ color: cfg.color, background: cfg.bgColor }}
                        >
                          ${cfg.costUsd.toFixed(2)}
                        </span>
                      </div>
                      <span className="cbp-doc-row__sub">{cfg.lawReference}</span>
                      <span style={{ fontSize: '0.8rem' }}>{cfg.summary}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Paso 2: Selección de Acometida propia (lista interactiva igual a Suspensión/Titularidad) */}
          <section className="cbp-card">
            <div className="cbp-card__header">
              <div className="cbp-card__header-left">
                <Droplets size={16} />
                <h2 className="cbp-card__title">
                  2. Seleccionar una de Mis Acometidas ({ownedConnections.length}
                  )
                </h2>
              </div>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => void loadOwnedConnections()}
                leftIcon={<RefreshCw size={13} />}
              >
                Actualizar
              </Button>
            </div>
            <div className="cbp-card__body cbp-stack">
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
                <div className="cbp-empty-box">
                  <CircularProgress />
                </div>
              ) : connectionsError ? (
                <div className="cbp-alert cbp-alert--danger">
                  <div className="cbp-alert__content">
                    <AlertTriangle size={16} />
                    <span>{connectionsError}</span>
                  </div>
                </div>
              ) : ownedConnections.length === 0 ? (
                <div className="cbp-empty-box">
                  No se encontraron acometidas registradas a su nombre (
                  <strong>{customerIdentity.clientId || '—'}</strong>).
                </div>
              ) : (
                <div className="cbp-conn-grid">
                  {filteredConnections.map((conn) => {
                    const isSelected =
                      selectedConnection?.connectionId === conn.connectionId;
                    return (
                      <button
                        key={conn.connectionId}
                        type="button"
                        className={`cbp-conn-card ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedConnection(conn)}
                      >
                        <div className="cbp-conn-card__head">
                          <span className="cbp-conn-card__title">
                            {isSelected && (
                              <CheckCircle2 size={16} color="#059669" />
                            )}
                            Acometida {conn.connectionId}
                          </span>
                          {conn.status && (
                            <span className="cbp-pill cbp-pill--neutral">
                              {conn.status}
                            </span>
                          )}
                        </div>
                        <div className="cbp-conn-card__meta">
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

              {loadingStatus && (
                <span className="cbp-doc-row__sub">
                  Verificando elegibilidad de la acometida seleccionada...
                </span>
              )}

              {selectedStatus?.activeRequestNumber && (
                <div className="cbp-alert cbp-alert--danger">
                  <div className="cbp-alert__content">
                    <AlertTriangle size={18} />
                    <span>
                      Esta acometida ya tiene un trámite de beneficio en curso:{' '}
                      <strong>{selectedStatus.activeRequestNumber}</strong>.
                    </span>
                  </div>
                </div>
              )}

              {selectedStatus?.activeBenefit && (
                <div className="cbp-alert cbp-alert--warning">
                  <div className="cbp-alert__content">
                    <AlertTriangle size={18} />
                    <span>
                      Esta acometida ya posee un beneficio activo:{' '}
                      <strong>
                        {selectedStatus.activeBenefit.benefitTypeName}
                      </strong>{' '}
                      (desde{' '}
                      {formatBenefitOnlyDate(
                        selectedStatus.activeBenefit.startDate,
                      )}
                      ).
                    </span>
                  </div>
                </div>
              )}

              {selectedStatus?.clientActiveBenefitOtherConnection && (
                <div className="cbp-alert cbp-alert--warning">
                  <div className="cbp-alert__content">
                    <AlertTriangle size={18} />
                    <span>
                      <strong>Residencia Habitual (LOPAM Art. 73):</strong> Ya
                      goza de un subsidio activo en otra acometida (
                      <strong>
                        {
                          selectedStatus.clientActiveBenefitOtherConnection
                            .connectionId
                        }
                      </strong>
                      ). Al aprobarse esta solicitud, el subsidio anterior se
                      trasladará a esta acometida.
                    </span>
                  </div>
                </div>
              )}

              {benefitType === 'DISCAPACIDAD' && (
                <div className="cbp-form-grid">
                  <Input
                    label="N° Carnet CONADIS o Certificado MSP *"
                    value={conadisCard}
                    onChange={(e) => setConadisCard(e.target.value)}
                    placeholder="Ej. CONADIS-10-004512"
                    required
                  />
                  <Input
                    label="Porcentaje de Discapacidad (%) *"
                    type="number"
                    min={1}
                    max={100}
                    value={disabilityPercentage}
                    onChange={(e) => setDisabilityPercentage(e.target.value)}
                    placeholder="Ej. 45"
                    required
                  />
                  <Input
                    label="Fecha de Vencimiento (opcional)"
                    type="date"
                    value={expirationDate}
                    onChange={(e) => setExpirationDate(e.target.value)}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Paso 3: Documentos */}
          <section className="cbp-card">
            <div className="cbp-card__header">
              <div className="cbp-card__header-left">
                <FileText size={16} />
                <h2 className="cbp-card__title">
                  3. Adjuntar Requisitos ({activeRequirements.length})
                </h2>
              </div>
              <span className="cbp-pill cbp-pill--neutral">
                Valor formulario: $1.00
              </span>
            </div>
            <div className="cbp-card__body cbp-stack">
              {activeRequirements.map((req) => {
                const file = filesByDocCode[req.documentTypeCode];
                return (
                  <div key={req.requirementId} className="cbp-doc-row">
                    <div className="cbp-doc-row__info">
                      <div className="cbp-doc-row__title">
                        <span>{req.documentTypeName}</span>
                        {req.isMandatory && (
                          <span
                            className="cbp-pill"
                            style={{
                              color: '#dc2626',
                              background: 'rgba(220,38,38,0.12)',
                            }}
                          >
                            Obligatorio
                          </span>
                        )}
                      </div>
                      <span className="cbp-doc-row__sub">
                        {req.description}
                        {req.note ? ` · ${req.note}` : ''}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) =>
                          handleFileChange(
                            req.documentTypeCode,
                            e.target.files?.[0] ?? null,
                          )
                        }
                      />
                      {file && (
                        <span style={{ fontSize: '0.72rem', color: '#059669' }}>
                          ✓ {file.name}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="cbp-field">
                <label className="cbp-field__label">
                  Comentario adicional (opcional)
                </label>
                <textarea
                  className="cbp-textarea"
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Información adicional que desee compartir con EPAA-AA..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/benefit-process/list')}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={
                    isSubmitting ||
                    !selectedConnection ||
                    Boolean(selectedStatus?.activeRequestNumber)
                  }
                  leftIcon={<Send size={14} />}
                >
                  {isSubmitting ? 'Enviando...' : 'Enviar Solicitud'}
                </Button>
              </div>
            </div>
          </section>
        </form>
      </div>
    </PageLayout>
  );
};
