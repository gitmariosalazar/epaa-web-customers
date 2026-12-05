/**
 * APPLICATION — SubmitSolicitudWithDocumentsUseCase
 *
 * SRP: Orquesta la validación de invariantes de negocio y el envío atómico de una
 *      nueva solicitud con documentos adjuntos (`POST /requests/submit-with-documents`).
 * ISP/DIP: Depende exclusivamente del puerto segregado `SolicitudSubmissionRepository`,
 *          sin acoplarse a `HttpClient`, `FormData` ni detalles de infraestructura.
 */

import type {
  SubmitSolicitudWithDocumentsRequestDto,
  SubmitSolicitudWithDocumentsResult
} from '../../domain/dto/solicitud-request.dto';
import type { SolicitudSubmissionRepository } from '../../domain/repositories/SolicitudRepository';

export class SubmitSolicitudWithDocumentsUseCase {
  private readonly repository: SolicitudSubmissionRepository;

  constructor(repository: SolicitudSubmissionRepository) {
    this.repository = repository;
  }

  async execute(
    dto: SubmitSolicitudWithDocumentsRequestDto
  ): Promise<SubmitSolicitudWithDocumentsResult> {
    if (!dto.clientId?.trim()) {
      throw new Error('La cédula o RUC del cliente es requerida.');
    }

    if (
      dto.connectionType !== 'AGUA_POTABLE' &&
      dto.connectionType !== 'ALCANTARILLADO'
    ) {
      throw new Error('Debe seleccionar un tipo de acometida válido.');
    }

    if (dto.files.length !== dto.documentTypeIds.length) {
      throw new Error(
        'La cantidad de archivos adjuntos no coincide con los tipos de documento.'
      );
    }

    const raw = await this.repository.submitSolicitudWithDocuments(dto);

    const solicitudId = raw?.solicitudId ?? raw?.requestId ?? null;
    const solicitudNumero =
      raw?.solicitudNumero ||
      (solicitudId ? `SOL-${solicitudId.slice(0, 8).toUpperCase()}` : null);

    return {
      solicitudId,
      solicitudNumero,
      raw
    };
  }
}
