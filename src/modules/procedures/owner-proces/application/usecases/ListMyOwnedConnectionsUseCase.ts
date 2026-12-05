import type { CustomerOwnedConnectionDto } from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

/**
 * ListMyOwnedConnectionsUseCase — Obtiene únicamente las acometidas registradas
 * a nombre del cliente autenticado (titular vigente), impidiendo consultar acometidas de terceros.
 */
export class ListMyOwnedConnectionsUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(clientId: string): Promise<CustomerOwnedConnectionDto[]> {
    const trimmed = clientId.trim();
    if (!trimmed) {
      return [];
    }
    return this.repository.listMyOwnedConnections(trimmed);
  }
}
