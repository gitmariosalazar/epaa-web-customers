import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  FileText,
  Gauge,
  Hash,
  Loader2,
  ShieldCheck,
  User,
} from 'lucide-react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type { OwnerHistoryEntryResponseDto } from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { formatOwnerDate } from '../config/ownerProcessConfig';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

interface CustomerOwnerKardexTimelineProps {
  entries: OwnerHistoryEntryResponseDto[];
  emptyMessage?: string;
}

export const CustomerOwnerKardexTimeline: React.FC<
  CustomerOwnerKardexTimelineProps
> = ({
  entries,
  emptyMessage = 'Aún no tiene movimientos registrados en su historial de titularidad.',
}) => {
  const { getUnifiedDocumentPreviewUseCase } = useCustomerOwnerProcessContext();
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);

  const handleOpenDocument = async (documentId: string) => {
    setOpeningDocId(documentId);
    try {
      const meta = await getUnifiedDocumentPreviewUseCase.execute(documentId);
      if (meta.downloadUrl) {
        window.open(meta.downloadUrl, '_blank', 'noopener,noreferrer');
      } else {
        MessageToastCustom(
          'warning',
          'El documento de respaldo no está disponible para descarga temporal.',
          'Sin vista previa',
        );
      }
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo abrir el documento de respaldo.',
        ),
        'Error al abrir documento',
      );
    } finally {
      setOpeningDocId(null);
    }
  };

  if (entries.length === 0) {
    return <div className="cop-empty-box">{emptyMessage}</div>;
  }

  return (
    <div className="cop-kardex-list">
      {entries.map((entry) => (
        <div
          key={entry.ownerRecordId}
          className={`cop-kardex-card ${entry.isActive ? 'is-active' : ''}`}
        >
          <div className="cop-kardex-card__top">
            <div className="cop-kardex-card__owners">
              {entry.previousClientId && (
                <>
                  <span className="cop-kardex-owner cop-kardex-owner--prev">
                    <User size={13} />
                    {entry.previousClientName || entry.previousClientId}
                  </span>
                  <ArrowRight size={14} className="cop-muted-inline" />
                </>
              )}
              <span className="cop-kardex-owner">
                <ShieldCheck size={14} />
                {entry.currentClientName}
              </span>
            </div>
            <span
              className={`cop-pill ${
                entry.isActive ? 'cop-pill--success' : 'cop-pill--neutral'
              }`}
            >
              {entry.validityStatus}
            </span>
          </div>

          <div className="cop-kardex-card__meta">
            <span>
              <Hash size={12} /> Acometida: <strong>{entry.connectionId}</strong>
            </span>
            <span>
              <Calendar size={12} /> Desde: {formatOwnerDate(entry.startDate)}
            </span>
            <span>
              <Calendar size={12} /> Hasta:{' '}
              {entry.endDate ? formatOwnerDate(entry.endDate) : 'Vigente'}
            </span>
            {entry.meterNumber && (
              <span>
                <Gauge size={12} /> Medidor: {entry.meterNumber}
              </span>
            )}
            {entry.cutoffReading !== null && (
              <span>
                <Gauge size={12} /> Lectura corte: {entry.cutoffReading} m³
              </span>
            )}
            {entry.procedureNumber && (
              <span>
                <FileText size={12} /> Trámite: {entry.procedureNumber}
              </span>
            )}
          </div>

          {entry.supportDocument && (
            <div className="cop-kardex-card__note">
              <strong>Respaldo:</strong> {entry.supportDocument}
            </div>
          )}

          {entry.documentId && (
            <div className="cop-kardex-card__footer">
              <button
                type="button"
                className="cop-link-btn"
                disabled={openingDocId === entry.documentId}
                onClick={() => void handleOpenDocument(entry.documentId!)}
              >
                {openingDocId === entry.documentId ? (
                  <Loader2 size={13} className="cop-spin" />
                ) : (
                  <ExternalLink size={13} />
                )}
                <span>
                  Ver respaldo:{' '}
                  {entry.documentOriginalName || 'Documento adjunto'}
                </span>
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
