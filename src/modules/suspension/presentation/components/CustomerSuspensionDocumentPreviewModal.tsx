import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { AlertTriangle, ExternalLink, Loader2 } from 'lucide-react';
import type { SuspensionDocumentResponseDto } from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

interface CustomerSuspensionDocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: SuspensionDocumentResponseDto | null;
}

export const CustomerSuspensionDocumentPreviewModal: React.FC<
  CustomerSuspensionDocumentPreviewModalProps
> = ({ isOpen, onClose, document }) => {
  const { getDocumentPreviewUseCase } = useCustomerSuspensionProcessContext();
  const [url, setUrl] = useState<string | null>(null);
  const [mime, setMime] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !document) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setUrl(null);
    setMime(document.mimeType || null);

    getDocumentPreviewUseCase
      .execute(document.documentId)
      .then((res) => {
        if (cancelled) return;
        setUrl(res.downloadUrl ?? null);
        setMime(res.mime_type || document.mimeType || null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          extractSuspensionProcessErrorMessage(
            err,
            'No se pudo obtener vista previa del archivo.',
          ),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, document, getDocumentPreviewUseCase]);

  if (!document) return null;

  const isPdf = (mime ?? '').toLowerCase().includes('pdf');
  const isImage = (mime ?? '').toLowerCase().startsWith('image/');

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${document.documentTypeName} — ${document.originalName}`}
      size="lg"
    >
      <div className="csp-stack">
        <div
          style={{
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            overflow: 'hidden',
            minHeight: '320px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15,23,42,0.03)',
          }}
        >
          {loading ? (
            <div className="csp-empty-box" style={{ border: 'none' }}>
              <Loader2 size={20} className="csp-spin" /> Cargando archivo...
            </div>
          ) : error ? (
            <div className="csp-alert csp-alert--warning" style={{ margin: '1rem' }}>
              <div className="csp-alert__content">
                <AlertTriangle size={16} />
                <span>{error}</span>
              </div>
            </div>
          ) : url && isPdf ? (
            <iframe
              src={url}
              title={document.originalName}
              style={{ width: '100%', height: '420px', border: 'none' }}
            />
          ) : url && isImage ? (
            <img
              src={url}
              alt={document.originalName}
              style={{ maxWidth: '100%', maxHeight: '420px', objectFit: 'contain' }}
            />
          ) : (
            <div className="csp-empty-box" style={{ border: 'none' }}>
              Vista previa no disponible.
            </div>
          )}
        </div>

        <div className="csp-modal-footer">
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="csp-external-link"
            >
              <ExternalLink size={14} /> Abrir en nueva pestaña
            </a>
          ) : (
            <span />
          )}
          <Button size="sm" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
    </Modal>
  );
};
