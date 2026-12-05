import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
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

export class CustomerSuspensionProcessRepositoryImpl
  implements CustomerSuspensionProcessRepository
{
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getRequirements(): Promise<SuspensionRequirementResponseDto[]> {
    const response = await this.client.get<
      ApiResponse<SuspensionRequirementResponseDto[]>
    >('/suspension-process/requirements');
    return response.data?.data ?? [];
  }

  async listMyOwnedConnections(
    clientId: string,
  ): Promise<CustomerOwnedConnectionForSuspensionDto[]> {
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

  async submitRequest(
    dto: SubmitSuspensionRequestDto,
  ): Promise<SubmitSuspensionResponseDto> {
    const formData = new FormData();
    formData.append('connectionId', dto.connectionId.trim());
    formData.append('suspensionType', dto.suspensionType);
    formData.append('reason', dto.reason.trim());
    formData.append('personType', dto.personType ?? 'NATURAL');
    formData.append('channelCode', 'WEB_CLIENTES');

    if (dto.address?.trim()) formData.append('address', dto.address.trim());
    if (dto.cadastralKey?.trim()) {
      formData.append('cadastralKey', dto.cadastralKey.trim());
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }
    if (dto.documentTypeCodes?.length) {
      formData.append('documentTypeCodes', dto.documentTypeCodes.join(','));
    }
    if (dto.files?.length) {
      dto.files.forEach((file) => formData.append('files', file));
    }

    const response = await this.client.post<
      ApiResponse<SubmitSuspensionResponseDto>
    >('/suspension-process/requests/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  }

  async listMyRequests(
    query: ListSuspensionRequestsQueryDto,
  ): Promise<PaginatedSuspensionRequestsResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.status) params['status'] = query.status;
    if (query.suspensionType) params['suspensionType'] = query.suspensionType;
    if (query.clientId?.trim()) params['clientId'] = query.clientId.trim();
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedSuspensionRequestsResponseDto>
    >('/suspension-process/requests', { params });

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
  ): Promise<SuspensionRequestResponseDto> {
    const response = await this.client.get<
      ApiResponse<SuspensionRequestResponseDto>
    >(`/suspension-process/requests/${encodeURIComponent(requestId)}`);
    return response.data.data;
  }

  async resubmitDocuments(
    requestId: string,
    dto: ResubmitSuspensionDocumentsRequestDto,
  ): Promise<ResubmitSuspensionDocumentsResponseDto> {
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
    dto.items.forEach((item) => formData.append('files', item.file));

    const response = await this.client.post<
      ApiResponse<ResubmitSuspensionDocumentsResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/resubmit-documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  }

  async uploadPaymentReceipt(
    requestId: string,
    dto: UploadSuspensionPaymentReceiptRequestDto,
  ): Promise<UploadSuspensionPaymentReceiptResponseDto> {
    const formData = new FormData();
    formData.append('file', dto.file);
    if (dto.paymentReference?.trim()) {
      formData.append('paymentReference', dto.paymentReference.trim());
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }

    const response = await this.client.post<
      ApiResponse<UploadSuspensionPaymentReceiptResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/payment-receipt`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  }

  async getMyHistory(
    clientId: string,
    limit = 30,
    offset = 0,
  ): Promise<PaginatedSuspensionHistoryResponseDto> {
    const response = await this.client.get<
      ApiResponse<PaginatedSuspensionHistoryResponseDto>
    >('/suspension-process/history', {
      params: { clientId: clientId.trim(), limit, offset },
    });
    return (
      response.data?.data ?? {
        items: [],
        total: 0,
        limit,
        offset,
      }
    );
  }

  async getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedSuspensionDocumentPreviewDto> {
    const response = await this.client.get<
      ApiResponse<UnifiedSuspensionDocumentPreviewDto>
    >(`/Documents/${encodeURIComponent(documentId)}`);
    return response.data.data;
  }
}
