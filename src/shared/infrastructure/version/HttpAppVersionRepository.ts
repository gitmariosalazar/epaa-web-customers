import type {
  AppVersionInfo,
  AppVersionRepository,
} from '../../domain/version/AppVersionRepository';

/**
 * HttpAppVersionRepository (Infraestructura)
 * Obtiene `/version.json` evitando caché del navegador (`cache: 'no-store'` + timestamp).
 * Zero `any`.
 */
export class HttpAppVersionRepository implements AppVersionRepository {
  private readonly versionUrl: string;

  constructor(versionUrl = '/version.json') {
    this.versionUrl = versionUrl;
  }

  async getLatestVersion(): Promise<AppVersionInfo | null> {
    try {
      const response = await fetch(`${this.versionUrl}?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      });
      if (!response.ok) return null;

      const raw: unknown = await response.json();
      if (typeof raw !== 'object' || raw === null || !('version' in raw)) {
        return null;
      }

      const rawVersion = (raw as { version?: unknown }).version;
      if (
        typeof rawVersion !== 'string' &&
        typeof rawVersion !== 'number'
      ) {
        return null;
      }

      const normalized = String(rawVersion).trim();
      return normalized ? { version: normalized } : null;
    } catch {
      // Fallo silencioso ante corte temporal de red
      return null;
    }
  }
}
