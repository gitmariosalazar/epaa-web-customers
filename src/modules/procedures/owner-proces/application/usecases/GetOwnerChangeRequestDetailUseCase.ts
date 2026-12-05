import type { OwnerChangeRequestResponseDto } from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

export class GetOwnerChangeRequestDetailUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(requestId: string): Promise<OwnerChangeRequestResponseDto> {
    if (!requestId.trim()) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    return this.repository.getRequestDetail(requestId.trim());
  }
}
