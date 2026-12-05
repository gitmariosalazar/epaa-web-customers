import type { CurrentOwnerResponseDto } from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

export class GetCurrentOwnerUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(connectionId: string): Promise<CurrentOwnerResponseDto> {
    if (!connectionId.trim()) {
      throw new Error('Ingrese el código de acometida o clave catastral.');
    }
    return this.repository.getCurrentOwner(connectionId.trim());
  }
}
