import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  CreditCard,
  FileText,
  Upload,
} from 'lucide-react';
import type { OwnerDocumentResponseDto } from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_RECEIPT_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

interface CustomerPaymentReceiptUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestId: string;
  requestNumber: string;
  existingReceipt: OwnerDocumentResponseDto | null;
  defaultPaymentReference?: string;
  onSuccess?: () => void;
}

export const CustomerPaymentReceiptUploadModal: React.FC<
  CustomerPaymentReceiptUploadModalProps
> = ({
  isOpen,
  onClose,
  requestId,
  requestNumber,
  existingReceipt,
  defaultPaymentReference = '',
  onSuccess,
}) => {
  const { uploadPaymentReceiptUseCase } = useCustomerOwnerProcessContext();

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
    if (!selected) {
      setFile(null);
      return;
    }
    const ext = selected.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_RECEIPT_EXTENSIONS.has(ext)) {
      MessageToastCustom(
        'warning',
        'Formato no permitido. Suba su comprobante en formato PDF, JPG, JPEG o PNG.',
        'Formato inválido',
      );
      return;
    }
    if (selected.size > MAX_RECEIPT_SIZE_BYTES) {
      MessageToastCustom(
        'warning',
        `El archivo "${selected.name}" supera el límite máximo permitido de 5 MB.`,
        'Tamaño excedido',
      );
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async () => {
    if (!file) {
      MessageToastCustom(
        'warning',
        'Seleccione el archivo de su comprobante de pago antes de enviarlo.',
        'Archivo requerido',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await uploadPaymentReceiptUseCase.execute(requestId, {
        file,
        paymentReference: paymentReference.trim() || undefined,
        observation: observation.trim() || undefined,
      });

      MessageToastCustom(
        'success',
        res.replacedPreviousReceipt
          ? '¡Nuevo comprobante enviado! Recaudación verificará su pago.'
          : '¡Comprobante de pago enviado! Recaudación verificará su pago y le notificaremos.',
        'Comprobante enviado',
      );
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo enviar su comprobante de pago.',
        ),
        'Error al enviar',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isReplacingRejected =
    existingReceipt?.status.toUpperCase() === 'RECHAZADO';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${existingReceipt ? 'Subir Nuevo' : 'Subir'} Comprobante de Pago — ${requestNumber}`}
      size="md"
    >
      <div className="cop-stack">
        {isReplacingRejected && existingReceipt && (
          <div className="cop-alert cop-alert--danger">
            <div className="cop-alert__content">
              <AlertTriangle size={16} />
              <div>
                <strong>Su comprobante anterior fue rechazado:</strong>{' '}
                {existingReceipt.rejectionReason ||
                  'Por favor cargue una nueva copia clara y legible del comprobante.'}
              </div>
            </div>
          </div>
        )}

        <div className="cop-alert cop-alert--info">
          <div className="cop-alert__content">
            <CreditCard size={16} />
            <span>
              Adjunte la foto o PDF de su comprobante de depósito, transferencia
              o pago en ventanilla (formatos <strong>PDF, JPG, JPEG, PNG</strong>
              , máx. <strong>5 MB</strong>).
            </span>
          </div>
        </div>

        <div>
          <label className="cop-field-label">
            Archivo del Comprobante de Pago *
          </label>
          <div className="cop-search-row">
            <label className="cop-file-drop">
              <Upload size={15} />
              <span>
                {file
                  ? `Listo: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`
                  : 'Seleccionar comprobante desde su dispositivo'}
              </span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <Button
                size="xs"
                variant="outline"
                onClick={() => setFile(null)}
              >
                Quitar
              </Button>
            )}
          </div>
        </div>

        <Input
          label="Número de Referencia / Depósito (opcional)"
          size="small"
          leftIcon={<FileText size={14} />}
          value={paymentReference}
          onChange={(e) => setPaymentReference(e.target.value)}
          placeholder="Ej. DEP-2026-009845"
        />

        <div>
          <label className="cop-field-label">Observación (opcional)</label>
          <textarea
            className="cop-textarea"
            rows={2}
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Ej. Pago realizado por transferencia Banco Pichincha..."
          />
        </div>

        <div className="cop-modal-footer">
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
