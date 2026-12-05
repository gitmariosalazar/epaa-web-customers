import type {
  PaginatedOwnerHistoryResponseDto,
  UnifiedDocumentPreviewResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

export class GetMyOwnerHistoryUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    clientId: string,
    limit = 20,
    offset = 0,
  ): Promise<PaginatedOwnerHistoryResponseDto> {
    if (!clientId.trim()) {
      return { items: [], total: 0, limit, offset };
    }
    return this.repository.getMyOwnerHistory(clientId.trim(), limit, offset);
  }
}

export class GetUnifiedDocumentPreviewUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    documentId: string,
  ): Promise<UnifiedDocumentPreviewResponseDto> {
    if (!documentId.trim()) {
      throw new Error('El identificador del documento es obligatorio.');
    }
    return this.repository.getUnifiedDocumentPreview(documentId.trim());
  }
}
