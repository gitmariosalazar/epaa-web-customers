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
import type { SuspensionPersonType } from '../../domain/dto/suspension-process.dto';
import type { CustomerSuspensionProcessRepository } from '../../domain/repositories/CustomerSuspensionProcessRepository';
import { CustomerSuspensionProcessRepositoryImpl } from '../../infrastructure/repositories/CustomerSuspensionProcessRepositoryImpl';
import {
  GetCustomerSuspensionDocumentPreviewUseCase,
  GetCustomerSuspensionRequestDetailUseCase,
  GetCustomerSuspensionRequirementsUseCase,
  GetMySuspensionHistoryUseCase,
  ListMyOwnedConnectionsForSuspensionUseCase,
  ListMySuspensionRequestsUseCase,
  ResubmitCustomerSuspensionDocumentsUseCase,
  SubmitCustomerSuspensionRequestUseCase,
  UploadCustomerSuspensionPaymentReceiptUseCase,
} from '../../application/usecases/CustomerSuspensionUseCases';

export interface CustomerSuspensionIdentity {
  clientId: string;
  fullName: string;
  personType: SuspensionPersonType;
  email: string;
  isLoading: boolean;
}

export interface CustomerSuspensionProcessContextValue {
  customerIdentity: CustomerSuspensionIdentity;
  getRequirementsUseCase: GetCustomerSuspensionRequirementsUseCase;
  listMyOwnedConnectionsUseCase: ListMyOwnedConnectionsForSuspensionUseCase;
  submitRequestUseCase: SubmitCustomerSuspensionRequestUseCase;
  listMyRequestsUseCase: ListMySuspensionRequestsUseCase;
  getRequestDetailUseCase: GetCustomerSuspensionRequestDetailUseCase;
  resubmitDocumentsUseCase: ResubmitCustomerSuspensionDocumentsUseCase;
  uploadPaymentReceiptUseCase: UploadCustomerSuspensionPaymentReceiptUseCase;
  getMyHistoryUseCase: GetMySuspensionHistoryUseCase;
  getDocumentPreviewUseCase: GetCustomerSuspensionDocumentPreviewUseCase;
}

const CustomerSuspensionProcessContext = createContext<
  CustomerSuspensionProcessContextValue | undefined
>(undefined);

interface CustomerSuspensionProcessProviderProps {
  children: ReactNode;
  repository?: CustomerSuspensionProcessRepository;
}

export const CustomerSuspensionProcessProvider: React.FC<
  CustomerSuspensionProcessProviderProps
> = ({ children, repository }) => {
  const { user } = useAuth();

  const [customerIdentity, setCustomerIdentity] =
    useState<CustomerSuspensionIdentity>(() => ({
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
    const repo = repository ?? new CustomerSuspensionProcessRepositoryImpl();
    return {
      getRequirementsUseCase: new GetCustomerSuspensionRequirementsUseCase(repo),
      listMyOwnedConnectionsUseCase:
        new ListMyOwnedConnectionsForSuspensionUseCase(repo),
      submitRequestUseCase: new SubmitCustomerSuspensionRequestUseCase(repo),
      listMyRequestsUseCase: new ListMySuspensionRequestsUseCase(repo),
      getRequestDetailUseCase: new GetCustomerSuspensionRequestDetailUseCase(
        repo,
      ),
      resubmitDocumentsUseCase: new ResubmitCustomerSuspensionDocumentsUseCase(
        repo,
      ),
      uploadPaymentReceiptUseCase:
        new UploadCustomerSuspensionPaymentReceiptUseCase(repo),
      getMyHistoryUseCase: new GetMySuspensionHistoryUseCase(repo),
      getDocumentPreviewUseCase:
        new GetCustomerSuspensionDocumentPreviewUseCase(repo),
    };
  }, [repository]);

  const value = useMemo<CustomerSuspensionProcessContextValue>(
    () => ({
      customerIdentity,
      ...useCases,
    }),
    [customerIdentity, useCases],
  );

  return (
    <CustomerSuspensionProcessContext.Provider value={value}>
      {children}
    </CustomerSuspensionProcessContext.Provider>
  );
};

export function useCustomerSuspensionProcessContext(): CustomerSuspensionProcessContextValue {
  const ctx = useContext(CustomerSuspensionProcessContext);
  if (!ctx) {
    throw new Error(
      'useCustomerSuspensionProcessContext debe utilizarse dentro de CustomerSuspensionProcessProvider',
    );
  }
  return ctx;
}
