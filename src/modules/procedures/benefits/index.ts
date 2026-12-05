// ============================================================
// BENEFITS MODULE — Public API Entry Point
// Clean Architecture & SOLID: Explicit module interface.
// ============================================================

// Domain Layer
export type { Benefit, BenefitType } from './domain/models/Benefit';
export type { BenefitRepository } from './domain/repositories/BenefitRepository';

// Application Layer
export { GetBenefitsCatalogUseCase } from './application/usecases/GetBenefitsCatalogUseCase';
export { GetBenefitByIdUseCase } from './application/usecases/GetBenefitByIdUseCase';

// Infrastructure Layer
export { BENEFITS_CATALOG_DATA } from './infrastructure/data/benefitsCatalogData';
export { BenefitRepositoryImpl } from './infrastructure/repositories/BenefitRepositoryImpl';

// Presentation Layer
export { useBenefitsViewModel } from './presentation/hooks/useBenefitsViewModel';
export type { UseBenefitsViewModelOptions } from './presentation/hooks/useBenefitsViewModel';
export { BenefitsPage } from './presentation/pages/BenefitsPage';
export type { BenefitsPageProps } from './presentation/pages/BenefitsPage';
