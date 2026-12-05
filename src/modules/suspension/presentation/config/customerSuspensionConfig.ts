import type {
  SuspensionDocumentResponseDto,
  SuspensionStatus,
  SuspensionType,
} from '../../domain/dto/suspension-process.dto';

export interface CustomerSuspensionStatusConfig {
  label: string;
  color: string;
  bg: string;
  citizenHint: string;
}

export const CUSTOMER_SUSPENSION_STATUS_CONFIG: Record<
  SuspensionStatus,
  CustomerSuspensionStatusConfig
> = {
  DRAFT: {
    label: 'Borrador',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.14)',
    citizenHint: 'Solicitud en borrador.',
  },
  DOCS_SUBMITTED: {
    label: 'En Revisión',
    color: '#2563eb',
    bg: 'rgba(37, 99, 235, 0.14)',
    citizenHint:
      'Su solicitud fue recibida. Un analista de EPAA está verificando sus documentos y que la cuenta no mantenga mora.',
  },
  DOCS_REJECTED: {
    label: 'Requiere Corrección',
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    citizenHint:
      'Uno o más documentos fueron observados. Suba los archivos corregidos para retomar la revisión.',
  },
  DOCS_APPROVED: {
    label: 'Suspensión Autorizada',
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.14)',
    citizenHint:
      'Su documentación y solvencia fueron aprobadas. Pronto se emitirá la orden de pago de tasa administrativa ($25.00).',
  },
  PAGO_PENDIENTE: {
    label: 'Pago Tasa Pendiente ($25.00)',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.14)',
    citizenHint:
      'Realice el pago de la tasa administrativa por suspensión ($25.00) y suba aquí su comprobante para validación.',
  },
  PAGO_CONFIRMADO: {
    label: 'Tasa Cancelada ($25.00)',
    color: '#0891b2',
    bg: 'rgba(8, 145, 178, 0.14)',
    citizenHint:
      'Su pago fue verificado. Se emitirá la orden de corte para nuestra cuadrilla técnica.',
  },
  OT_INSTALACION_EMITIDA: {
    label: 'Orden de Corte Emitida',
    color: '#4f46e5',
    bg: 'rgba(79, 70, 229, 0.14)',
    citizenHint:
      'La orden de corte fue asignada a una cuadrilla técnica que visitará su predio.',
  },
  INSTALACION_EN_PROCESO: {
    label: 'Cuadrilla en Corte',
    color: '#7c3aed',
    bg: 'rgba(124, 58, 237, 0.14)',
    citizenHint:
      'Nuestra cuadrilla técnica está ejecutando el corte físico / precintado de su acometida.',
  },
  INSTALACION_COMPLETADA: {
    label: 'Corte Ejecutado',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.14)',
    citizenHint:
      'El corte en campo fue registrado con acta técnica. En breve se cerrará el trámite en Catastro.',
  },
  SUMINISTRO_ACTIVO: {
    label: 'Servicio Suspendido',
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.15)',
    citizenHint:
      '¡Trámite completado! El estado de su acometida fue actualizado oficialmente en el Catastro de EPAA.',
  },
  ANULADA: {
    label: 'Anulada',
    color: '#64748b',
    bg: 'rgba(100, 116, 139, 0.14)',
    citizenHint: 'La solicitud de suspensión fue anulada.',
  },
};

export const CUSTOMER_SUSPENSION_TYPE_CONFIG: Record<
  SuspensionType,
  {
    label: string;
    shortLabel: string;
    targetStateName: string;
    color: string;
    bg: string;
    summary: string;
    billingRule: string;
    readingRule: string;
  }
> = {
  TEMPORAL: {
    label: 'Suspensión Temporal',
    shortLabel: 'Temporal',
    targetStateName: 'SUSPENDIDA_VOLUNTARIA',
    color: '#d97706',
    bg: 'rgba(217, 119, 6, 0.14)',
    summary:
      'Ideal por viajes, ausencia prolongada o vivienda temporalmente desocupada. Conserva su medidor instalado.',
    billingRule: 'Sin consumo de agua (solo cargo básico reglamentario)',
    readingRule: 'Lecturas mensuales de control de fugas',
  },
  DEFINITIVA: {
    label: 'Suspensión Definitiva (Clausura / Retiro)',
    shortLabel: 'Definitiva',
    targetStateName: 'RETIRADA',
    color: '#dc2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    summary:
      'Para demolición, unificación de predios o baja irreversible. Incluye retiro físico del medidor.',
    billingRule: 'Suspende totalmente la emisión de planillas',
    readingRule: 'Cuenta retirada de las rutas de lectura',
  },
};

export const INITIAL_MANDATORY_SUSPENSION_DOC_CODES: readonly string[] = [
  'FORMULARIO_SUSPENSION_SERVICIO',
  'CEDULA',
  'PLANILLA_AGUA',
];

export function getCustomerSuspensionStatusConfig(
  status: string,
): CustomerSuspensionStatusConfig {
  const key = (status || '').toUpperCase() as SuspensionStatus;
  return (
    CUSTOMER_SUSPENSION_STATUS_CONFIG[key] ?? {
      label: status || 'Desconocido',
      color: '#64748b',
      bg: 'rgba(100, 116, 139, 0.14)',
      citizenHint: '',
    }
  );
}

export function formatSuspensionDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractAdditionalDataString(
  data: Record<string, unknown> | undefined | null,
  key: string,
): string | null {
  if (!data) return null;
  const val = data[key];
  if (val === undefined || val === null) return null;
  const str = String(val).trim();
  return str.length > 0 ? str : null;
}

/**
 * Resuelve exclusivamente el comprobante de pago vinculado a la orden de pago
 * actual (`comprobante_pago_documento_id`), evitando confundirlo con documentos
 * cargados en la etapa documental inicial.
 */
export function findActivePaymentOrderReceipt(
  documents: readonly SuspensionDocumentResponseDto[],
  additionalData: Record<string, unknown> | undefined | null,
): SuspensionDocumentResponseDto | null {
  const trackedId = extractAdditionalDataString(
    additionalData,
    'comprobante_pago_documento_id',
  );
  if (trackedId) {
    return documents.find((d) => d.documentId === trackedId) ?? null;
  }
  return null;
}
