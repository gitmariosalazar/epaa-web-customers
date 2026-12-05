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
import type { BenefitPersonType } from '../../domain/dto/benefit-process.dto';
import type { CustomerBenefitProcessRepository } from '../../domain/repositories/CustomerBenefitProcessRepository';
import { CustomerBenefitProcessRepositoryImpl } from '../../infrastructure/repositories/CustomerBenefitProcessRepositoryImpl';
import {
  GetCustomerBenefitDocumentPreviewUseCase,
  GetCustomerBenefitRequestDetailUseCase,
  GetCustomerBenefitRequirementsUseCase,
  GetCustomerConnectionBenefitStatusUseCase,
  GetMyBenefitRecordsUseCase,
  ListMyBenefitRequestsUseCase,
  ListMyOwnedConnectionsForBenefitUseCase,
  ResubmitCustomerBenefitDocumentsUseCase,
  SubmitCustomerBenefitRequestUseCase,
} from '../../application/usecases/CustomerBenefitUseCases';

export interface CustomerBenefitIdentity {
  clientId: string;
  fullName: string;
  personType: BenefitPersonType;
  email: string;
  isLoading: boolean;
}

export interface CustomerBenefitProcessContextValue {
  customerIdentity: CustomerBenefitIdentity;
  getRequirementsUseCase: GetCustomerBenefitRequirementsUseCase;
  listMyOwnedConnectionsUseCase: ListMyOwnedConnectionsForBenefitUseCase;
  getConnectionStatusUseCase: GetCustomerConnectionBenefitStatusUseCase;
  submitRequestUseCase: SubmitCustomerBenefitRequestUseCase;
  listMyRequestsUseCase: ListMyBenefitRequestsUseCase;
  getRequestDetailUseCase: GetCustomerBenefitRequestDetailUseCase;
  resubmitDocumentsUseCase: ResubmitCustomerBenefitDocumentsUseCase;
  getMyBenefitRecordsUseCase: GetMyBenefitRecordsUseCase;
  getDocumentPreviewUseCase: GetCustomerBenefitDocumentPreviewUseCase;
}

const CustomerBenefitProcessContext = createContext<
  CustomerBenefitProcessContextValue | undefined
>(undefined);

interface CustomerBenefitProcessProviderProps {
  children: ReactNode;
  repository?: CustomerBenefitProcessRepository;
}

export const CustomerBenefitProcessProvider: React.FC<
  CustomerBenefitProcessProviderProps
> = ({ children, repository }) => {
  const { user } = useAuth();

  const [customerIdentity, setCustomerIdentity] =
    useState<CustomerBenefitIdentity>(() => ({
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
            personType:
              user.isNaturalPerson === false ? 'JURIDICA' : 'NATURAL',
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
            personType:
              user.isNaturalPerson === false ? 'JURIDICA' : 'NATURAL',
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
    const repo = repository ?? new CustomerBenefitProcessRepositoryImpl();
    return {
      getRequirementsUseCase: new GetCustomerBenefitRequirementsUseCase(repo),
      listMyOwnedConnectionsUseCase:
        new ListMyOwnedConnectionsForBenefitUseCase(repo),
      getConnectionStatusUseCase: new GetCustomerConnectionBenefitStatusUseCase(
        repo,
      ),
      submitRequestUseCase: new SubmitCustomerBenefitRequestUseCase(repo),
      listMyRequestsUseCase: new ListMyBenefitRequestsUseCase(repo),
      getRequestDetailUseCase: new GetCustomerBenefitRequestDetailUseCase(repo),
      resubmitDocumentsUseCase: new ResubmitCustomerBenefitDocumentsUseCase(
        repo,
      ),
      getMyBenefitRecordsUseCase: new GetMyBenefitRecordsUseCase(repo),
      getDocumentPreviewUseCase: new GetCustomerBenefitDocumentPreviewUseCase(
        repo,
      ),
    };
  }, [repository]);

  const value = useMemo<CustomerBenefitProcessContextValue>(
    () => ({
      customerIdentity,
      ...useCases,
    }),
    [customerIdentity, useCases],
  );

  return (
    <CustomerBenefitProcessContext.Provider value={value}>
      {children}
    </CustomerBenefitProcessContext.Provider>
  );
};

export function useCustomerBenefitProcessContext(): CustomerBenefitProcessContextValue {
  const ctx = useContext(CustomerBenefitProcessContext);
  if (!ctx) {
    throw new Error(
      'useCustomerBenefitProcessContext debe utilizarse dentro de CustomerBenefitProcessProvider',
    );
  }
  return ctx;
}
