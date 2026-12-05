import React, { useEffect, useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  Loader2,
} from 'lucide-react';
import type { OwnerDocumentResponseDto } from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { formatFileSize } from '../config/ownerProcessConfig';
import { OwnerDocumentStatusBadge } from './OwnerProcessStatusBadge';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

interface CustomerDocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: OwnerDocumentResponseDto | null;
}

export const CustomerDocumentPreviewModal: React.FC<
  CustomerDocumentPreviewModalProps
> = ({ isOpen, onClose, document: doc }) => {
  const { getUnifiedDocumentPreviewUseCase } = useCustomerOwnerProcessContext();

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !doc) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPreviewUrl(null);
    setMimeType(doc.mimeType || null);

    getUnifiedDocumentPreviewUseCase
      .execute(doc.documentId)
      .then((meta) => {
        if (cancelled) return;
        setPreviewUrl(meta.downloadUrl ?? null);
        setMimeType(meta.mime_type || doc.mimeType || null);
        if (!meta.downloadUrl) {
          setError('No se pudo obtener una URL temporal de vista previa.');
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          extractOwnerProcessErrorMessage(
            err,
            'No se pudo cargar la vista previa del documento.',
          ),
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, doc, getUnifiedDocumentPreviewUseCase]);

  if (!doc) return null;

  const isImage = Boolean(mimeType?.startsWith('image/'));
  const isPdf = Boolean(
    mimeType?.includes('pdf') ||
      doc.originalName.toLowerCase().endsWith('.pdf'),
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      headerColor="orange"
      icon={<FileText size={18} />}
      title={doc.documentTypeName}
      description={`${doc.originalName} · ${formatFileSize(doc.fileSizeBytes)}`}
      footer={
        <div className="cop-modal-footer">
          <OwnerDocumentStatusBadge status={doc.status} />
          <div className="cop-modal-footer__actions">
            {previewUrl && (
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cop-external-link"
              >
                <ExternalLink size={14} /> Abrir en pestaña nueva
              </a>
            )}
            <Button size="sm" variant="outline" onClick={onClose}>
              Cerrar
            </Button>
          </div>
        </div>
      }
    >
      <div className="cop-stack">
        {doc.rejectionReason && (
          <div className="cop-alert cop-alert--danger">
            <AlertTriangle size={16} />
            <span>
              <strong>Observación del analista:</strong> {doc.rejectionReason}
            </span>
          </div>
        )}

        <div className="cop-preview-box">
          {loading && (
            <div className="cop-preview-empty">
              <Loader2 size={24} className="cop-spin" />
              <span>Cargando documento...</span>
            </div>
          )}
          {!loading && error && (
            <div className="cop-preview-empty">
              <AlertTriangle size={24} />
              <span>{error}</span>
            </div>
          )}
          {!loading && !error && previewUrl && isImage && (
            <img
              src={previewUrl}
              alt={doc.originalName}
              className="cop-preview-img"
            />
          )}
          {!loading && !error && previewUrl && !isImage && isPdf && (
            <iframe
              src={previewUrl}
              title={doc.originalName}
              className="cop-preview-iframe"
            />
          )}
          {!loading && !error && previewUrl && !isImage && !isPdf && (
            <div className="cop-preview-empty">
              <FileText size={28} />
              <span>Archivo disponible para descarga.</span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cop-external-link"
              >
                <ExternalLink size={14} /> Descargar archivo
              </a>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
