import type {
  UploadOwnerPaymentReceiptRequestDto,
  UploadOwnerPaymentReceiptResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

/**
 * UploadOwnerPaymentReceiptUseCase — Caso de uso SRP del portal ciudadano para subir
 * o reemplazar el comprobante de pago (COMPROBANTE_PAGO) cuando el trámite está en PAGO_PENDIENTE.
 */
export class UploadOwnerPaymentReceiptUseCase {
  private readonly repository: CustomerOwnerProcessRepository;

  constructor(repository: CustomerOwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    requestId: string,
    dto: UploadOwnerPaymentReceiptRequestDto,
  ): Promise<UploadOwnerPaymentReceiptResponseDto> {
    const trimmedId = requestId.trim();
    if (!trimmedId) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    if (!dto.file) {
      throw new Error('Debe seleccionar el archivo del comprobante de pago.');
    }
    return this.repository.uploadPaymentReceipt(trimmedId, dto);
  }
}
