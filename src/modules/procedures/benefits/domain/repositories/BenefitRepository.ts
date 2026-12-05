// ============================================================
// BENEFITS — Repository Interface
// Clean Architecture: Port (Repository Interface in Domain)
// DIP: High-level use cases depend on this abstraction, not concrete implementations.
// ISP: Narrow, focused contract for benefit data retrieval.
// ============================================================
import type { Benefit, BenefitType } from '../models/Benefit';

export interface BenefitRepository {
  /**
   * Retrieves all benefit variants.
   */
  getAll(): Promise<Benefit[]>;

  /**
   * Retrieves a single benefit variant by its unique identifier.
   * @param id Benefit unique identifier (e.g. 'beneficio-discapacidad')
   */
  getById(id: string): Promise<Benefit | null>;

  /**
   * Retrieves a single benefit variant by its domain type.
   * @param type BenefitType ('senior_citizen' | 'disability')
   */
  getByType(type: BenefitType): Promise<Benefit | null>;
}
