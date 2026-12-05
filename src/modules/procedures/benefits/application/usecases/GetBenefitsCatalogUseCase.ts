// ============================================================
// BENEFITS — Use Case: Get Benefits Catalog
// Clean Architecture: Application layer use case.
// SRP: Only responsible for orchestrating the retrieval of active benefits.
// DIP: Depends on BenefitRepository abstraction.
// ============================================================
import type { BenefitRepository } from '../../domain/repositories/BenefitRepository';
import type { Benefit } from '../../domain/models/Benefit';

export class GetBenefitsCatalogUseCase {
  private readonly benefitRepository: BenefitRepository;

  constructor(benefitRepository: BenefitRepository) {
    this.benefitRepository = benefitRepository;
  }

  async execute(): Promise<Benefit[]> {
    const allBenefits = await this.benefitRepository.getAll();
    return allBenefits.filter((benefit) => benefit.active);
  }
}
