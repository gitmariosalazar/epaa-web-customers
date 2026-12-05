import type {
  SubmitSolicitudWithDocumentsRequestDto,
  SubmitSolicitudWithDocumentsResponseDto
} from '../dto/solicitud-request.dto';
import type {
  DashboardKpisResponse,
  RequestDetailByClientResponse,
  Solicitud,
  TrackingSolicitudResponse,
  SolicitudOrdenTrabajoResponse
} from '../models/Solicitud';

/**
 * ISP: Puerto de solo lectura para consultas de expedientes, tracking, OTs y KPIs.
 */
export interface SolicitudQueryRepository {
  /**
   * Retrieves all expedientes/requests for a specific customer
   * @param clienteId Cédula or RUC of the client
   */
  getExpedientesByCliente(clienteId: string): Promise<Solicitud[]>;

  getTrackingByClienteId(
    clienteId: string
  ): Promise<TrackingSolicitudResponse[]>;

  getRequestDetailByRequestIdOrNumber(
    requestNumberOrId: string
  ): Promise<RequestDetailByClientResponse | null>;

  getTrackingBySolicitudId(
    solicitudId: string
  ): Promise<TrackingSolicitudResponse | null>;

  getOrdenesTrabajoBysSolicitudId(
    solicitudId: string
  ): Promise<SolicitudOrdenTrabajoResponse[]>;

  getDashboardKpisByClienteId(
    clienteId: string
  ): Promise<DashboardKpisResponse | null>;
}

/**
 * ISP: Puerto de creación/envío atómico de nuevas solicitudes con documentos.
 */
export interface SolicitudSubmissionRepository {
  submitSolicitudWithDocuments(
    dto: SubmitSolicitudWithDocumentsRequestDto
  ): Promise<SubmitSolicitudWithDocumentsResponseDto | null>;
}

/**
 * ISP: Puerto de actualización de documentos, comprobantes y correcciones.
 */
export interface SolicitudDocumentRepository {
  updateConnectionDocument(
    documentId: string,
    file: File,
    userId: string,
    requestId: string,
    documentTypeId: number
  ): Promise<boolean>;

  uploadInspectionInvoiceReceipt(
    invoiceId: string,
    file: File
  ): Promise<boolean>;

  submitCorrections(
    solicitudId: string,
    userId: string,
    files: File[],
    documentIds: string[]
  ): Promise<boolean>;
}

/**
 * Contrato compuesto del módulo `solicitudes` (compatible con todos los casos de uso existentes).
 */
export interface SolicitudRepository
  extends SolicitudQueryRepository,
    SolicitudSubmissionRepository,
    SolicitudDocumentRepository {}
