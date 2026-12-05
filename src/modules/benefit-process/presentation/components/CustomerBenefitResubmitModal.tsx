import React, { useMemo, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  DocumentUploadCard,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import { Upload } from 'lucide-react';
import type {
  BenefitDocumentResponseDto,
  ResubmitBenefitDocumentItemDto,
} from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';

const BENEFIT_RESUBMIT_LABELS: DocumentUploadCardLabels = {
  mandatoryBadge: 'Observado',
  uploadCta: 'Subir corrección',
};

interface CustomerBenefitResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: BenefitDocumentResponseDto[];
  onSuccess?: () => void;
}

export const CustomerBenefitResubmitModal: React.FC<
  CustomerBenefitResubmitModalProps
> = ({ isOpen, onClose, requestId, requestNumber, documents, onSuccess }) => {
  const { resubmitDocumentsUseCase } = useCustomerBenefitProcessContext();
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [observation, setObservation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const rejectedDocs = useMemo(
    () => documents.filter((d) => d.status.toUpperCase() === 'RECHAZADO'),
    [documents],
  );

  const handleFileChange = (docId: string, file: File | null) => {
    setSelectedFiles((prev) => {
      const next = { ...prev };
      if (file) next[docId] = file;
      else delete next[docId];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const items: ResubmitBenefitDocumentItemDto[] = [];
    for (const doc of rejectedDocs) {
      const file = selectedFiles[doc.documentId];
      if (!file) continue;
      items.push({
        replacedDocumentId: doc.documentId,
        file,
        documentTypeCode: doc.documentTypeCode,
      });
    }

    if (items.length === 0) {
      MessageToastCustom(
        'error',
        'Adjunte al menos un documento corregido.',
        'Archivo requerido',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await resubmitDocumentsUseCase.execute(requestId, {
        items,
        observation: observation.trim() || undefined,
      });
      MessageToastCustom(
        'success',
        res.transitionedToSubmitted
          ? 'Sus documentos corregidos fueron enviados para nueva revisión.'
          : `Se enviaron ${res.replacedCount} archivo(s). Aún quedan ${res.remainingRejectedCount} observado(s).`,
        'Documentos enviados',
      );
      setSelectedFiles({});
      setObservation('');
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractBenefitProcessErrorMessage(
          err,
          'No se pudieron enviar los documentos corregidos.',
        ),
        'Error al enviar',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Corregir Documentos — ${requestNumber}`}
      size="md"
    >
      <form className="cbp-stack" onSubmit={(e) => void handleSubmit(e)}>
        <div className="cbp-doc-list">
          {rejectedDocs.map((doc, index) => (
            <DocumentUploadCard
              key={doc.documentId}
              requirement={{
                id: doc.documentId,
                title: doc.documentTypeName,
                description: `Motivo: ${doc.rejectionReason || 'Documento observado'}`,
                isMandatory: true,
                allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
                maxSizeMb: 10,
              }}
              index={index}
              accent="emerald"
              file={selectedFiles[doc.documentId]}
              disabled={isSubmitting}
              labels={BENEFIT_RESUBMIT_LABELS}
              onSelectFile={(file) => handleFileChange(doc.documentId, file)}
              onRemoveFile={() => handleFileChange(doc.documentId, null)}
            />
          ))}
        </div>

        <div className="cbp-field">
          <label className="cbp-field__label">
            Comentario adicional (opcional)
          </label>
          <textarea
            className="cbp-textarea"
            rows={2}
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Ej. Se adjunta copia legible y vigente..."
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSubmitting || rejectedDocs.length === 0}
            leftIcon={<Upload size={14} />}
          >
            {isSubmitting ? 'Enviando...' : 'Enviar Correcciones'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
