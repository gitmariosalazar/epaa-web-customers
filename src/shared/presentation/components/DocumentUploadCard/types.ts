/**
 * Presentation contracts for the reusable DocumentUploadCard component.
 */
import type {
  DocumentRequirementItem,
  DocumentUploadBadge
} from '@/shared/domain/models/DocumentUpload';
import type { IDocumentFileValidator } from '@/shared/domain/services/IDocumentFileValidator';
import type { ILocalFilePreviewService } from '@/shared/domain/services/ILocalFilePreviewService';

export type DocumentUploadAccent =
  | 'emerald'
  | 'purple'
  | 'red'
  | 'amber'
  | 'blue'
  | 'indigo';

export interface DocumentUploadCardLabels {
  readonly mandatoryBadge?: string;
  readonly optionalBadge?: string;
  readonly uploadedBadge?: string;
  readonly uploadCta?: string;
  readonly draggingCta?: string;
  readonly dragHint?: string;
  readonly maxSizePrefix?: string;
  readonly readyStatus?: string;
  readonly previewAction?: string;
  readonly replaceAction?: string;
  readonly removeActionTitle?: string;
  readonly fallbackExtensionLabel?: string;
}

export interface ResolvedDocumentUploadCardLabels {
  readonly mandatoryBadge: string;
  readonly optionalBadge: string;
  readonly uploadedBadge: string;
  readonly uploadCta: string;
  readonly draggingCta: string;
  readonly dragHint: string;
  readonly maxSizePrefix: string;
  readonly readyStatus: string;
  readonly previewAction: string;
  readonly replaceAction: string;
  readonly removeActionTitle: string;
  readonly fallbackExtensionLabel: string;
}

export const DEFAULT_DOCUMENT_UPLOAD_LABELS: ResolvedDocumentUploadCardLabels =
  {
    mandatoryBadge: 'Obligatorio',
    optionalBadge: 'Opcional',
    uploadedBadge: 'Cargado',
    uploadCta: 'Subir documento',
    draggingCta: 'Suelta el archivo aquí',
    dragHint: 'o arrastra aquí',
    maxSizePrefix: 'Máx.',
    readyStatus: 'Listo',
    previewAction: 'Ver',
    replaceAction: 'Cambiar',
    removeActionTitle: 'Quitar archivo',
    fallbackExtensionLabel: 'ARCHIVO'
  };

export interface DocumentUploadCardProps {
  readonly id?: string;
  readonly requirement: DocumentRequirementItem;
  readonly index: number;
  readonly stepNumber?: number;
  readonly file?: File | null;
  readonly disabled?: boolean;
  readonly accent?: DocumentUploadAccent;
  readonly error?: string | null;
  readonly extraBadges?: readonly DocumentUploadBadge[];
  readonly labels?: DocumentUploadCardLabels;
  readonly validator?: IDocumentFileValidator;
  readonly previewService?: ILocalFilePreviewService;
  readonly onSelectFile: (file: File) => void;
  readonly onRemoveFile: () => void;
  readonly onPreviewFile?: (file: File) => void;
  readonly onValidationError?: (message: string) => void;
  readonly className?: string;
}
