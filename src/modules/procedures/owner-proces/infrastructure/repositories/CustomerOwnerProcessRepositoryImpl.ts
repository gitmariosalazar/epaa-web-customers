import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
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
} from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';

/**
 * Estructura tipada de respuesta del endpoint `/connections/find-connection-by-cadastral-key-or-card-id/:clientId`.
 */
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

/**
 * CustomerOwnerProcessRepositoryImpl — Implementación HTTP para el Portal de Clientes.
 *
 * Clean Architecture: Capa de infraestructura pura sobre `HttpClientInterface`.
 * Tipado estricto: Zero `any`.
 */
export class CustomerOwnerProcessRepositoryImpl
  implements CustomerOwnerProcessRepository
{
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getRequirements(
    personType?: OwnerPersonType,
  ): Promise<OwnerRequirementResponseDto[]> {
    const params: Record<string, string> = {};
    if (personType) {
      params['personType'] = personType;
    }
    const response = await this.client.get<
      ApiResponse<OwnerRequirementResponseDto[]>
    >('/owner-process/requirements', { params });
    return response.data?.data ?? [];
  }

  async getCurrentOwner(connectionId: string): Promise<CurrentOwnerResponseDto> {
    const response = await this.client.get<
      ApiResponse<CurrentOwnerResponseDto>
    >(
      `/owner-process/connections/${encodeURIComponent(connectionId)}/current-owner`,
    );
    return response.data.data;
  }

  async listMyOwnedConnections(
    clientId: string,
  ): Promise<CustomerOwnedConnectionDto[]> {
    const normalizedClientId = clientId.trim();
    if (!normalizedClientId) {
      return [];
    }

    try {
      const response = await this.client.get<
        ApiResponse<RawConnectionLookupItem[]>
      >(
        `/connections/find-connection-by-cadastral-key-or-card-id/${encodeURIComponent(normalizedClientId)}`,
        { params: { limit: 1000, offset: 0 } },
      );
      const rawItems = response.data?.data ?? [];
      // Filtramos estrictamente por clientId para jamás exponer acometidas ajenas
      // cuyo numero_medidor o acometida_id coincida con la cédula del cliente.
      return rawItems
        .filter((item) => (item.clientId ?? '').trim() === normalizedClientId)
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
        }));
    } catch (error: unknown) {
      if (isHttpNotFoundError(error)) {
        return [];
      }
      throw error;
    }
  }

  async submitRequest(
    dto: SubmitOwnerChangeRequestDto,
  ): Promise<SubmitOwnerChangeResponseDto> {
    const formData = new FormData();
    formData.append('connectionId', dto.connectionId.trim());
    formData.append('newClientId', dto.newClientId.trim());
    formData.append('personType', dto.personType);
    formData.append('channelCode', dto.channelCode ?? 'WEB_CLIENTES');

    if (dto.address?.trim()) {
      formData.append('address', dto.address.trim());
    }
    if (dto.cadastralKey?.trim()) {
      formData.append('cadastralKey', dto.cadastralKey.trim());
    }
    if (dto.supportDocument?.trim()) {
      formData.append('supportDocument', dto.supportDocument.trim());
    }
    if (dto.cutoffReading !== undefined && dto.cutoffReading !== null) {
      formData.append('cutoffReading', String(dto.cutoffReading));
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }
    if (dto.documentTypeCodes?.length) {
      formData.append('documentTypeCodes', dto.documentTypeCodes.join(','));
    }
    if (dto.existingDocumentIds?.length) {
      formData.append('existingDocumentIds', dto.existingDocumentIds.join(','));
    }
    if (dto.additionalData && Object.keys(dto.additionalData).length > 0) {
      formData.append('additionalData', JSON.stringify(dto.additionalData));
    }
    if (dto.files?.length) {
      dto.files.forEach((file) => {
        formData.append('files', file);
      });
    }

    const response = await this.client.post<
      ApiResponse<SubmitOwnerChangeResponseDto>
    >('/owner-process/requests/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  }

  async listMyRequests(
    query: ListOwnerChangeRequestsQueryDto,
  ): Promise<PaginatedOwnerChangeRequestsResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.status) params['status'] = query.status;
    if (query.connectionId?.trim()) {
      params['connectionId'] = query.connectionId.trim();
    }
    if (query.clientId?.trim()) {
      params['clientId'] = query.clientId.trim();
    }
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedOwnerChangeRequestsResponseDto>
    >('/owner-process/requests', { params });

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
  ): Promise<OwnerChangeRequestResponseDto> {
    const response = await this.client.get<
      ApiResponse<OwnerChangeRequestResponseDto>
    >(`/owner-process/requests/${encodeURIComponent(requestId)}`);
    return response.data.data;
  }

  async resubmitDocuments(
    requestId: string,
    dto: ResubmitOwnerChangeDocumentsRequestDto,
  ): Promise<ResubmitOwnerChangeDocumentsResponseDto> {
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
      ApiResponse<ResubmitOwnerChangeDocumentsResponseDto>
    >(
      `/owner-process/requests/${encodeURIComponent(requestId)}/resubmit-documents`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return response.data.data;
  }

  async uploadPaymentReceipt(
    requestId: string,
    dto: UploadOwnerPaymentReceiptRequestDto,
  ): Promise<UploadOwnerPaymentReceiptResponseDto> {
    const formData = new FormData();
    formData.append('file', dto.file);
    if (dto.paymentReference?.trim()) {
      formData.append('paymentReference', dto.paymentReference.trim());
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }

    const response = await this.client.post<
      ApiResponse<UploadOwnerPaymentReceiptResponseDto>
    >(
      `/owner-process/requests/${encodeURIComponent(requestId)}/payment-receipt`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return response.data.data;
  }

  async getMyOwnerHistory(
    clientId: string,
    limit = 20,
    offset = 0,
  ): Promise<PaginatedOwnerHistoryResponseDto> {
    const response = await this.client.get<
      ApiResponse<PaginatedOwnerHistoryResponseDto>
    >(`/owner-process/clients/${encodeURIComponent(clientId)}/history`, {
      params: { limit, offset },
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
  ): Promise<UnifiedDocumentPreviewResponseDto> {
    const response = await this.client.get<
      ApiResponse<UnifiedDocumentPreviewResponseDto>
    >(`/Documents/${encodeURIComponent(documentId)}`);
    return response.data.data;
  }
}
