import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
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

interface RawConnectionLookupItem {
  connectionId: string;
  clientId: string;
  connectionCadastralKey?: string | null;
  connectionMeterNumber?: string | null;
  connectionMeterNumberCurrent?: string | null;
  connectionSector?: string | number | null;
  connectionAccount?: string | number | null;
  connectionAddress?: string | null;
  connectionRateName?: string | null;
  connectionStatus?: string | null;
  connectionStateId?: number | null;
}

function isHttpNotFoundError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const errObj = error as {
    response?: { status?: number };
    status?: number;
    statusCode?: number;
  };
  return (
    errObj.response?.status === 404 ||
    errObj.status === 404 ||
    errObj.statusCode === 404
  );
}

export class CustomerBenefitProcessRepositoryImpl
  implements CustomerBenefitProcessRepository
{
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getRequirements(
    benefitType?: BenefitType,
  ): Promise<BenefitRequirementResponseDto[]> {
    const params: Record<string, string> = {};
    if (benefitType) params['benefitType'] = benefitType;
    const response = await this.client.get<
      ApiResponse<BenefitRequirementResponseDto[]>
    >('/benefit-process/requirements', { params });
    return response.data?.data ?? [];
  }

  async listMyOwnedConnections(
    clientId: string,
  ): Promise<CustomerOwnedConnectionForBenefitDto[]> {
    const normalized = clientId.trim();
    if (!normalized) return [];

    try {
      const response = await this.client.get<
        ApiResponse<RawConnectionLookupItem[]>
      >(
        `/connections/find-connection-by-cadastral-key-or-card-id/${encodeURIComponent(normalized)}`,
        { params: { limit: 1000, offset: 0 } },
      );
      const rawItems = response.data?.data ?? [];
      return rawItems
        .filter((item) => (item.clientId ?? '').trim() === normalized)
        .map((item) => ({
          connectionId: item.connectionId,
          clientId: item.clientId,
          cadastralKey: item.connectionCadastralKey || item.connectionId,
          meterNumber:
            item.connectionMeterNumberCurrent ??
            item.connectionMeterNumber ??
            null,
          sector:
            item.connectionSector !== undefined && item.connectionSector !== null
              ? String(item.connectionSector)
              : null,
          account:
            item.connectionAccount !== undefined &&
            item.connectionAccount !== null
              ? String(item.connectionAccount)
              : null,
          address: item.connectionAddress ?? null,
          rateName: item.connectionRateName ?? null,
          status: item.connectionStatus ?? null,
          stateId: item.connectionStateId ?? null,
        }));
    } catch (error: unknown) {
      if (isHttpNotFoundError(error)) return [];
      throw error;
    }
  }

  async getConnectionStatus(
    connectionId: string,
  ): Promise<BenefitConnectionStatusResponseDto> {
    const response = await this.client.get<
      ApiResponse<BenefitConnectionStatusResponseDto>
    >(
      `/benefit-process/connections/${encodeURIComponent(connectionId.trim())}/status`,
    );
    return response.data.data;
  }

  async submitRequest(
    dto: SubmitBenefitRequestDto,
  ): Promise<SubmitBenefitResponseDto> {
    const formData = new FormData();
    formData.append('connectionId', dto.connectionId.trim());
    formData.append('benefitType', dto.benefitType);
    formData.append('personType', dto.personType ?? 'NATURAL');
    formData.append('channelCode', 'WEB_CLIENTES');

    if (dto.address?.trim()) formData.append('address', dto.address.trim());
    if (dto.cadastralKey?.trim()) {
      formData.append('cadastralKey', dto.cadastralKey.trim());
    }
    if (dto.conadisCard?.trim()) {
      formData.append('conadisCard', dto.conadisCard.trim());
    }
    if (
      dto.disabilityPercentage !== undefined &&
      dto.disabilityPercentage !== null
    ) {
      formData.append('disabilityPercentage', String(dto.disabilityPercentage));
    }
    if (dto.expirationDate?.trim()) {
      formData.append('expirationDate', dto.expirationDate.trim());
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }
    if (dto.documentTypeCodes.length > 0) {
      formData.append('documentTypeCodes', dto.documentTypeCodes.join(','));
    }
    dto.files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await this.client.post<
      ApiResponse<SubmitBenefitResponseDto>
    >('/benefit-process/requests/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  }

  async listMyRequests(
    query: ListBenefitRequestsQueryDto = {},
  ): Promise<PaginatedBenefitRequestsResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.status) params['status'] = query.status;
    if (query.benefitType) params['benefitType'] = query.benefitType;
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedBenefitRequestsResponseDto>
    >('/benefit-process/requests', { params });

    return (
      response.data?.data ?? {
        items: [],
        total: 0,
        limit: query.limit ?? 20,
        offset: query.offset ?? 0,
      }
    );
  }

  async getRequestDetail(
    requestId: string,
  ): Promise<BenefitRequestResponseDto> {
    const response = await this.client.get<
      ApiResponse<BenefitRequestResponseDto>
    >(`/benefit-process/requests/${encodeURIComponent(requestId)}`);
    return response.data.data;
  }

  async resubmitDocuments(
    requestId: string,
    dto: ResubmitBenefitDocumentsRequestDto,
  ): Promise<ResubmitBenefitDocumentsResponseDto> {
    const formData = new FormData();
    const replacedIds = dto.items.map((item) =>
      item.replacedDocumentId ? item.replacedDocumentId.trim() : 'NONE',
    );
    const typeCodes = dto.items.map((item) => item.documentTypeCode.trim());
    formData.append('replacedDocumentIds', replacedIds.join(','));
    formData.append('documentTypeCodes', typeCodes.join(','));
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }
    dto.items.forEach((item) => {
      formData.append('files', item.file);
    });

    const response = await this.client.post<
      ApiResponse<ResubmitBenefitDocumentsResponseDto>
    >(
      `/benefit-process/requests/${encodeURIComponent(requestId)}/resubmit-documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  }

  async getMyBenefitRecords(): Promise<PaginatedBenefitRecordsResponseDto> {
    const response = await this.client.get<
      ApiResponse<PaginatedBenefitRecordsResponseDto>
    >('/benefit-process/records', { params: { limit: 50, offset: 0 } });
    return (
      response.data?.data ?? {
        items: [],
        total: 0,
        limit: 50,
        offset: 0,
      }
    );
  }

  async getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedBenefitDocumentPreviewDto> {
    const response = await this.client.get<
      ApiResponse<UnifiedBenefitDocumentPreviewDto>
    >(`/Documents/${encodeURIComponent(documentId)}`);
    return response.data.data;
  }
}
