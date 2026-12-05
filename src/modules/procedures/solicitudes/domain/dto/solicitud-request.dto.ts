/**
 * DTOs de Dominio — Portal de Clientes: Solicitudes de Acometida / Trámites
 *
 * Espejo exacto 1-a-1 de los DTOs del backend (`client-gateway` -> `requests`).
 * Tipado estricto: Zero `any`.
 */

export type SolicitudPersonType = 'NATURAL' | 'JURIDICA';

export type SolicitudConnectionType = 'AGUA_POTABLE' | 'ALCANTARILLADO';

export type SolicitudPropertyUse = 'RESIDENCIAL' | 'COMERCIAL' | 'INDUSTRIAL';

// ─── Request DTOs ────────────────────────────────────────────────────────────

/**
 * Información adicional del predio y contacto enviada como JSON serializado
 * en el campo `additionalInfo` de `POST /requests/submit-with-documents`.
 */
export interface SolicitudAdditionalInfoDto {
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string;
  referencia: string;
  diametro_solicitado: string;
  observaciones: string;
  [key: string]: unknown;
}

/**
 * Espejo 1-a-1 de `SubmitWithDocumentsRequest` en `client-gateway`
 * (`POST /requests/submit-with-documents` — multipart/form-data).
 */
export interface SubmitSolicitudWithDocumentsRequestDto {
  /** Cédula/RUC del cliente (`id_cliente` en `tramites.solicitud`). */
  clientId: string;
  /**
   * Opcional: en el backend el `userId` se extrae siempre del JWT autenticado
   * (`request.user.sub`), nunca se confía en el body.
   */
  userId?: string;
  /** Tipo de persona (`NATURAL` | `JURIDICA`). */
  personType: SolicitudPersonType;
  /** Tipo de acometida solicitada (`AGUA_POTABLE` | `ALCANTARILLADO`). */
  connectionType: SolicitudConnectionType;
  /** Uso previsto del predio (`RESIDENCIAL` | `COMERCIAL` | `INDUSTRIAL`). */
  propertyUse: SolicitudPropertyUse;
  /** Dirección completa del predio. */
  address: string;
  /** Clave catastral del predio (nullable cuando aún no está asignada). */
  cadastralKey?: string | null;
  /** Longitud geográfica (WGS84). Opcional. */
  longitude?: number | null;
  /** Latitud geográfica (WGS84). Opcional. */
  latitude?: number | null;
  /** Información adicional del predio y solicitante (se serializa como JSON). */
  additionalInfo?: SolicitudAdditionalInfoDto;
  /** IDs de tipos de documento en el mismo orden que `files`. */
  documentTypeIds: string[];
  /** ID del tipo de trámite en `tramites.tipo_solicitud` (`1`: NUEVA_ACOMETIDA por defecto). */
  requestTypeId?: number;
  /** ID de acometida vinculada para trámites sobre acometidas existentes. */
  acometidaId?: string | null;
  /** Archivos adjuntos (mismo orden que `documentTypeIds`). */
  files: File[];
}

/**
 * Espejo 1-a-1 de `CreateRequestRequest` en `client-gateway`
 * (`POST /requests/create_request`).
 */
export interface CreateSolicitudRequestDto {
  clientId: string;
  personType: SolicitudPersonType;
  connectionType: SolicitudConnectionType;
  propertyUse: SolicitudPropertyUse;
  address: string;
  cadastralKey: string;
  geom?: string | null;
  additionalInfo?: Record<string, unknown>;
}

/**
 * Espejo 1-a-1 de `UpdateRequestRequest` en `client-gateway`
 * (`PUT /requests/update_request?requestId=...`).
 */
export interface UpdateSolicitudRequestDto {
  clientId?: string;
  personType?: SolicitudPersonType;
  connectionType?: SolicitudConnectionType;
  propertyUse?: SolicitudPropertyUse;
  address?: string;
  cadastralKey?: string;
  geom?: string | null;
  additionalInfo?: Record<string, unknown>;
}

/**
 * Espejo 1-a-1 del body de `PATCH /requests/:solicitudId/submit`.
 */
export interface SubmitDraftSolicitudRequestDto {
  clientId: string;
}

/**
 * Espejo 1-a-1 de `SubmitCorrectionsRequest` en `client-gateway`
 * (`POST /requests/:solicitudId/corrections` — multipart/form-data).
 */
export interface SubmitSolicitudCorrectionsRequestDto {
  solicitudId: string;
  userId?: string;
  files: File[];
  documentIds: string[];
}

// ─── Response DTOs ───────────────────────────────────────────────────────────

/**
 * Respuesta de `POST /requests/submit-with-documents`.
 */
export interface SubmitSolicitudWithDocumentsResponseDto {
  solicitudId: string;
  solicitudNumero?: string | null;
  estado?: string;
  requestId?: string;
  clientId?: string;
  documentosCount?: number;
}

/**
 * Resultado normalizado de dominio retornado por `SubmitSolicitudWithDocumentsUseCase`.
 */
export interface SubmitSolicitudWithDocumentsResult {
  solicitudId: string | null;
  solicitudNumero: string | null;
  raw: SubmitSolicitudWithDocumentsResponseDto | null;
}

/**
 * Espejo 1-a-1 de `RequestResponse` en `client-gateway`.
 */
export interface SolicitudRequestResponseDto {
  requestId: string;
  clientId: string;
  personType: SolicitudPersonType | string;
  connectionType: SolicitudConnectionType | string;
  propertyUse: SolicitudPropertyUse | string;
  address: string;
  cadastralKey: string;
  geom: string | null;
  status: string;
  additionalInfo: Record<string, unknown>;
  analysticId: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}
