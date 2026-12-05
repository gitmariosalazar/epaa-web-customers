import type {
  ListOwnerChangeRequestsQueryDto,
  PaginatedOwnerChangeRequestsResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

export class ListMyOwnerChangeRequestsUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    query: ListOwnerChangeRequestsQueryDto,
  ): Promise<PaginatedOwnerChangeRequestsResponseDto> {
    if (!query.clientId?.trim()) {
      return {
        items: [],
        total: 0,
        limit: query.limit ?? 20,
        offset: query.offset ?? 0,
      };
    }
    return this.repository.listMyRequests(query);
  }
}
