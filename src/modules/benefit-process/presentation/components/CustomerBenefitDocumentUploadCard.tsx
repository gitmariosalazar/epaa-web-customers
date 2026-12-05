/**
 * CustomerBenefitDocumentUploadCard
 *
 * Thin module adapter bridging BenefitRequirementResponseDto + BenefitType
 * to the shared reusable DocumentUploadCard component.
 */
import React, { useMemo } from 'react';
import {
  DocumentUploadCard,
  type DocumentUploadAccent,
  type DocumentUploadBadge,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import type {
  BenefitRequirementResponseDto,
  BenefitType
} from '../../domain/dto/benefit-process.dto';
import { mapBenefitRequirementToUploadItem } from '../../infrastructure/mappers/benefit-requirement-upload.mapper';

export interface CustomerBenefitDocumentUploadCardProps {
  readonly requirement: BenefitRequirementResponseDto;
  readonly index: number;
  readonly stepNumber?: number;
  readonly benefitType: BenefitType;
  readonly file?: File | null;
  readonly disabled?: boolean;
  readonly error?: string | null;
  readonly extraBadges?: readonly DocumentUploadBadge[];
  readonly labels?: DocumentUploadCardLabels;
  readonly onSelectFile: (file: File) => void;
  readonly onRemoveFile: () => void;
}

export const CustomerBenefitDocumentUploadCard: React.FC<
  CustomerBenefitDocumentUploadCardProps
> = ({
  requirement,
  index,
  stepNumber,
  benefitType,
  file,
  disabled = false,
  error,
  extraBadges,
  labels,
  onSelectFile,
  onRemoveFile
}) => {
  const uploadRequirement = useMemo(
    () => mapBenefitRequirementToUploadItem(requirement),
    [requirement]
  );

  const accent: DocumentUploadAccent =
    benefitType === 'DISCAPACIDAD' ? 'purple' : 'emerald';

  return (
    <DocumentUploadCard
      requirement={uploadRequirement}
      index={index}
      stepNumber={stepNumber}
      file={file}
      disabled={disabled}
      accent={accent}
      error={error}
      extraBadges={extraBadges}
      labels={labels}
      onSelectFile={onSelectFile}
      onRemoveFile={onRemoveFile}
    />
  );
};
