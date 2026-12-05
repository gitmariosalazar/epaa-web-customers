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
} from '../../domain/dto/suspension-process.dto';
import type { CustomerSuspensionProcessRepository } from '../../domain/repositories/CustomerSuspensionProcessRepository';

export class GetCustomerSuspensionRequirementsUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(): Promise<SuspensionRequirementResponseDto[]> {
    return this.repo.getRequirements();
  }
}

export class ListMyOwnedConnectionsForSuspensionUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(
    clientId: string,
  ): Promise<CustomerOwnedConnectionForSuspensionDto[]> {
    return this.repo.listMyOwnedConnections(clientId);
  }
}

export class SubmitCustomerSuspensionRequestUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(
    dto: SubmitSuspensionRequestDto,
  ): Promise<SubmitSuspensionResponseDto> {
    return this.repo.submitRequest(dto);
  }
}

export class ListMySuspensionRequestsUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(
    query: ListSuspensionRequestsQueryDto,
  ): Promise<PaginatedSuspensionRequestsResponseDto> {
    return this.repo.listMyRequests(query);
  }
}

export class GetCustomerSuspensionRequestDetailUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(requestId: string): Promise<SuspensionRequestResponseDto> {
    return this.repo.getRequestDetail(requestId);
  }
}

export class ResubmitCustomerSuspensionDocumentsUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(
    requestId: string,
    dto: ResubmitSuspensionDocumentsRequestDto,
  ): Promise<ResubmitSuspensionDocumentsResponseDto> {
    return this.repo.resubmitDocuments(requestId, dto);
  }
}

export class UploadCustomerSuspensionPaymentReceiptUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(
    requestId: string,
    dto: UploadSuspensionPaymentReceiptRequestDto,
  ): Promise<UploadSuspensionPaymentReceiptResponseDto> {
    return this.repo.uploadPaymentReceipt(requestId, dto);
  }
}

export class GetMySuspensionHistoryUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(
    clientId: string,
    limit?: number,
    offset?: number,
  ): Promise<PaginatedSuspensionHistoryResponseDto> {
    return this.repo.getMyHistory(clientId, limit, offset);
  }
}

export class GetCustomerSuspensionDocumentPreviewUseCase {
  private readonly repo: CustomerSuspensionProcessRepository;
  constructor(repo: CustomerSuspensionProcessRepository) {
    this.repo = repo;
  }
  execute(documentId: string): Promise<UnifiedSuspensionDocumentPreviewDto> {
    return this.repo.getUnifiedDocumentPreview(documentId);
  }
}
