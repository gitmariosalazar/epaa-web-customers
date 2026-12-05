import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppVersionRepository } from '../../domain/version/AppVersionRepository';
import { CheckAppVersionUseCase } from '../../application/version/CheckAppVersionUseCase';
import { HttpAppVersionRepository } from '../../infrastructure/version/HttpAppVersionRepository';

export interface UseVersionCheckOptions {
  intervalMs?: number;
  initialDelayMs?: number;
  repository?: AppVersionRepository;
}

export interface UseVersionCheckState {
  hasNewVersion: boolean;
  reloadApp: () => void;
}

/**
 * useVersionCheck — Hook de presentación (SRP & DIP).
 * Verifica periódicamente si existe un nuevo despliegue en `/version.json`
 * y también al regresar a la pestaña del navegador (`visibilitychange`).
 */
export const useVersionCheck = (
  options: UseVersionCheckOptions = {},
): UseVersionCheckState => {
  const {
    intervalMs = 10 * 1000,
    initialDelayMs = 5 * 1000,
    repository,
  } = options;

  const [hasNewVersion, setHasNewVersion] = useState(false);
  const baselineVersionRef = useRef<string | null>(null);

  const checkVersionUseCase = useMemo(
    () =>
      new CheckAppVersionUseCase(repository ?? new HttpAppVersionRepository()),
    [repository],
  );

  useEffect(() => {
    let active = true;

    const runCheck = async () => {
      const result = await checkVersionUseCase.execute(
        baselineVersionRef.current,
      );
      if (!active || !result.latestVersion) return;

      if (!baselineVersionRef.current) {
        baselineVersionRef.current = result.latestVersion;
      } else if (result.hasNewVersion) {
        setHasNewVersion(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void runCheck();
      }
    };

    const timeoutId = window.setTimeout(() => {
      void runCheck();
    }, initialDelayMs);
    const intervalId = window.setInterval(() => {
      void runCheck();
    }, intervalMs);

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [checkVersionUseCase, initialDelayMs, intervalMs]);

  const reloadApp = useCallback(() => {
    window.location.reload();
  }, []);

  return { hasNewVersion, reloadApp };
};
