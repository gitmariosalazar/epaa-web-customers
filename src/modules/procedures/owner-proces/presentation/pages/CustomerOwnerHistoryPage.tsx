import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import {
  AlertTriangle,
  ArrowLeft,
  History,
  RefreshCw,
} from 'lucide-react';
import type { OwnerHistoryEntryResponseDto } from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { CustomerOwnerKardexTimeline } from '../components/CustomerOwnerKardexTimeline';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';
import '../styles/CustomerOwnerProcess.css';

export const CustomerOwnerHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { customerIdentity, getMyOwnerHistoryUseCase } =
    useCustomerOwnerProcessContext();

  const [entries, setEntries] = useState<OwnerHistoryEntryResponseDto[]>([]);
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
      const res = await getMyOwnerHistoryUseCase.execute(
        customerIdentity.clientId,
        50,
        0,
      );
      setEntries(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo cargar su historial de titularidad.',
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [customerIdentity.clientId, getMyOwnerHistoryUseCase]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return (
    <PageLayout>
      <div className="cop-page">
        <header className="cop-header">
          <div className="cop-header__left">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/owner-process/list')}
              leftIcon={<ArrowLeft size={14} />}
            >
              Volver
            </Button>
            <div className="cop-header__icon">
              <History size={22} />
            </div>
            <div>
              <h1 className="cop-header__title">
                Mi Historial de Titularidades ({total})
              </h1>
              <p className="cop-header__subtitle">
                Acometidas registradas histórica o actualmente a nombre de{' '}
                <strong>
                  {customerIdentity.fullName || customerIdentity.clientId}
                </strong>
              </p>
            </div>
          </div>

          <div className="cop-header__actions">
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadHistory()}
              leftIcon={<RefreshCw size={14} />}
            >
              Actualizar
            </Button>
          </div>
        </header>

        <section className="cop-card">
          <div className="cop-card__body">
            {isLoading || customerIdentity.isLoading ? (
              <div className="cop-empty-box">
                <CircularProgress />
              </div>
            ) : error ? (
              <div className="cop-alert cop-alert--danger">
                <div className="cop-alert__content">
                  <AlertTriangle size={16} />
                  <span>{error}</span>
                </div>
              </div>
            ) : (
              <CustomerOwnerKardexTimeline entries={entries} />
            )}
          </div>
        </section>
      </div>
    </PageLayout>
  );
};
