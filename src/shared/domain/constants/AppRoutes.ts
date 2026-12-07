/**
 * DOMAIN — AppRoutes
 *
 * Single Source of Truth (SRP + OCP) para todas las rutas del Portal de Clientes.
 * Capa de dominio pura: sin dependencias de React ni React Router.
 */

export const APP_ROUTES = {
  PUBLIC: {
    LOGIN: '/login',
    REGISTER: '/register',
    UNAUTHORIZED: '/unauthorized'
  },
  DASHBOARD: '/',
  NOTIFICATIONS: '/notifications',
  PROFILE: '/profile',
  SETTINGS: '/settings',
  SECURITY: {
    USERS: '/users',
    ROLES: '/roles'
  },
  PROCEDURES: {
    ROOT: '/procedures',
    DETAIL: (id: string) => `/procedures/${encodeURIComponent(id)}`,
    ACOMETIDAS: '/procedures/acometidas',
    CAMBIO_TITULAR: '/procedures/cambio-titular',
    SUSPENSION: '/procedures/suspension',
    BENEFITS: '/procedures/benefits',
    TERCERA_EDAD: '/procedures/tercera-edad',
    DISCAPACIDAD: '/procedures/discapacidad'
  },
  REQUESTS: {
    NEW: '/requests/new',
    NEW_WITH_ID: (procedureId: string) =>
      `/requests/new/${encodeURIComponent(procedureId)}`,
    LIST: '/requests/list',
    PENDING: '/requests/pending',
    APPROVED: '/requests/approved',
    REJECTED: '/requests/rejected',
    TRACKING: '/requests/tracking',
    DETAIL: (id: string) => `/requests/${encodeURIComponent(id)}`,
    BY_CATEGORY: {
      NEW: (categoria: string) => `/requests/${categoria}/new`,
      TRACKING: (categoria: string) => `/requests/${categoria}/tracking`,
      LIST: (categoria: string) => `/requests/${categoria}/list`,
      PENDING: (categoria: string) => `/requests/${categoria}/pending`,
      APPROVED: (categoria: string) => `/requests/${categoria}/approved`,
      REJECTED: (categoria: string) => `/requests/${categoria}/rejected`
    }
  },
  OWNER_PROCESS: {
    ROOT: '/owner-process',
    LIST: '/owner-process/list',
    PENDING: '/owner-process/pending',
    REJECTED: '/owner-process/rejected',
    NEW: '/owner-process/new',
    HISTORY: '/owner-process/history',
    DETAIL: (requestId: string) =>
      `/owner-process/requests/${encodeURIComponent(requestId)}`
  },
  SUSPENSION_PROCESS: {
    ROOT: '/suspension-process',
    LIST: '/suspension-process/list',
    NEW: '/suspension-process/new',
    HISTORY: '/suspension-process/history',
    DETAIL: (requestId: string) =>
      `/suspension-process/requests/${encodeURIComponent(requestId)}`
  },
  BENEFIT_PROCESS: {
    ROOT: '/benefit-process',
    LIST: '/benefit-process/list',
    NEW: '/benefit-process/new',
    HISTORY: '/benefit-process/history',
    DETAIL: (requestId: string) =>
      `/benefit-process/requests/${encodeURIComponent(requestId)}`
  },
  DOCUMENTS: {
    ROOT: '/documents',
    LIST: '/documents/list',
    UPLOAD: '/documents/upload'
  },
  CONNECTIONS: {
    ROOT: '/connections',
    LIST: '/connections/list',
    MAP: '/connections/map',
    DASHBOARD: '/connections/dashboard'
  },
  INCIDENTS: {
    ROOT: '/incidents',
    LIST: '/incidents/list',
    MAP: '/incidents/map',
    CREATE: '/incidents/create'
  },
  WORK_ORDERS: {
    ROOT: '/work-orders',
    LIST: '/work-orders/list',
    BY_REQUEST: '/work-orders/by-request',
    SEARCH: '/work-orders/search',
    PROCESS: '/work-orders/process',
    CREATE: '/work-orders/create',
    DETAIL: (codigoOrden: string) =>
      `/work-orders/${encodeURIComponent(codigoOrden)}`,
    TRACKING: (codigoOrden: string) =>
      `/work-orders/tracking/${encodeURIComponent(codigoOrden)}`
  }
} as const;
