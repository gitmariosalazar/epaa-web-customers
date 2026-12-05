// ============================================================
// BENEFITS — Presentation View Model Hook
// Clean Architecture: Presentation Layer (State & View Orchestrator)
// SRP: Manages UI state, selected tab, and use-case integration.
// DIP: Allows injecting custom use cases for testing and decoupling.
// ============================================================
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Benefit } from '../../domain/models/Benefit';
import { GetBenefitsCatalogUseCase } from '../../application/usecases/GetBenefitsCatalogUseCase';
import { BenefitRepositoryImpl } from '../../infrastructure/repositories/BenefitRepositoryImpl';

// Default dependency injection container
const defaultBenefitRepository = new BenefitRepositoryImpl();
const defaultGetBenefitsCatalogUseCase = new GetBenefitsCatalogUseCase(defaultBenefitRepository);

export interface UseBenefitsViewModelOptions {
  initialBenefitId?: string;
  getBenefitsCatalogUseCase?: GetBenefitsCatalogUseCase;
}

export const useBenefitsViewModel = (options: UseBenefitsViewModelOptions = {}) => {
  const {
    initialBenefitId,
    getBenefitsCatalogUseCase = defaultGetBenefitsCatalogUseCase
  } = options;

  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [activeId, setActiveId] = useState<string>(initialBenefitId || '');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);

    getBenefitsCatalogUseCase
      .execute()
      .then((data) => {
        if (!isMounted) return;
        setBenefits(data);

        if (initialBenefitId && data.some((b) => b.id === initialBenefitId)) {
          setActiveId(initialBenefitId);
        } else if (data.length > 0 && (!activeId || !data.some((b) => b.id === activeId))) {
          setActiveId(data[0].id);
        }
      })
      .catch((err: unknown) => {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : 'Error al cargar los beneficios');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [getBenefitsCatalogUseCase, initialBenefitId]);

  const selectBenefit = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const activeBenefit = useMemo(
    () => benefits.find((b) => b.id === activeId) ?? null,
    [benefits, activeId]
  );

  return {
    benefits,
    activeBenefit,
    activeId,
    isLoading,
    error,
    selectBenefit,
    setActiveId: selectBenefit
  };
};
