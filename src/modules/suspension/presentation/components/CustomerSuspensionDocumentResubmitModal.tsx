import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  DocumentUploadCard,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import { Upload } from 'lucide-react';
import type {
  ResubmitSuspensionDocumentItemDto,
  SuspensionDocumentResponseDto,
} from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

const SUSPENSION_RESUBMIT_LABELS: DocumentUploadCardLabels = {
  mandatoryBadge: 'Rechazado',
  uploadCta: 'Subir corrección',
};

interface CustomerSuspensionDocumentResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: SuspensionDocumentResponseDto[];
  onSuccess?: () => void;
}

export const CustomerSuspensionDocumentResubmitModal: React.FC<
  CustomerSuspensionDocumentResubmitModalProps
> = ({ isOpen, onClose, requestId, requestNumber, documents, onSuccess }) => {
  const { resubmitDocumentsUseCase } = useCustomerSuspensionProcessContext();
  const rejectedDocs = documents.filter(
    (d) => d.status.toUpperCase() === 'RECHAZADO',
  );

  const [filesByDocId, setFilesByDocId] = useState<Record<string, File>>({});
  const [observation, setObservation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFilesByDocId({});
    setObservation('');
  }, [isOpen]);

  const handleSubmit = async () => {
    const items: ResubmitSuspensionDocumentItemDto[] = [];
    for (const doc of rejectedDocs) {
      const f = filesByDocId[doc.documentId];
      if (f) {
        items.push({
          replacedDocumentId: doc.documentId,
          file: f,
          documentTypeCode: doc.documentTypeCode,
        });
      }
    }
    if (items.length === 0) return;

    setIsSubmitting(true);
    try {
      const res = await resubmitDocumentsUseCase.execute(requestId, {
        items,
        observation: observation.trim() || undefined,
      });
      MessageToastCustom(
        'success',
        res.transitionedToSubmitted
          ? '¡Documentos corregidos enviados! Su solicitud volvió a revisión.'
          : `Enviado. Quedan ${res.remainingRejectedCount} documento(s) por corregir.`,
        'Documentos reenviados',
      );
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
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
      title={`Corregir Documentos Observados — ${requestNumber}`}
      size="lg"
    >
      <div className="csp-stack">
        <div className="csp-doc-list">
          {rejectedDocs.map((doc, index) => (
            <DocumentUploadCard
              key={doc.documentId}
              requirement={{
                id: doc.documentId,
                title: doc.documentTypeName,
                description: doc.rejectionReason
                  ? `Observación: ${doc.rejectionReason}`
                  : 'Documento observado pendiente de corrección.',
                isMandatory: true,
                allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
                maxSizeMb: 10,
              }}
              index={index}
              accent="red"
              file={filesByDocId[doc.documentId]}
              disabled={isSubmitting}
              labels={SUSPENSION_RESUBMIT_LABELS}
              onSelectFile={(file) =>
                setFilesByDocId((prev) => ({
                  ...prev,
                  [doc.documentId]: file,
                }))
              }
              onRemoveFile={() =>
                setFilesByDocId((prev) => {
                  const next = { ...prev };
                  delete next[doc.documentId];
                  return next;
                })
              }
            />
          ))}
        </div>

        <div>
          <label className="csp-field-label">Nota opcional</label>
          <textarea
            className="csp-textarea"
            rows={2}
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Ej. Se adjunta última planilla cancelada actualizada..."
          />
        </div>

        <div className="csp-modal-footer">
          <Button
            size="sm"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            variant="primary"
            isLoading={isSubmitting}
            disabled={Object.keys(filesByDocId).length === 0}
            onClick={() => void handleSubmit()}
            leftIcon={<Upload size={14} />}
          >
            Enviar correcciones
          </Button>
        </div>
      </div>
    </Modal>
  );
};
