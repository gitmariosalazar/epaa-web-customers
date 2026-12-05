/**
 * Contrato de dominio (DIP — Clean Architecture) para consulta de versión desplegada.
 */
export interface AppVersionInfo {
  version: string;
}

export interface AppVersionRepository {
  getLatestVersion(): Promise<AppVersionInfo | null>;
}
