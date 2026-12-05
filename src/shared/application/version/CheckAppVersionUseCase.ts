import type { AppVersionRepository } from '../../domain/version/AppVersionRepository';

export interface CheckAppVersionResult {
  latestVersion: string | null;
  hasNewVersion: boolean;
}

/**
 * CheckAppVersionUseCase (SRP & DIP)
 * Compara la versión inicial cargada por el navegador contra la última versión
 * publicada en el servidor (`version.json`).
 */
export class CheckAppVersionUseCase {
  private readonly repository: AppVersionRepository;

  constructor(repository: AppVersionRepository) {
    this.repository = repository;
  }

  async execute(
    baselineVersion: string | null,
  ): Promise<CheckAppVersionResult> {
    const latest = await this.repository.getLatestVersion();
    if (!latest || !latest.version) {
      return { latestVersion: null, hasNewVersion: false };
    }

    if (!baselineVersion) {
      return { latestVersion: latest.version, hasNewVersion: false };
    }

    return {
      latestVersion: latest.version,
      hasNewVersion: baselineVersion !== latest.version,
    };
  }
}
