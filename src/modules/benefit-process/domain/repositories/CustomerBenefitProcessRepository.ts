import type {
  BenefitConnectionStatusResponseDto,
  BenefitRequestResponseDto,
  BenefitRequirementResponseDto,
  BenefitType,
  CustomerOwnedConnectionForBenefitDto,
  ListBenefitRequestsQueryDto,
  PaginatedBenefitRecordsResponseDto,
  PaginatedBenefitRequestsResponseDto,
  ResubmitBenefitDocumentsRequestDto,
  ResubmitBenefitDocumentsResponseDto,
  SubmitBenefitRequestDto,
  SubmitBenefitResponseDto,
  UnifiedBenefitDocumentPreviewDto,
} from '../dto/benefit-process.dto';

export interface CustomerBenefitProcessRepository {
  getRequirements(
    benefitType?: BenefitType,
  ): Promise<BenefitRequirementResponseDto[]>;

  listMyOwnedConnections(
    clientId: string,
  ): Promise<CustomerOwnedConnectionForBenefitDto[]>;

  getConnectionStatus(
    connectionId: string,
  ): Promise<BenefitConnectionStatusResponseDto>;

  submitRequest(
    dto: SubmitBenefitRequestDto,
  ): Promise<SubmitBenefitResponseDto>;

  listMyRequests(
    query?: ListBenefitRequestsQueryDto,
  ): Promise<PaginatedBenefitRequestsResponseDto>;

  getRequestDetail(requestId: string): Promise<BenefitRequestResponseDto>;

  resubmitDocuments(
    requestId: string,
    dto: ResubmitBenefitDocumentsRequestDto,
  ): Promise<ResubmitBenefitDocumentsResponseDto>;

  getMyBenefitRecords(): Promise<PaginatedBenefitRecordsResponseDto>;

  getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedBenefitDocumentPreviewDto>;
}
