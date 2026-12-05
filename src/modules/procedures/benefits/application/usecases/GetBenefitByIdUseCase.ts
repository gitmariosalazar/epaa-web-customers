// ============================================================
// BENEFITS — Use Case: Get Benefit By ID
// Clean Architecture: Application layer use case.
// SRP: Only responsible for retrieving a specific benefit by its ID.
// DIP: Depends on BenefitRepository abstraction.
// ============================================================
import type { BenefitRepository } from '../../domain/repositories/BenefitRepository';
import type { Benefit } from '../../domain/models/Benefit';

export class GetBenefitByIdUseCase {
  private readonly benefitRepository: BenefitRepository;

  constructor(benefitRepository: BenefitRepository) {
    this.benefitRepository = benefitRepository;
  }

  async execute(id: string): Promise<Benefit | null> {
    if (!id || id.trim().length === 0) {
      return null;
    }
    return this.benefitRepository.getById(id.trim());
  }
}
