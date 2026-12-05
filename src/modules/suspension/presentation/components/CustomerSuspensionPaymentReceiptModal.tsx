import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { AlertTriangle, CreditCard, FileText, Upload } from 'lucide-react';
import type { SuspensionDocumentResponseDto } from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTS = new Set(['pdf', 'jpg', 'jpeg', 'png']);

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
    if (!selected) {
      setFile(null);
      return;
    }
    const ext = selected.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTS.has(ext)) {
      MessageToastCustom(
        'warning',
        'Adjunte su comprobante en formato PDF, JPG, JPEG o PNG.',
        'Formato inválido',
      );
      return;
    }
    if (selected.size > MAX_BYTES) {
      MessageToastCustom(
        'warning',
        'El comprobante supera el límite máximo de 5 MB.',
        'Tamaño excedido',
      );
      return;
    }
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

        <div className="csp-search-row">
          <label className="csp-file-drop">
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
            <Button size="xs" variant="outline" onClick={() => setFile(null)}>
              Quitar
            </Button>
          )}
        </div>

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
