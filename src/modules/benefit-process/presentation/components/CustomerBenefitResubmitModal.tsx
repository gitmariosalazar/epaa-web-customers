import React, { useMemo, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { Upload } from 'lucide-react';
import type {
  BenefitDocumentResponseDto,
  ResubmitBenefitDocumentItemDto,
} from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';
import { extractBenefitProcessErrorMessage } from '../../infrastructure/mappers/benefit-process-error.helper';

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
        {rejectedDocs.map((doc) => (
          <div key={doc.documentId} className="cbp-resubmit-card">
            <strong style={{ fontSize: '0.84rem' }}>
              {doc.documentTypeName}
            </strong>
            <span className="cbp-doc-row__reason">
              Motivo: {doc.rejectionReason || 'Documento observado'}
            </span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) =>
                handleFileChange(doc.documentId, e.target.files?.[0] ?? null)
              }
            />
          </div>
        ))}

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
