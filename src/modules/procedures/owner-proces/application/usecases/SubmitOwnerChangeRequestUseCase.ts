import type {
  SubmitOwnerChangeRequestDto,
  SubmitOwnerChangeResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

export class SubmitOwnerChangeRequestUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    dto: SubmitOwnerChangeRequestDto,
  ): Promise<SubmitOwnerChangeResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe seleccionar una acometida válida.');
    }
    if (!dto.newClientId.trim()) {
      throw new Error('No se pudo determinar su número de cédula o RUC.');
    }
    return this.repository.submitRequest({
      ...dto,
      channelCode: dto.channelCode ?? 'WEB_CLIENTES',
    });
  }
}
