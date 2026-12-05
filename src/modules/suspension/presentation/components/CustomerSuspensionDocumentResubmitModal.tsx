import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { AlertTriangle, Upload } from 'lucide-react';
import type {
  ResubmitSuspensionDocumentItemDto,
  SuspensionDocumentResponseDto,
} from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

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
        {rejectedDocs.map((doc) => {
          const chosen = filesByDocId[doc.documentId];
          return (
            <div key={doc.documentId} className="csp-resubmit-card">
              <div className="csp-doc-row__title">
                <span>{doc.documentTypeName}</span>
                <span className="csp-pill csp-pill--danger">RECHAZADO</span>
              </div>
              {doc.rejectionReason && (
                <div className="csp-alert csp-alert--danger">
                  <div className="csp-alert__content">
                    <AlertTriangle size={14} />
                    <span>{doc.rejectionReason}</span>
                  </div>
                </div>
              )}
              <div className="csp-search-row">
                <label className="csp-file-drop">
                  <Upload size={14} />
                  <span>
                    {chosen
                      ? `Listo: ${chosen.name} (${(chosen.size / 1024).toFixed(1)} KB)`
                      : 'Seleccionar archivo corregido'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setFilesByDocId((prev) => ({
                        ...prev,
                        [doc.documentId]: f,
                      }));
                    }}
                  />
                </label>
              </div>
            </div>
          );
        })}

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
