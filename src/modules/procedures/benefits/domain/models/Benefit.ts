// ============================================================
// BENEFITS — Domain Model
// Clean Architecture: Fully independent domain entity.
// DIP: Only depends on shared domain primitives.
// SRP: Defines core types and entity structure for benefits.
// ============================================================
import type { Requisito } from '@/shared/domain/models/TramiteBase';

export type BenefitType = 'senior_citizen' | 'disability';

export interface Benefit {
  id: string;
  type: BenefitType;
  name: string;
  description: string;
  category: 'beneficio';
  requirements: Requisito[];
  totalCost: number;
  estimatedDays: number;
  color: string;
  icon: string;
  active: boolean;
  targetAudience: string;
  legalBasis?: string;
  notes?: string;

  // Compatibility aliases for shared Spanish-property components
  nombre?: string;
  descripcion?: string;
  requisitos?: Requisito[];
  costoTotal?: number;
  tiempoEstimadoDias?: number;
  colorHex?: string;
  icono?: string;
  activo?: boolean;
}
