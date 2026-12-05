/**
 * INFRASTRUCTURE — SolicitudSubmissionMapper
 *
 * SRP: Serializa el DTO de dominio `SubmitSolicitudWithDocumentsRequestDto`
 *      al formato `multipart/form-data` esperado por `client-gateway`
 *      (`POST /requests/submit-with-documents`).
 */

import type { SubmitSolicitudWithDocumentsRequestDto } from '../../domain/dto/solicitud-request.dto';

export function mapSolicitudWithDocumentsDtoToFormData(
  dto: SubmitSolicitudWithDocumentsRequestDto
): FormData {
  const formData = new FormData();

  formData.append('clientId', dto.clientId);
  formData.append('userId', dto.userId ?? '');
  formData.append('requestTypeId', String(dto.requestTypeId ?? 1));

  if (dto.acometidaId) {
    formData.append('acometidaId', dto.acometidaId);
  }

  formData.append('personType', dto.personType);
  formData.append('connectionType', dto.connectionType);
  formData.append('propertyUse', dto.propertyUse);
  formData.append('address', dto.address);
  formData.append('cadastralKey', dto.cadastralKey ?? 'null');

  if (dto.longitude !== undefined && dto.longitude !== null) {
    formData.append('longitude', String(dto.longitude));
  }

  if (dto.latitude !== undefined && dto.latitude !== null) {
    formData.append('latitude', String(dto.latitude));
  }

  if (dto.additionalInfo) {
    formData.append('additionalInfo', JSON.stringify(dto.additionalInfo));
  }

  dto.files.forEach((file) => {
    formData.append('files', file);
  });

  formData.append('documentTypeIds', dto.documentTypeIds.join(','));

  return formData;
}
