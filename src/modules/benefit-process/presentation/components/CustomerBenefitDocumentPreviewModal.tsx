import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { Download } from 'lucide-react';
import type { BenefitDocumentResponseDto } from '../../domain/dto/benefit-process.dto';
import { useCustomerBenefitProcessContext } from '../context/CustomerBenefitProcessContext';

interface CustomerBenefitDocumentPreviewModalProps {
  document: BenefitDocumentResponseDto | null;
  onClose: () => void;
}

export const CustomerBenefitDocumentPreviewModal: React.FC<
  CustomerBenefitDocumentPreviewModalProps
> = ({ document, onClose }) => {
  const { getDocumentPreviewUseCase } = useCustomerBenefitProcessContext();
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!document) {
      setUrl(null);
      return;
    }
    let active = true;
    setLoading(true);
    getDocumentPreviewUseCase
      .execute(document.documentId)
      .then((res) => {
        if (active) setUrl(res.downloadUrl ?? null);
      })
      .catch(() => {
        if (active) setUrl(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [document, getDocumentPreviewUseCase]);

  const isImage = document?.mimeType?.startsWith('image/');

  return (
    <Modal
      isOpen={document !== null}
      onClose={onClose}
      title={document?.documentTypeName || 'Vista Previa'}
      size="lg"
    >
      <div className="cbp-stack">
        {url && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              <Download size={14} /> Abrir / Descargar archivo
            </a>
          </div>
        )}
        {loading ? (
          <div className="cbp-empty-box">
            <CircularProgress />
          </div>
        ) : url ? (
          isImage ? (
            <img
              src={url}
              alt={document?.originalName}
              style={{
                maxWidth: '100%',
                maxHeight: 460,
                objectFit: 'contain',
                borderRadius: 10,
              }}
            />
          ) : (
            <iframe
              title={document?.originalName}
              src={url}
              style={{
                width: '100%',
                height: 460,
                border: '1px solid var(--border-color, #e2e8f0)',
                borderRadius: 10,
              }}
            />
          )
        ) : (
          <div className="cbp-empty-box">
            No se pudo previsualizar el documento.
          </div>
        )}
      </div>
    </Modal>
  );
};
