import type {
  CustomerOwnedConnectionForSuspensionDto,
  ListSuspensionRequestsQueryDto,
  PaginatedSuspensionHistoryResponseDto,
  PaginatedSuspensionRequestsResponseDto,
  ResubmitSuspensionDocumentsRequestDto,
  ResubmitSuspensionDocumentsResponseDto,
  SubmitSuspensionRequestDto,
  SubmitSuspensionResponseDto,
  SuspensionRequestResponseDto,
  SuspensionRequirementResponseDto,
  UnifiedSuspensionDocumentPreviewDto,
  UploadSuspensionPaymentReceiptRequestDto,
  UploadSuspensionPaymentReceiptResponseDto,
} from '../dto/suspension-process.dto';

export interface CustomerSuspensionProcessRepository {
  getRequirements(): Promise<SuspensionRequirementResponseDto[]>;

  listMyOwnedConnections(
    clientId: string,
  ): Promise<CustomerOwnedConnectionForSuspensionDto[]>;

  submitRequest(
    dto: SubmitSuspensionRequestDto,
  ): Promise<SubmitSuspensionResponseDto>;

  listMyRequests(
    query: ListSuspensionRequestsQueryDto,
  ): Promise<PaginatedSuspensionRequestsResponseDto>;

  getRequestDetail(requestId: string): Promise<SuspensionRequestResponseDto>;

  resubmitDocuments(
    requestId: string,
    dto: ResubmitSuspensionDocumentsRequestDto,
  ): Promise<ResubmitSuspensionDocumentsResponseDto>;

  uploadPaymentReceipt(
    requestId: string,
    dto: UploadSuspensionPaymentReceiptRequestDto,
  ): Promise<UploadSuspensionPaymentReceiptResponseDto>;

  getMyHistory(
    clientId: string,
    limit?: number,
    offset?: number,
  ): Promise<PaginatedSuspensionHistoryResponseDto>;

  getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedSuspensionDocumentPreviewDto>;
}
