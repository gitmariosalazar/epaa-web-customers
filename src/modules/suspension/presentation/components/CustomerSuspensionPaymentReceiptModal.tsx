import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  DocumentUploadCard,
  type DocumentRequirementItem,
  type DocumentUploadCardLabels
} from '@/shared/presentation/components/DocumentUploadCard';
import { AlertTriangle, CreditCard, FileText, Upload } from 'lucide-react';
import type { SuspensionDocumentResponseDto } from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

const SUSPENSION_RECEIPT_REQUIREMENT: DocumentRequirementItem = {
  id: 'suspension-payment-receipt',
  title: 'Comprobante de Pago de Tasa ($25.00)',
  description:
    'Foto o PDF legible del comprobante de pago de la tasa administrativa de suspensión.',
  isMandatory: true,
  cost: 25,
  allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
  maxSizeMb: 5,
};

const SUSPENSION_RECEIPT_LABELS: DocumentUploadCardLabels = {
  uploadCta: 'Subir comprobante',
};

interface CustomerSuspensionPaymentReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  existingReceipt: SuspensionDocumentResponseDto | null;
  defaultPaymentReference?: string;
  onSuccess?: () => void;
}

export const CustomerSuspensionPaymentReceiptModal: React.FC<
  CustomerSuspensionPaymentReceiptModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  existingReceipt,
  defaultPaymentReference = '',
  onSuccess,
}) => {
  const { uploadPaymentReceiptUseCase } = useCustomerSuspensionProcessContext();
  const [file, setFile] = useState<File | null>(null);
  const [paymentReference, setPaymentReference] = useState(
    defaultPaymentReference,
  );
  const [observation, setObservation] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setFile(null);
    setPaymentReference(defaultPaymentReference);
    setObservation('');
  }, [isOpen, defaultPaymentReference]);

  const handleSelectFile = (selected: File | null) => {
    setFile(selected);
  };

  const handleSubmit = async () => {
    if (!file) return;
    setIsSubmitting(true);
    try {
      await uploadPaymentReceiptUseCase.execute(requestId, {
        file,
        paymentReference: paymentReference.trim() || undefined,
        observation: observation.trim() || undefined,
      });
      MessageToastCustom(
        'success',
        '¡Comprobante de tasa ($25.00) enviado! Recaudación verificará su pago y le notificaremos.',
        'Comprobante enviado',
      );
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo subir su comprobante de pago.',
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
      title={`${existingReceipt ? 'Subir Nuevo' : 'Subir'} Comprobante de Tasa ($25.00) — ${requestNumber}`}
      size="md"
    >
      <div className="csp-stack">
        {existingReceipt?.status.toUpperCase() === 'RECHAZADO' && (
          <div className="csp-alert csp-alert--danger">
            <div className="csp-alert__content">
              <AlertTriangle size={16} />
              <div>
                <strong>Su comprobante anterior fue rechazado:</strong>{' '}
                {existingReceipt.rejectionReason}
              </div>
            </div>
          </div>
        )}

        <div className="csp-alert csp-alert--info">
          <div className="csp-alert__content">
            <CreditCard size={16} />
            <span>
              Adjunte la foto o PDF del comprobante de pago de la tasa
              administrativa de suspensión (<strong>$25.00</strong>). Formatos:
              PDF, JPG, PNG (máx. 5 MB).
            </span>
          </div>
        </div>

        <DocumentUploadCard
          requirement={SUSPENSION_RECEIPT_REQUIREMENT}
          index={0}
          accent="red"
          file={file}
          disabled={isSubmitting}
          labels={SUSPENSION_RECEIPT_LABELS}
          onSelectFile={(selected) => handleSelectFile(selected)}
          onRemoveFile={() => handleSelectFile(null)}
        />

        <Input
          label="N° Comprobante / Depósito (opcional)"
          size="small"
          leftIcon={<FileText size={14} />}
          value={paymentReference}
          onChange={(e) => setPaymentReference(e.target.value)}
          placeholder="Ej. DEP-2026-00145"
        />

        <div>
          <label className="csp-field-label">Observación (opcional)</label>
          <textarea
            className="csp-textarea"
            rows={2}
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Ej. Cancelado en ventanilla EPAA-AA / transferencia bancaria..."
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
            disabled={!file}
            onClick={() => void handleSubmit()}
            leftIcon={<Upload size={14} />}
          >
            Enviar comprobante
          </Button>
        </div>
      </div>
    </Modal>
  );
};
