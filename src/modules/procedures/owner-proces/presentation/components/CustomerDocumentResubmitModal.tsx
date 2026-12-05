import React, { useMemo, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  DocumentUploadCard,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import { CheckCircle2, RefreshCw, Upload } from 'lucide-react';
import type {
  OwnerDocumentResponseDto,
  ResubmitOwnerDocumentItemDto,
} from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

const RESUBMIT_CARD_LABELS: DocumentUploadCardLabels = {
  mandatoryBadge: 'Observado',
  uploadCta: 'Subir corrección'
};

interface CustomerDocumentResubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  documents: OwnerDocumentResponseDto[];
  onSuccess?: () => void;
}

/**
 * Permite al cliente reemplazar documentos rechazados cuando su solicitud
 * está en estado `DOCS_REJECTED`. Al completar todas las correcciones,
 * el trámite regresa automáticamente a `DOCS_SUBMITTED`.
 */
export const CustomerDocumentResubmitModal: React.FC<
  CustomerDocumentResubmitModalProps
> = ({ isOpen, onClose, requestId, requestNumber, documents, onSuccess }) => {
  const { resubmitDocumentsUseCase } = useCustomerOwnerProcessContext();

  const rejectedDocs = useMemo(
    () => documents.filter((d) => d.status.toUpperCase() === 'RECHAZADO'),
    [documents],
  );

  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [observation, setObservation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectFile = (docId: string, file: File | null) => {
    setSelectedFiles((prev) => {
      const next = { ...prev };
      if (file) {
        next[docId] = file;
      } else {
        delete next[docId];
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    const items: ResubmitOwnerDocumentItemDto[] = rejectedDocs
      .filter((doc) => Boolean(selectedFiles[doc.documentId]))
      .map((doc) => ({
        replacedDocumentId: doc.documentId,
        file: selectedFiles[doc.documentId],
        documentTypeCode: doc.documentTypeCode,
      }));

    if (items.length === 0) {
      MessageToastCustom(
        'warning',
        'Por favor seleccione al menos un archivo corregido antes de enviar.',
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
          ? '¡Documentos corregidos enviados! Su solicitud volvió a revisión documental.'
          : `Archivo(s) cargados. Aún le falta corregir ${res.remainingRejectedCount} documento(s).`,
        'Correcciones enviadas',
      );
      setSelectedFiles({});
      setObservation('');
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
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
      size="lg"
      headerColor="orange"
      icon={<RefreshCw size={18} />}
      title={`Corregir Documentos — ${requestNumber}`}
      description="Adjunte las versiones corregidas de los documentos observados. Cuando complete todos, su solicitud regresará automáticamente a revisión."
      footer={
        <div className="cop-modal-footer">
          <span className="cop-muted-inline">
            Listos: {Object.keys(selectedFiles).length} / {rejectedDocs.length}
          </span>
          <div className="cop-modal-footer__actions">
            <Button size="sm" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              size="sm"
              variant="primary"
              isLoading={isSubmitting}
              onClick={() => void handleSubmit()}
              leftIcon={<Upload size={14} />}
            >
              Enviar correcciones
            </Button>
          </div>
        </div>
      }
    >
      <div className="cop-stack">
        {rejectedDocs.length === 0 ? (
          <div className="cop-alert cop-alert--success">
            <CheckCircle2 size={16} />
            <span>No tiene documentos pendientes de corrección.</span>
          </div>
        ) : (
          <div className="cop-doc-list">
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
                  maxSizeMb: 10
                }}
                index={index}
                accent="amber"
                file={selectedFiles[doc.documentId]}
                disabled={isSubmitting}
                labels={RESUBMIT_CARD_LABELS}
                onSelectFile={(file) => handleSelectFile(doc.documentId, file)}
                onRemoveFile={() => handleSelectFile(doc.documentId, null)}
              />
            ))}
          </div>
        )}

        <div>
          <label className="cop-field-label">
            Comentario adicional (opcional)
          </label>
          <textarea
            className="cop-textarea"
            rows={2}
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Ej. Adjunto escritura legible y completa..."
          />
        </div>
      </div>
    </Modal>
  );
};
