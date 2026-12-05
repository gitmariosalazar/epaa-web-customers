// ============================================================
// PRESENTATION — RequisitoUploader (Module Adapter over DocumentUploadCard)
// Keeps the exact public props contract while delegating UI, drag-drop,
// preview, and validation to the shared DocumentUploadCard.
// ============================================================

import React, { useMemo } from 'react';
import {
  DocumentUploadCard,
  type DocumentRequirementItem,
  type DocumentUploadAccent,
  type DocumentUploadCardLabels,
  type IDocumentFileValidator
} from '@/shared/presentation/components/DocumentUploadCard';
import { ValidateDocumentoUseCase } from '../../application/usecases/ValidateDocumentoUseCase';
import type { DocumentoAdjunto } from '../../domain/models/DocumentoAdjunto';
import type { RequisitoTipo } from '../../domain/models/Tramite';

const validateUC = new ValidateDocumentoUseCase();

const ALLOWED_EXTENSIONS: readonly string[] = [
  'pdf',
  'jpg',
  'jpeg',
  'png',
  'webp'
];

const transactionFileValidator: IDocumentFileValidator = {
  validate(file) {
    const result = validateUC.execute(file as File);
    if (!result.valid) {
      return {
        valid: false,
        errorMessage: result.error ?? 'Archivo inválido'
      };
    }
    return { valid: true };
  }
};

const UPLOAD_LABEL: Record<RequisitoTipo, string> = {
  documento: 'Subir documento',
  pago: 'Subir comprobante de pago',
  formulario: 'Subir formulario completado'
};

const TIPO_ACCENT: Record<RequisitoTipo, DocumentUploadAccent> = {
  documento: 'blue',
  pago: 'amber',
  formulario: 'purple'
};

interface RequisitoUploaderProps {
  requisitoId: string;
  tipo: RequisitoTipo;
  descripcion: string;
  adjunto?: DocumentoAdjunto;
  onAttach: (requisitoId: string, file: File) => void;
  onRemove: (requisitoId: string) => void;
  disabled?: boolean;
}

export const RequisitoUploader: React.FC<RequisitoUploaderProps> = ({
  requisitoId,
  tipo,
  descripcion,
  adjunto,
  onRemove,
  onAttach,
  disabled = false
}) => {
  const requirement = useMemo<DocumentRequirementItem>(
    () => ({
      id: requisitoId,
      title: descripcion || UPLOAD_LABEL[tipo],
      isMandatory: true,
      allowedExtensions: ALLOWED_EXTENSIONS,
      maxSizeMb: 10
    }),
    [requisitoId, descripcion, tipo]
  );

  const labels = useMemo<DocumentUploadCardLabels>(
    () => ({
      uploadCta: UPLOAD_LABEL[tipo],
      readyStatus:
        adjunto?.estado === 'subiendo'
          ? 'Subiendo...'
          : adjunto?.estado === 'error'
            ? 'Error'
            : adjunto?.estado === 'subido'
              ? 'Listo'
              : 'Pendiente'
    }),
    [tipo, adjunto?.estado]
  );

  return (
    <DocumentUploadCard
      id={`uploader-${requisitoId}`}
      requirement={requirement}
      index={0}
      accent={TIPO_ACCENT[tipo]}
      file={adjunto?.file}
      disabled={disabled || adjunto?.estado === 'subiendo'}
      error={adjunto?.errorMsg ?? null}
      labels={labels}
      validator={transactionFileValidator}
      onSelectFile={(file) => onAttach(requisitoId, file)}
      onRemoveFile={() => onRemove(requisitoId)}
    />
  );
};
