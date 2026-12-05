import type {
  ResubmitOwnerChangeDocumentsRequestDto,
  ResubmitOwnerChangeDocumentsResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

export class ResubmitOwnerChangeDocumentsUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    requestId: string,
    dto: ResubmitOwnerChangeDocumentsRequestDto,
  ): Promise<ResubmitOwnerChangeDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    if (!dto.items.length) {
      throw new Error(
        'Debe adjuntar al menos un archivo corregido para reenviar.',
      );
    }
    return this.repository.resubmitDocuments(requestId.trim(), dto);
  }
}
