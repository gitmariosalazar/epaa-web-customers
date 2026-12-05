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
} from '../../domain/dto/benefit-process.dto';
import type { CustomerBenefitProcessRepository } from '../../domain/repositories/CustomerBenefitProcessRepository';

export class GetCustomerBenefitRequirementsUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(benefitType?: BenefitType): Promise<BenefitRequirementResponseDto[]> {
    return this.repository.getRequirements(benefitType);
  }
}

export class ListMyOwnedConnectionsForBenefitUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(clientId: string): Promise<CustomerOwnedConnectionForBenefitDto[]> {
    return this.repository.listMyOwnedConnections(clientId);
  }
}

export class GetCustomerConnectionBenefitStatusUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(connectionId: string): Promise<BenefitConnectionStatusResponseDto> {
    return this.repository.getConnectionStatus(connectionId.trim());
  }
}

export class SubmitCustomerBenefitRequestUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(dto: SubmitBenefitRequestDto): Promise<SubmitBenefitResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe seleccionar una de sus acometidas.');
    }
    if (dto.benefitType === 'DISCAPACIDAD') {
      if (!dto.conadisCard?.trim() || dto.conadisCard.trim().length < 3) {
        throw new Error(
          'Debe ingresar el número de Carnet CONADIS o certificado MSP.',
        );
      }
      if (
        dto.disabilityPercentage === undefined ||
        dto.disabilityPercentage === null ||
        !Number.isFinite(dto.disabilityPercentage) ||
        dto.disabilityPercentage < 1 ||
        dto.disabilityPercentage > 100
      ) {
        throw new Error(
          'El porcentaje de discapacidad debe estar entre 1% y 100%.',
        );
      }
    }
    return this.repository.submitRequest(dto);
  }
}

export class ListMyBenefitRequestsUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    query?: ListBenefitRequestsQueryDto,
  ): Promise<PaginatedBenefitRequestsResponseDto> {
    return this.repository.listMyRequests(query);
  }
}

export class GetCustomerBenefitRequestDetailUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(requestId: string): Promise<BenefitRequestResponseDto> {
    return this.repository.getRequestDetail(requestId.trim());
  }
}

export class ResubmitCustomerBenefitDocumentsUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: ResubmitBenefitDocumentsRequestDto,
  ): Promise<ResubmitBenefitDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.items.length) {
      throw new Error('Debe adjuntar al menos un archivo corregido.');
    }
    return this.repository.resubmitDocuments(requestId.trim(), dto);
  }
}

export class GetMyBenefitRecordsUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(): Promise<PaginatedBenefitRecordsResponseDto> {
    return this.repository.getMyBenefitRecords();
  }
}

export class GetCustomerBenefitDocumentPreviewUseCase {
  private readonly repository: CustomerBenefitProcessRepository;
  constructor(repository: CustomerBenefitProcessRepository) {
    this.repository = repository;
  }
  execute(documentId: string): Promise<UnifiedBenefitDocumentPreviewDto> {
    return this.repository.getUnifiedDocumentPreview(documentId.trim());
  }
}
