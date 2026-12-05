import { useCallback, useEffect, useState } from 'react';
import type { OwnerChangeRequestResponseDto } from '../../domain/dto/owner-process.dto';
import { useCustomerOwnerProcessContext } from '../context/CustomerOwnerProcessContext';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

export function useCustomerOwnerRequestDetailViewModel(requestId: string) {
  const { getRequestDetailUseCase } = useCustomerOwnerProcessContext();

  const [request, setRequest] = useState<OwnerChangeRequestResponseDto | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!requestId.trim()) {
      setError('Identificador de solicitud inválido.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const detail = await getRequestDetailUseCase.execute(requestId);
      setRequest(detail);
    } catch (err: unknown) {
      setError(
        extractOwnerProcessErrorMessage(
          err,
          'No se pudo cargar el detalle de su solicitud.',
        ),
      );
      setRequest(null);
    } finally {
      setIsLoading(false);
    }
  }, [requestId, getRequestDetailUseCase]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  return {
    request,
    isLoading,
    error,
    refresh: loadDetail,
  };
}
