// ============================================================
// BENEFITS — Repository Implementation
// Clean Architecture: Adapter (Infrastructure Repository Implementation)
// LSP: Completely substitutes BenefitRepository interface without altering behavior.
// DIP: Satisfies domain interface contracts.
// ============================================================
import type { BenefitRepository } from '../../domain/repositories/BenefitRepository';
import type { Benefit, BenefitType } from '../../domain/models/Benefit';
import { BENEFITS_CATALOG_DATA } from '../data/benefitsCatalogData';

export class BenefitRepositoryImpl implements BenefitRepository {
  private readonly dataset: Benefit[];

  constructor(customData?: Benefit[]) {
    this.dataset = customData ?? BENEFITS_CATALOG_DATA;
  }

  async getAll(): Promise<Benefit[]> {
    return Promise.resolve([...this.dataset]);
  }

  async getById(id: string): Promise<Benefit | null> {
    const found = this.dataset.find((item) => item.id === id);
    return Promise.resolve(found ? { ...found } : null);
  }

  async getByType(type: BenefitType): Promise<Benefit | null> {
    const found = this.dataset.find((item) => item.type === type);
    return Promise.resolve(found ? { ...found } : null);
  }
}
