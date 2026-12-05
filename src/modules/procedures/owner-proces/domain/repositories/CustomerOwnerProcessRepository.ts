import type {
  CurrentOwnerResponseDto,
  CustomerOwnedConnectionDto,
  ListOwnerChangeRequestsQueryDto,
  OwnerChangeRequestResponseDto,
  OwnerPersonType,
  OwnerRequirementResponseDto,
  PaginatedOwnerChangeRequestsResponseDto,
  PaginatedOwnerHistoryResponseDto,
  ResubmitOwnerChangeDocumentsRequestDto,
  ResubmitOwnerChangeDocumentsResponseDto,
  SubmitOwnerChangeRequestDto,
  SubmitOwnerChangeResponseDto,
  UnifiedDocumentPreviewResponseDto,
  UploadOwnerPaymentReceiptRequestDto,
  UploadOwnerPaymentReceiptResponseDto,
} from '../dto/owner-process.dto';

/**
 * Puerto de Repositorio (DIP — Clean Architecture) para el Portal de Clientes.
 * Expone exclusivamente las operaciones permitidas al ciudadano (`@AllowedUserTypes('customer')`).
 */
export interface CustomerOwnerProcessRepository {
  getRequirements(
    personType?: OwnerPersonType,
  ): Promise<OwnerRequirementResponseDto[]>;

  getCurrentOwner(connectionId: string): Promise<CurrentOwnerResponseDto>;

  listMyOwnedConnections(
    clientId: string,
  ): Promise<CustomerOwnedConnectionDto[]>;

  submitRequest(
    dto: SubmitOwnerChangeRequestDto,
  ): Promise<SubmitOwnerChangeResponseDto>;

  listMyRequests(
    query: ListOwnerChangeRequestsQueryDto,
  ): Promise<PaginatedOwnerChangeRequestsResponseDto>;

  getRequestDetail(requestId: string): Promise<OwnerChangeRequestResponseDto>;

  resubmitDocuments(
    requestId: string,
    dto: ResubmitOwnerChangeDocumentsRequestDto,
  ): Promise<ResubmitOwnerChangeDocumentsResponseDto>;

  uploadPaymentReceipt(
    requestId: string,
    dto: UploadOwnerPaymentReceiptRequestDto,
  ): Promise<UploadOwnerPaymentReceiptResponseDto>;

  getMyOwnerHistory(
    clientId: string,
    limit?: number,
    offset?: number,
  ): Promise<PaginatedOwnerHistoryResponseDto>;

  getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedDocumentPreviewResponseDto>;
}
