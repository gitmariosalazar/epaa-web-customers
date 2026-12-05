import type {
  OwnerPersonType,
  OwnerRequirementResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

export class GetOwnerRequirementsUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    personType?: OwnerPersonType,
  ): Promise<OwnerRequirementResponseDto[]> {
    return this.repository.getRequirements(personType);
  }
}
