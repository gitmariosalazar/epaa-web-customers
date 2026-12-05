/**
 * DTOs de Dominio — Portal de Clientes: Cambio de Propietario / Titularidad (Trámite 3: CAMBIO_TITULAR)
 *
 * Espejo exacto 1-a-1 de los DTOs del backend (`client-gateway` -> `owner-process`).
 * Tipado estricto: Zero `any`.
 */

export type OwnerPersonType = 'NATURAL' | 'JURIDICA';

export type OwnerChangeStatus =
  | 'DRAFT'
  | 'DOCS_SUBMITTED'
  | 'DOCS_REJECTED'
  | 'DOCS_APPROVED'
  | 'PAGO_PENDIENTE'
  | 'PAGO_CONFIRMADO'
  | 'SUMINISTRO_ACTIVO'
  | 'ANULADA';

export type OwnerChangeChannel =
  | 'WEB_CLIENTES'
  | 'VENTANILLA_PRESENCIAL'
  | 'APP_MOVIL'
  | 'OFICINA_VIRTUAL';

export type OwnerDocumentStorageStatus =
  | 'CARGADO'
  | 'EN_VALIDACION'
  | 'APROBADO'
  | 'RECHAZADO'
  | 'EXPIRADO';

export type OwnerValidityStatus = 'VIGENTE' | 'HISTORICO';

// ─── Request DTOs ────────────────────────────────────────────────────────────

export interface SubmitOwnerChangeRequestDto {
  connectionId: string;
  newClientId: string;
  personType: OwnerPersonType;
  address?: string;
  cadastralKey?: string;
  channelCode?: OwnerChangeChannel;
  supportDocument?: string;
  cutoffReading?: number | null;
  observation?: string;
  files?: File[];
  documentTypeCodes?: string[];
  existingDocumentIds?: string[];
  additionalData?: Record<string, unknown>;
}

export interface ResubmitOwnerDocumentItemDto {
  replacedDocumentId: string | null;
  file: File;
  documentTypeCode: string;
}

export interface ResubmitOwnerChangeDocumentsRequestDto {
  items: ResubmitOwnerDocumentItemDto[];
  observation?: string;
}

export interface UploadOwnerPaymentReceiptRequestDto {
  file: File;
  paymentReference?: string;
  observation?: string;
}

export interface ListOwnerChangeRequestsQueryDto {
  status?: OwnerChangeStatus | '';
  connectionId?: string;
  clientId?: string;
  limit?: number;
  offset?: number;
}

// ─── Response DTOs ───────────────────────────────────────────────────────────

export interface OwnerRequirementResponseDto {
  requirementId: string;
  requestTypeId: number;
  documentTypeId: number;
  documentTypeCode: string;
  documentTypeName: string;
  description: string;
  requirementType: string;
  isMandatory: boolean;
  cost: number;
  note: string | null;
  order: number;
  allowedExtensions: string[];
  maxSizeMb: number;
}

export interface OwnerDocumentResponseDto {
  documentId: string;
  documentTypeId: number;
  documentTypeCode: string;
  documentTypeName: string;
  originalName: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  fileHashSha256: string;
  status: OwnerDocumentStorageStatus | string;
  rejectionReason: string | null;
  validatedBy: string | null;
  validatedAt: string | null;
  replacedDocumentId: string | null;
  createdAt: string;
}

export interface OwnerRequestStatusHistoryResponseDto {
  historyId: string;
  previousStatus: string | null;
  newStatus: string;
  actionUserId: string | null;
  comment: string | null;
  changedAt: string;
}

export interface OwnerRequestStepperResponseDto {
  stepOrder: number;
  statusCode: string;
  label: string;
  description: string | null;
  isInitial: boolean;
  isTerminal: boolean;
  color: string | null;
  icon: string | null;
}

export interface SubmitOwnerChangeResponseDto {
  requestId: string;
  requestNumber: string;
  connectionId: string;
  previousClientId: string;
  newClientId: string;
  status: string;
  analystId: string | null;
  linkedDocumentsCount: number;
}

export interface ResubmitOwnerChangeDocumentsResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  previousStatus: string;
  newStatus: string;
  transitionedToSubmitted: boolean;
  replacedCount: number;
  addedCount: number;
  remainingRejectedCount: number;
  documents: OwnerDocumentResponseDto[];
}

export interface UploadOwnerPaymentReceiptResponseDto {
  success: boolean;
  requestId: string;
  requestNumber: string;
  status: string;
  paymentReference: string | null;
  replacedPreviousReceipt: boolean;
  receiptDocument: OwnerDocumentResponseDto;
  documents: OwnerDocumentResponseDto[];
}

export interface CurrentOwnerResponseDto {
  connectionId: string;
  cadastralKey: string;
  propertyCadastralKey: string | null;
  sector: number;
  account: number;
  meterNumber: string | null;
  currentClientId: string;
  currentClientName: string;
  clientIdentificationStatus: string | null;
  ownerRecordId: string | null;
  ownershipStartDate: string | null;
  cutoffReading: number | null;
  procedureNumber: string | null;
  supportDocument: string | null;
  observation: string | null;
  documentId: string | null;
  requestId: string | null;
}

export interface CustomerOwnedConnectionDto {
  connectionId: string;
  clientId: string;
  cadastralKey: string;
  meterNumber: string | null;
  sector: string | null;
  account: string | null;
  address: string | null;
  rateName: string | null;
  status: string | null;
}

export interface OwnerHistoryEntryResponseDto {
  ownerRecordId: string;
  connectionId: string;
  previousClientId: string | null;
  previousClientName: string | null;
  currentClientId: string;
  currentClientName: string;
  startDate: string;
  endDate: string | null;
  validityStatus: OwnerValidityStatus;
  isActive: boolean;
  meterNumber: string | null;
  cutoffReading: number | null;
  procedureNumber: string | null;
  supportDocument: string | null;
  propertyCadastralKey: string | null;
  userId: string | null;
  observation: string | null;
  documentId: string | null;
  requestId: string | null;
  documentOriginalName: string | null;
  documentStoragePath: string | null;
  documentHashSha256: string | null;
  createdAt: string;
}

export interface PaginatedOwnerHistoryResponseDto {
  items: OwnerHistoryEntryResponseDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface OwnerChangeRequestResponseDto {
  requestId: string;
  requestNumber: string;
  requestTypeId: number;
  connectionId: string | null;
  newClientId: string;
  newClientName: string | null;
  previousClientId: string | null;
  previousClientName: string | null;
  personType: OwnerPersonType | string;
  address: string;
  cadastralKey: string | null;
  status: OwnerChangeStatus | string;
  analystId: string | null;
  channelCode: OwnerChangeChannel | string | null;
  rejectionReason: string | null;
  additionalData: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  documents: OwnerDocumentResponseDto[];
  statusHistory: OwnerRequestStatusHistoryResponseDto[];
  stepper: OwnerRequestStepperResponseDto[];
}

export interface PaginatedOwnerChangeRequestsResponseDto {
  items: OwnerChangeRequestResponseDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface UnifiedDocumentPreviewResponseDto {
  documento_id: string;
  nombre_original: string;
  mime_type: string;
  file_size_bytes: number;
  estado: string;
  motivo_rechazo?: string | null;
  downloadUrl?: string;
}
