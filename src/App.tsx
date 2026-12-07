import { Suspense, lazy } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom';
import {
  AuthProvider,
  useAuth,
} from '@/shared/presentation/context/AuthContext';
import { ThemeProvider } from '@/shared/presentation/context/ThemeContext';
import { LoginPage } from '@/modules/auth/presentation/pages/auth/LoginPage';
import { RegisterPage } from '@/modules/auth/presentation/pages/auth/RegisterPage';
import { DashboardLayout } from '@/shared/presentation/components/Layout/DashboardLayout';
import { CustomerOwnerProcessProvider } from '@/modules/procedures/owner-proces/presentation/context/CustomerOwnerProcessContext';
import { CustomerSuspensionProcessProvider } from '@/modules/suspension/presentation/context/CustomerSuspensionProcessContext';
import { CustomerBenefitProcessProvider } from '@/modules/benefit-process/presentation/context/CustomerBenefitProcessContext';
import { SolicitudesProvider } from '@/modules/procedures/solicitudes/presentation/context/SolicitudesContext';
import { ConnectionProvider } from './modules/connections/presentation/context/ConnectionContext';
import { IncidentProvider } from './modules/incidents/presentation/context/IncidentContext';
import { ReadingsProvider } from './modules/readings/presentation/context/ReadingsContext';
import { PaymentsProvider } from './modules/accounting/presentation/context/payments/PaymentsContext';
import { TramitesProvider } from './modules/procedures/transactions/presentation/context/TramitesContext';
import { WorkOrdersProvider } from './modules/work-orders/presentation/context/WorkOrdersContext';
import { ParamRedirect } from '@/shared/presentation/components/routing/ParamRedirect';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { VersionChecker } from '@/shared/presentation/components/VersionChecker/VersionChecker';
import { lazyNamed } from '@/shared/utils/lazyNamed';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { SeasonalProvider, SeasonalOverlay } from '@/shared/seasonal';
import './index.css';

// ── Lazy-loaded Pages (Code Splitting by Domain Module — SRP & OCP) ───────────
const UnAuthorizedPage = lazy(
  () => import('@/shared/presentation/components/unauthorized/UnAuthorizedPage'),
);
const SettingsPage = lazy(
  () => import('./shared/presentation/pages/settings/SettingsPage'),
);
const NotFoundPage = lazyNamed(
  () => import('@/shared/presentation/pages/not-found/NotFoundPage'),
  'NotFoundPage',
);

// Dashboard
const DashboardHome = lazyNamed(
  () => import('@/modules/dashboard/presentation/pages/dashboard/DashboardHome'),
  'DashboardHome',
);

// Profile, Security & Notifications
const ProfilePage = lazyNamed(
  () => import('@/modules/settings/presentation/pages/profile/ProfilePage'),
  'ProfilePage',
);
const UsersManagementPage = lazyNamed(
  () => import('@/modules/settings/presentation/pages/users/UsersManagementPage'),
  'UsersManagementPage',
);
const RolesManagementPage = lazyNamed(
  () => import('@/modules/settings/presentation/pages/roles/RolesManagementPage'),
  'RolesManagementPage',
);
const NotificationsPage = lazyNamed(
  () => import('@/modules/notifications/presentation/pages/NotificationsPage'),
  'NotificationsPage',
);

// Documents Module
const DocumentsListPage = lazyNamed(
  () => import('@/modules/documents/presentation/pages/DocumentsListPage'),
  'DocumentsListPage',
);
const DocumentsUploadPage = lazyNamed(
  () => import('@/modules/documents/presentation/pages/DocumentsUploadPage'),
  'DocumentsUploadPage',
);

// Work Orders Module
const AllWorkOrdersListPage = lazyNamed(
  () => import('@/modules/work-orders/presentation/pages/AllWorkOrdersListPage'),
  'AllWorkOrdersListPage',
);
const WorkOrdersListPage = lazyNamed(
  () => import('@/modules/work-orders/presentation/pages/WorkOrdersListPage'),
  'WorkOrdersListPage',
);
const WorkOrderSearchPage = lazyNamed(
  () => import('@/modules/work-orders/presentation/pages/WorkOrderSearchPage'),
  'WorkOrderSearchPage',
);
const WorkOrdersProcessPage = lazyNamed(
  () => import('@/modules/work-orders/presentation/pages/WorkOrdersProcessPage'),
  'WorkOrdersProcessPage',
);
const WorkOrderCreatePage = lazyNamed(
  () => import('@/modules/work-orders/presentation/pages/WorkOrderCreatePage'),
  'WorkOrderCreatePage',
);
const WorkOrderDetailPage = lazyNamed(
  () => import('@/modules/work-orders/presentation/pages/WorkOrderDetailPage'),
  'WorkOrderDetailPage',
);
const WorkOrderTrackingPage = lazyNamed(
  () => import('@/modules/work-orders/presentation/pages/WorkOrderTrackingPage'),
  'WorkOrderTrackingPage',
);

// Connections & Incidents
const ConnectionsPage = lazyNamed(
  () => import('./modules/connections/presentation/pages/ConnectionsPage'),
  'ConnectionsPage',
);
const ConnectionsMapPage = lazyNamed(
  () => import('./modules/connections/presentation/pages/ConnectionsMapPage'),
  'ConnectionsMapPage',
);
const ConnectionsDashboardPage = lazyNamed(
  () =>
    import('./modules/connections/presentation/pages/ConnectionsDashboardPage/ConnectionsDashboardPage'),
  'ConnectionsDashboardPage',
);
const IncidentsPage = lazyNamed(
  () => import('./modules/incidents/presentation/pages/IncidentsPage'),
  'IncidentsPage',
);
const CreateIncidentPage = lazyNamed(
  () => import('./modules/incidents/presentation/pages/CreateIncidentPage'),
  'CreateIncidentPage',
);

// Tramites & Procedures Catalog
const TramitesCatalogPage = lazyNamed(
  () =>
    import('./modules/procedures/transactions/presentation/pages/TramitesCatalogPage'),
  'TramitesCatalogPage',
);
const TramiteDetailPage = lazyNamed(
  () =>
    import('./modules/procedures/transactions/presentation/pages/TramiteDetailPage'),
  'TramiteDetailPage',
);
const AcometidasPage = lazyNamed(
  () => import('@/modules/acometidas-catalog/presentation/pages/AcometidasPage'),
  'AcometidasPage',
);
const BenefitsPage = lazyNamed(
  () => import('@/modules/procedures/benefits/presentation/pages/BenefitsPage'),
  'BenefitsPage',
);

// Owner Change Process (Trámite 3)
const CambioTitularPage = lazyNamed(
  () =>
    import('@/modules/procedures/owner-proces/presentation/pages/CambioTitularPage'),
  'CambioTitularPage',
);
const CustomerOwnerRequestsListPage = lazyNamed(
  () =>
    import('@/modules/procedures/owner-proces/presentation/pages/CustomerOwnerRequestsListPage'),
  'CustomerOwnerRequestsListPage',
);
const CustomerOwnerNewRequestPage = lazyNamed(
  () =>
    import('@/modules/procedures/owner-proces/presentation/pages/CustomerOwnerNewRequestPage'),
  'CustomerOwnerNewRequestPage',
);
const CustomerOwnerRequestDetailPage = lazyNamed(
  () =>
    import('@/modules/procedures/owner-proces/presentation/pages/CustomerOwnerRequestDetailPage'),
  'CustomerOwnerRequestDetailPage',
);
const CustomerOwnerHistoryPage = lazyNamed(
  () =>
    import('@/modules/procedures/owner-proces/presentation/pages/CustomerOwnerHistoryPage'),
  'CustomerOwnerHistoryPage',
);

// Suspension Process (Trámite 7)
const SuspensionPage = lazyNamed(
  () => import('@/modules/suspension/presentation/pages/SuspensionPage'),
  'SuspensionPage',
);
const CustomerSuspensionRequestsListPage = lazyNamed(
  () =>
    import('@/modules/suspension/presentation/pages/CustomerSuspensionRequestsListPage'),
  'CustomerSuspensionRequestsListPage',
);
const CustomerSuspensionNewRequestPage = lazyNamed(
  () =>
    import('@/modules/suspension/presentation/pages/CustomerSuspensionNewRequestPage'),
  'CustomerSuspensionNewRequestPage',
);
const CustomerSuspensionRequestDetailPage = lazyNamed(
  () =>
    import('@/modules/suspension/presentation/pages/CustomerSuspensionRequestDetailPage'),
  'CustomerSuspensionRequestDetailPage',
);
const CustomerSuspensionHistoryPage = lazyNamed(
  () =>
    import('@/modules/suspension/presentation/pages/CustomerSuspensionHistoryPage'),
  'CustomerSuspensionHistoryPage',
);

// Benefit Process (Trámites 5 y 6)
const CustomerBenefitRequestsListPage = lazyNamed(
  () =>
    import('@/modules/benefit-process/presentation/pages/CustomerBenefitRequestsListPage'),
  'CustomerBenefitRequestsListPage',
);
const CustomerBenefitNewRequestPage = lazyNamed(
  () =>
    import('@/modules/benefit-process/presentation/pages/CustomerBenefitNewRequestPage'),
  'CustomerBenefitNewRequestPage',
);
const CustomerBenefitRequestDetailPage = lazyNamed(
  () =>
    import('@/modules/benefit-process/presentation/pages/CustomerBenefitRequestDetailPage'),
  'CustomerBenefitRequestDetailPage',
);
const CustomerBenefitHistoryPage = lazyNamed(
  () =>
    import('@/modules/benefit-process/presentation/pages/CustomerBenefitHistoryPage'),
  'CustomerBenefitHistoryPage',
);

// Solicitudes Module
const SolicitudesListPage = lazyNamed(
  () =>
    import('@/modules/procedures/solicitudes/presentation/pages/SolicitudesListPage'),
  'SolicitudesListPage',
);
const SolicitudesTrackingPage = lazyNamed(
  () =>
    import('@/modules/procedures/solicitudes/presentation/pages/SolicitudesTrackingPage'),
  'SolicitudesTrackingPage',
);
const SolicitudDetailPage = lazyNamed(
  () =>
    import('@/modules/procedures/solicitudes/presentation/pages/SolicitudDetailPage'),
  'SolicitudDetailPage',
);
const SolicitudNuevaPage = lazyNamed(
  () =>
    import('./modules/procedures/solicitudes/presentation/pages/SolicitudNuevaPage'),
  'SolicitudNuevaPage',
);

const PageSuspenseFallback = () => (
  <div
    style={{
      display: 'flex',
      flex: 1,
      minHeight: 0,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <CircularProgress />
  </div>
);

/**
 * ProtectedRoute — SRP: only checks authentication status.
 */
const ProtectedRoute = () => {
  const { token, isLoading, isVerifying } = useAuth();

  if (isLoading || isVerifying) {
    return (
      <div
        style={{
          display: 'flex',
          flex: 1,
          minHeight: 0,
          width: '100%',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress />
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <SeasonalProvider>
          <SeasonalOverlay />
          <ToastContainer
            position="top-right"
            autoClose={4500}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            pauseOnHover
            theme="colored"
          />
          <VersionChecker />
          <BrowserRouter>
            <Suspense fallback={<PageSuspenseFallback />}>
              <Routes>
                {/* ── Public Routes ── */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/unauthorized" element={<UnAuthorizedPage />} />

                {/* ── Protected Routes ── */}
                <Route element={<ProtectedRoute />}>
                  {/* TramitesProvider wraps all protected routes — DIP at router boundary */}
                  <Route
                    element={
                      <TramitesProvider>
                        <SolicitudesProvider>
                          <DashboardLayout />
                        </SolicitudesProvider>
                      </TramitesProvider>
                    }
                  >
                    {/* Dashboard */}
                    <Route path="/" element={<DashboardHome />} />

                    {/* ── Trámites — Catálogo general ── */}
                    <Route path="/procedures" element={<Outlet />}>
                      <Route index element={<TramitesCatalogPage />} />
                      <Route path=":id" element={<TramiteDetailPage />} />
                    </Route>
                    {/* Legacy aliases for /tramites */}
                    <Route
                      path="/tramites"
                      element={<Navigate to="/procedures" replace />}
                    />
                    <Route
                      path="/tramites/:id"
                      element={<ParamRedirect to="/procedures/:id" replace />}
                    />

                    {/* ── Módulos independientes por trámite ── */}
                    <Route
                      path="/procedures/acometidas"
                      element={<AcometidasPage />}
                    />
                    <Route
                      path="/procedures/cambio-titular"
                      element={<CambioTitularPage />}
                    />
                    <Route
                      path="/procedures/suspension"
                      element={<SuspensionPage />}
                    />
                    <Route
                      path="/procedures/benefits"
                      element={<BenefitsPage />}
                    />
                    <Route
                      path="/procedures/tercera-edad"
                      element={
                        <BenefitsPage initialBenefitId="beneficio-tercera-edad" />
                      }
                    />
                    <Route
                      path="/procedures/discapacidad"
                      element={
                        <BenefitsPage initialBenefitId="beneficio-discapacidad" />
                      }
                    />

                    {/* ── Cambio de Propietario / Titularidad (Trámite 3) ── */}
                    <Route
                      path="/owner-process/*"
                      element={
                        <CustomerOwnerProcessProvider>
                          <Routes>
                            <Route
                              index
                              element={
                                <Navigate to="/owner-process/list" replace />
                              }
                            />
                            <Route
                              path="list"
                              element={<CustomerOwnerRequestsListPage />}
                            />
                            <Route
                              path="pending"
                              element={
                                <CustomerOwnerRequestsListPage initialStatus="DOCS_SUBMITTED" />
                              }
                            />
                            <Route
                              path="rejected"
                              element={
                                <CustomerOwnerRequestsListPage initialStatus="DOCS_REJECTED" />
                              }
                            />
                            <Route
                              path="new"
                              element={<CustomerOwnerNewRequestPage />}
                            />
                            <Route
                              path="requests/:requestId"
                              element={<CustomerOwnerRequestDetailPage />}
                            />
                            <Route
                              path="history"
                              element={<CustomerOwnerHistoryPage />}
                            />
                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </CustomerOwnerProcessProvider>
                      }
                    />

                    {/* ── Suspensión de Servicio Temporal y Definitiva (Trámite 7) ── */}
                    <Route
                      path="/suspension-process/*"
                      element={
                        <CustomerSuspensionProcessProvider>
                          <Routes>
                            <Route
                              index
                              element={
                                <Navigate to="/suspension-process/list" replace />
                              }
                            />
                            <Route
                              path="list"
                              element={<CustomerSuspensionRequestsListPage />}
                            />
                            <Route
                              path="new"
                              element={<CustomerSuspensionNewRequestPage />}
                            />
                            <Route
                              path="requests/:requestId"
                              element={<CustomerSuspensionRequestDetailPage />}
                            />
                            <Route
                              path="history"
                              element={<CustomerSuspensionHistoryPage />}
                            />
                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </CustomerSuspensionProcessProvider>
                      }
                    />

                    {/* ── Beneficios Sociales: Tercera Edad (5) y Discapacidad (6) ── */}
                    <Route
                      path="/benefit-process/*"
                      element={
                        <CustomerBenefitProcessProvider>
                          <Routes>
                            <Route
                              index
                              element={
                                <Navigate to="/benefit-process/list" replace />
                              }
                            />
                            <Route
                              path="list"
                              element={<CustomerBenefitRequestsListPage />}
                            />
                            <Route
                              path="new"
                              element={<CustomerBenefitNewRequestPage />}
                            />
                            <Route
                              path="requests/:requestId"
                              element={<CustomerBenefitRequestDetailPage />}
                            />
                            <Route
                              path="history"
                              element={<CustomerBenefitHistoryPage />}
                            />
                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </CustomerBenefitProcessProvider>
                      }
                    />

                    {/* ── Solicitudes ── */}
                    <Route
                      path="/requests/new"
                      element={<SolicitudNuevaPage />}
                    />
                    <Route
                      path="/requests/new/:procedureId"
                      element={<SolicitudNuevaPage />}
                    />

                    {/* Fallbacks/Aliases for /solicitudes/ paths */}
                    <Route
                      path="/solicitudes/nueva"
                      element={<Navigate to="/requests/new" replace />}
                    />
                    <Route
                      path="/solicitudes/nueva/:procedureId"
                      element={
                        <ParamRedirect
                          to="/requests/new/:procedureId"
                          replace
                        />
                      }
                    />
                    <Route
                      path="/solicitudes/lista"
                      element={<Navigate to="/requests/list" replace />}
                    />
                    <Route
                      path="/solicitudes/en-proceso"
                      element={<Navigate to="/requests/pending" replace />}
                    />
                    <Route
                      path="/solicitudes/aprobadas"
                      element={<Navigate to="/requests/approved" replace />}
                    />
                    <Route
                      path="/solicitudes/rechazadas"
                      element={<Navigate to="/requests/rejected" replace />}
                    />

                    {/* Solicitud Detail */}
                    <Route
                      path="/solicitudes/:id"
                      element={<SolicitudDetailPage />}
                    />
                    <Route
                      path="/requests/:id"
                      element={<SolicitudDetailPage />}
                    />
                    <Route
                      path="/requests/:categoria/:id"
                      element={<SolicitudDetailPage />}
                    />

                    {/* Fallbacks for backwards compatibility */}
                    <Route
                      path="/requests/tracking"
                      element={<SolicitudesTrackingPage />}
                    />
                    <Route
                      path="/requests/list"
                      element={<SolicitudesListPage />}
                    />
                    <Route
                      path="/requests/pending"
                      element={<SolicitudesListPage filter="en_proceso" />}
                    />
                    <Route
                      path="/requests/approved"
                      element={<SolicitudesListPage filter="aprobada" />}
                    />
                    <Route
                      path="/requests/rejected"
                      element={<SolicitudesListPage filter="rechazada" />}
                    />

                    {/* ── Dynamic Category Routes ── */}
                    <Route
                      path="/requests/:categoria/new"
                      element={<SolicitudNuevaPage />}
                    />
                    <Route
                      path="/requests/:categoria/tracking"
                      element={<SolicitudesTrackingPage />}
                    />
                    <Route
                      path="/requests/:categoria/list"
                      element={<SolicitudesListPage />}
                    />
                    <Route
                      path="/requests/:categoria/pending"
                      element={<SolicitudesListPage filter="en_proceso" />}
                    />
                    <Route
                      path="/requests/:categoria/approved"
                      element={<SolicitudesListPage filter="aprobada" />}
                    />
                    <Route
                      path="/requests/:categoria/rejected"
                      element={<SolicitudesListPage filter="rechazada" />}
                    />

                    {/* ── Documentos ── */}
                    <Route path="/documents/*" element={
                      <Routes>
                        <Route index element={<Navigate to="/documents/list" replace />} />
                        <Route path="list" element={<DocumentsListPage />} />
                        <Route path="upload" element={<DocumentsUploadPage />} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                    } />

                    {/* ── Órdenes de Trabajo ── */}
                    <Route
                      path="/ordenes-trabajo"
                      element={<Navigate to="/work-orders/list" replace />}
                    />
                    <Route
                      path="/work-orders/*"
                      element={
                        <WorkOrdersProvider>
                          <Routes>
                            <Route
                              index
                              element={<Navigate to="/work-orders/list" replace />}
                            />
                            <Route path="list" element={<AllWorkOrdersListPage />} />
                            <Route path="by-request" element={<WorkOrdersListPage />} />
                            <Route path="search" element={<WorkOrderSearchPage />} />
                            <Route path="process" element={<WorkOrdersProcessPage />} />
                            <Route path="create" element={<WorkOrderCreatePage />} />
                            <Route
                              path="tracking/:codigoOrden"
                              element={<WorkOrderTrackingPage />}
                            />
                            <Route
                              path=":codigoOrden"
                              element={<WorkOrderDetailPage />}
                            />
                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </WorkOrdersProvider>
                      }
                    />

                    {/* ── Seguridad, Perfil & Configuración ── */}
                    <Route path="/users" element={<UsersManagementPage />} />
                    <Route path="/roles" element={<RolesManagementPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/settings" element={<SettingsPage />} />

                    {/* ── Notificaciones ── */}
                    <Route
                      path="/notifications"
                      element={<NotificationsPage />}
                    />

                    {/* ── Connections ── */}
                    <Route
                      path="/connections/*"
                      element={
                        <ConnectionProvider>
                          <Routes>
                            <Route
                              index
                              element={<Navigate to="list" replace />}
                            />
                            <Route
                              path="list"
                              element={
                                <PaymentsProvider>
                                  <ConnectionsPage />
                                </PaymentsProvider>
                              }
                            />
                            <Route path="map" element={<ConnectionsMapPage />} />
                            <Route
                              path="dashboard"
                              element={<ConnectionsDashboardPage />}
                            />
                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </ConnectionProvider>
                      }
                    />
                    <Route
                      path="/incidents/*"
                      element={
                        <IncidentProvider>
                          <Routes>
                            <Route index element={<IncidentsPage />} />
                            <Route path="list" element={<IncidentsPage />} />
                            <Route path="map" element={<IncidentsPage />} />
                            <Route
                              path="create"
                              element={
                                <ReadingsProvider>
                                  <CreateIncidentPage />
                                </ReadingsProvider>
                              }
                            />
                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </IncidentProvider>
                      }
                    />

                    {/* Fallback 404 */}
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Route>

                {/* Root redirect */}
                <Route path="/" element={<Navigate to="/login" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>

        </SeasonalProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}

export default App;
