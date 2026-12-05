import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { GetProfileUseCase } from '@/modules/settings/application/usecases/GetProfileUseCase';
import { UserRepositoryImpl } from '@/modules/settings/infrastructure/repositories/UserRepositoryImpl';
import type { OwnerPersonType } from '../../domain/dto/owner-process.dto';
import type { CustomerOwnerProcessRepository } from '../../domain/repositories/CustomerOwnerProcessRepository';
import { CustomerOwnerProcessRepositoryImpl } from '../../infrastructure/repositories/CustomerOwnerProcessRepositoryImpl';
import { GetOwnerRequirementsUseCase } from '../../application/usecases/GetOwnerRequirementsUseCase';
import { GetCurrentOwnerUseCase } from '../../application/usecases/GetCurrentOwnerUseCase';
import { ListMyOwnedConnectionsUseCase } from '../../application/usecases/ListMyOwnedConnectionsUseCase';
import { SubmitOwnerChangeRequestUseCase } from '../../application/usecases/SubmitOwnerChangeRequestUseCase';
import { ListMyOwnerChangeRequestsUseCase } from '../../application/usecases/ListMyOwnerChangeRequestsUseCase';
import { GetOwnerChangeRequestDetailUseCase } from '../../application/usecases/GetOwnerChangeRequestDetailUseCase';
import { ResubmitOwnerChangeDocumentsUseCase } from '../../application/usecases/ResubmitOwnerChangeDocumentsUseCase';
import { UploadOwnerPaymentReceiptUseCase } from '../../application/usecases/UploadOwnerPaymentReceiptUseCase';
import {
  GetMyOwnerHistoryUseCase,
  GetUnifiedDocumentPreviewUseCase,
} from '../../application/usecases/GetMyOwnerHistoryUseCase';

export interface CustomerProfileIdentity {
  clientId: string;
  fullName: string;
  personType: OwnerPersonType;
  email: string;
  isLoading: boolean;
}

export interface CustomerOwnerProcessContextValue {
  customerIdentity: CustomerProfileIdentity;
  getRequirementsUseCase: GetOwnerRequirementsUseCase;
  getCurrentOwnerUseCase: GetCurrentOwnerUseCase;
  listMyOwnedConnectionsUseCase: ListMyOwnedConnectionsUseCase;
  submitRequestUseCase: SubmitOwnerChangeRequestUseCase;
  listMyRequestsUseCase: ListMyOwnerChangeRequestsUseCase;
  getRequestDetailUseCase: GetOwnerChangeRequestDetailUseCase;
  resubmitDocumentsUseCase: ResubmitOwnerChangeDocumentsUseCase;
  uploadPaymentReceiptUseCase: UploadOwnerPaymentReceiptUseCase;
  getMyOwnerHistoryUseCase: GetMyOwnerHistoryUseCase;
  getUnifiedDocumentPreviewUseCase: GetUnifiedDocumentPreviewUseCase;
}

const CustomerOwnerProcessContext = createContext<
  CustomerOwnerProcessContextValue | undefined
>(undefined);

interface CustomerOwnerProcessProviderProps {
  children: ReactNode;
  repository?: CustomerOwnerProcessRepository;
}

export const CustomerOwnerProcessProvider: React.FC<
  CustomerOwnerProcessProviderProps
> = ({ children, repository }) => {
  const { user } = useAuth();

  const [customerIdentity, setCustomerIdentity] =
    useState<CustomerProfileIdentity>(() => ({
      clientId: user?.cardId || user?.username || '',
      fullName:
        `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() ||
        user?.username ||
        '',
      personType: user?.isNaturalPerson === false ? 'JURIDICA' : 'NATURAL',
      email: user?.email || '',
      isLoading: Boolean(user?.username),
    }));

  const profileUseCase = useMemo(
    () => new GetProfileUseCase(new UserRepositoryImpl()),
    [],
  );

  useEffect(() => {
    const fallbackClientId = user?.cardId || user?.username || '';
    const fallbackName =
      `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() ||
      fallbackClientId;

    if (!user?.username) {
      setCustomerIdentity({
        clientId: fallbackClientId,
        fullName: fallbackName,
        personType: user?.isNaturalPerson === false ? 'JURIDICA' : 'NATURAL',
        email: user?.email || '',
        isLoading: false,
      });
      return;
    }

    let cancelled = false;
    setCustomerIdentity((prev) => ({
      ...prev,
      clientId: prev.clientId || fallbackClientId,
      fullName: prev.fullName || fallbackName,
      isLoading: true,
    }));

    profileUseCase
      .execute(user.username)
      .then((profile) => {
        if (cancelled) return;
        if (!profile) {
          setCustomerIdentity({
            clientId: fallbackClientId,
            fullName: fallbackName,
            personType: user.isNaturalPerson === false ? 'JURIDICA' : 'NATURAL',
            email: user.email || '',
            isLoading: false,
          });
          return;
        }
        const isCompany = Boolean(profile.company);
        const resolvedName = isCompany
          ? profile.company?.businessName ||
            profile.company?.commercialName ||
            fallbackName
          : `${profile.person?.firstName ?? ''} ${profile.person?.lastName ?? ''}`.trim() ||
            fallbackName;

        setCustomerIdentity({
          clientId: profile.username || fallbackClientId,
          fullName: resolvedName,
          personType: isCompany ? 'JURIDICA' : 'NATURAL',
          email: profile.email || user.email || '',
          isLoading: false,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setCustomerIdentity({
            clientId: fallbackClientId,
            fullName: fallbackName,
            personType: user.isNaturalPerson === false ? 'JURIDICA' : 'NATURAL',
            email: user.email || '',
            isLoading: false,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user, profileUseCase]);

  const useCases = useMemo(() => {
    const repo = repository ?? new CustomerOwnerProcessRepositoryImpl();
    return {
      getRequirementsUseCase: new GetOwnerRequirementsUseCase(repo),
      getCurrentOwnerUseCase: new GetCurrentOwnerUseCase(repo),
      listMyOwnedConnectionsUseCase: new ListMyOwnedConnectionsUseCase(repo),
      submitRequestUseCase: new SubmitOwnerChangeRequestUseCase(repo),
      listMyRequestsUseCase: new ListMyOwnerChangeRequestsUseCase(repo),
      getRequestDetailUseCase: new GetOwnerChangeRequestDetailUseCase(repo),
      resubmitDocumentsUseCase: new ResubmitOwnerChangeDocumentsUseCase(repo),
      uploadPaymentReceiptUseCase: new UploadOwnerPaymentReceiptUseCase(repo),
      getMyOwnerHistoryUseCase: new GetMyOwnerHistoryUseCase(repo),
      getUnifiedDocumentPreviewUseCase: new GetUnifiedDocumentPreviewUseCase(
        repo,
      ),
    };
  }, [repository]);

  const value = useMemo<CustomerOwnerProcessContextValue>(
    () => ({
      customerIdentity,
      ...useCases,
    }),
    [customerIdentity, useCases],
  );

  return (
    <CustomerOwnerProcessContext.Provider value={value}>
      {children}
    </CustomerOwnerProcessContext.Provider>
  );
};

export function useCustomerOwnerProcessContext(): CustomerOwnerProcessContextValue {
  const ctx = useContext(CustomerOwnerProcessContext);
  if (!ctx) {
    throw new Error(
      'useCustomerOwnerProcessContext debe utilizarse dentro de CustomerOwnerProcessProvider',
    );
  }
  return ctx;
}
