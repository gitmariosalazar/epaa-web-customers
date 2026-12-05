/**
 * Mapper translating Customer Suspension requirement DTOs into the shared
 * domain-agnostic DocumentRequirementItem contract.
 */
import type { DocumentRequirementItem } from '@/shared/domain/models/DocumentUpload';
import type { SuspensionRequirementResponseDto } from '../../domain/dto/suspension-process.dto';

export function mapSuspensionRequirementToUploadItem(
  requirement: SuspensionRequirementResponseDto,
  isMandatoryAtIntake: boolean
): DocumentRequirementItem {
  return {
    id: requirement.requirementId,
    title: requirement.documentTypeName,
    description: requirement.description,
    note: requirement.note,
    isMandatory: isMandatoryAtIntake,
    cost: requirement.cost,
    allowedExtensions: requirement.allowedExtensions,
    maxSizeMb: requirement.maxSizeMb
  };
}
