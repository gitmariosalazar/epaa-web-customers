import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  FileText,
  Hash,
  History,
  RefreshCw,
} from 'lucide-react';
import type { SuspensionHistoryEntryResponseDto } from '../../domain/dto/suspension-process.dto';
import { useCustomerSuspensionProcessContext } from '../context/CustomerSuspensionProcessContext';
import { CustomerSuspensionTypeBadge } from '../components/CustomerSuspensionBadges';
import { formatSuspensionDate } from '../config/customerSuspensionConfig';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';
import '../styles/CustomerSuspensionProcess.css';

export const CustomerSuspensionHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { customerIdentity, getMyHistoryUseCase, getDocumentPreviewUseCase } =
    useCustomerSuspensionProcessContext();

  const [entries, setEntries] = useState<SuspensionHistoryEntryResponseDto[]>(
    [],
  );
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!customerIdentity.clientId) {
      setEntries([]);
      setTotal(0);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await getMyHistoryUseCase.execute(
        customerIdentity.clientId,
        50,
        0,
      );
      setEntries(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo cargar su historial de suspensiones.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [customerIdentity.clientId, getMyHistoryUseCase]);

  useEffect(() => {
    if (!customerIdentity.isLoading) {
      void loadHistory();
    }
  }, [customerIdentity.isLoading, loadHistory]);

  const handleOpenDoc = async (docId: string) => {
    try {
      const res = await getDocumentPreviewUseCase.execute(docId);
      if (res.downloadUrl) {
        window.open(res.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo abrir el documento de respaldo.',
        ),
        'Error',
      );
    }
  };

  return (
    <PageLayout>
      <div className="csp-page">
        <header className="csp-header">
          <div className="csp-header__left">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/suspension-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="csp-header__icon">
              <History size={22} />
            </div>
            <div>
              <h1 className="csp-header__title">
                Mi Historial de Suspensiones ({total})
              </h1>
              <p className="csp-header__subtitle">
                Registro histórico de suspensiones aplicadas en sus acometidas
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => void loadHistory()}
            leftIcon={<RefreshCw size={14} />}
          >
            Actualizar
          </Button>
        </header>

        <section className="csp-card">
          <div className="csp-card__body">
            {isLoading || customerIdentity.isLoading ? (
              <div className="csp-empty-box">
                <CircularProgress />
              </div>
            ) : error ? (
              <div className="csp-alert csp-alert--danger">
                <div className="csp-alert__content">
                  <AlertTriangle size={16} />
                  <span>{error}</span>
                </div>
              </div>
            ) : entries.length === 0 ? (
              <div className="csp-empty-box">
                No existen suspensiones aplicadas registradas en su historial.
              </div>
            ) : (
              <div className="csp-timeline">
                {entries.map((entry) => (
                  <div key={entry.historyId} className="csp-timeline-item">
                    <div className="csp-timeline-item__top">
                      <span>Acometida {entry.connectionId}</span>
                      <CustomerSuspensionTypeBadge
                        type={entry.suspensionType}
                      />
                      {entry.procedureNumber && (
                        <span className="csp-pill csp-pill--neutral">
                          <Hash size={11} /> {entry.procedureNumber}
                        </span>
                      )}
                    </div>
                    <span className="csp-timeline-item__comment">
                      {entry.previousStateName
                        ? `${entry.previousStateName} → ${entry.newStateName} · `
                        : ''}
                      {entry.reason}
                    </span>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="csp-timeline-item__date">
                        Efectiva: {formatSuspensionDate(entry.effectiveDate)}
                      </span>
                      {entry.documentId && (
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => void handleOpenDoc(entry.documentId!)}
                          leftIcon={<FileText size={12} />}
                          rightIcon={<ExternalLink size={11} />}
                        >
                          {entry.documentName || 'Ver respaldo'}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
