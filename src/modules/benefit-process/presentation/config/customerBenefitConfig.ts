import type {
  BenefitStatus,
  BenefitType,
} from '../../domain/dto/benefit-process.dto';

export interface CustomerBenefitStatusConfig {
  label: string;
  shortLabel: string;
  color: string;
  bgColor: string;
  citizenHint: string;
}

export const CUSTOMER_BENEFIT_STATUS_CONFIG: Record<
  BenefitStatus,
  CustomerBenefitStatusConfig
> = {
  DRAFT: {
    label: 'Borrador',
    shortLabel: 'Borrador',
    color: '#64748b',
    bgColor: 'rgba(100, 116, 139, 0.14)',
    citizenHint: 'Solicitud en borrador pendiente de envío.',
  },
  DOCS_SUBMITTED: {
    label: 'Expediente Enviado',
    shortLabel: 'En Revisión',
    color: '#2563eb',
    bgColor: 'rgba(37, 99, 235, 0.14)',
    citizenHint:
      'Su expediente fue recibido y se encuentra en revisión por un analista de EPAA-AA.',
  },
  DOCS_REJECTED: {
    label: 'Documentos Observados',
    shortLabel: 'Observada',
    color: '#dc2626',
    bgColor: 'rgba(220, 38, 38, 0.14)',
    citizenHint:
      'Uno o más documentos fueron observados. Por favor suba los archivos corregidos para continuar.',
  },
  DOCS_APPROVED: {
    label: 'Derecho Validado',
    shortLabel: 'Aprobada',
    color: '#0891b2',
    bgColor: 'rgba(8, 145, 178, 0.14)',
    citizenHint:
      'Su expediente fue aprobado. Pronto activaremos el descuento en su acometida.',
  },
  SUMINISTRO_ACTIVO: {
    label: 'Beneficio Activo',
    shortLabel: 'Activo',
    color: '#059669',
    bgColor: 'rgba(5, 150, 105, 0.16)',
    citizenHint:
      '¡Su beneficio social está ACTIVO! El descuento legal se aplicará automáticamente en sus próximas planillas de agua potable.',
  },
  ANULADA: {
    label: 'Anulada',
    shortLabel: 'Anulada',
    color: '#6b7280',
    bgColor: 'rgba(107, 114, 128, 0.16)',
    citizenHint: 'Esta solicitud fue anulada.',
  },
};

export const CUSTOMER_BENEFIT_TYPE_CONFIG: Record<
  BenefitType,
  {
    label: string;
    shortLabel: string;
    lawReference: string;
    costUsd: number;
    color: string;
    bgColor: string;
    summary: string;
  }
> = {
  TERCERA_EDAD: {
    label: 'Tercera Edad (Adulto Mayor 65+)',
    shortLabel: 'Tercera Edad',
    lawReference: 'LOPAM Art. 73 · 50% de descuento hasta 20 m³',
    costUsd: 1.0,
    color: '#059669',
    bgColor: 'rgba(16, 185, 129, 0.14)',
    summary:
      'Copia de cédula (65+ años), última planilla cancelada y formulario de descuento ($1.00).',
  },
  DISCAPACIDAD: {
    label: 'Personas con Discapacidad',
    shortLabel: 'Discapacidad',
    lawReference: 'LOD Art. 79 · Descuento proporcional CONADIS/MSP',
    costUsd: 1.0,
    color: '#7c3aed',
    bgColor: 'rgba(139, 92, 246, 0.14)',
    summary:
      'Copia de cédula, Carnet CONADIS/MSP, última planilla cancelada y formulario de descuento ($1.00).',
  },
};

export function getCustomerBenefitStatusConfig(
  status: string,
): CustomerBenefitStatusConfig {
  const normalized = status?.toUpperCase() as BenefitStatus;
  return (
    CUSTOMER_BENEFIT_STATUS_CONFIG[normalized] ?? {
      label: status || 'Desconocido',
      shortLabel: status || 'N/D',
      color: '#64748b',
      bgColor: 'rgba(100, 116, 139, 0.14)',
      citizenHint: '',
    }
  );
}

export function formatBenefitDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('es-EC', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatBenefitOnlyDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('es-EC', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

export function formatBenefitFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
