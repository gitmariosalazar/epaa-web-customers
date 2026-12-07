/**
 * PRESENTATION — RolesManagementPage
 *
 * Plantilla de módulo para `/roles` dentro de `modules/settings`.
 * Clean Architecture: depende únicamente de `APP_ROUTES`, `ModuleTemplateConfig`
 * y `ModuleTemplatePage`.
 */

import React from 'react';
import { Shield, KeyRound } from 'lucide-react';
import { APP_ROUTES } from '@/shared/domain/constants/AppRoutes';
import type { ModuleTemplateConfig } from '@/shared/domain/models/ModuleTemplate';
import { ModuleTemplatePage } from '@/shared/presentation/components/templates/ModuleTemplatePage';

const ROLES_TEMPLATE_CONFIG: ModuleTemplateConfig = {
  moduleTag: 'Seguridad y Acceso',
  title: 'Roles y Permisos',
  subtitle: 'Control de acceso basado en roles (RBAC) del ecosistema EPAA-AA',
  status: 'restricted',
  statusLabel: 'Solo administración institucional',
  noticeTitle: 'Configuración de roles administrada por EPAA-AA',
  noticeDescription:
    'Los roles y permisos de acceso del portal ciudadano son gestionados de forma centralizada por el equipo de seguridad institucional. Si necesitas permisos adicionales para tu cuenta, comunícate con soporte.',
  highlights: [
    {
      id: 'customer-role',
      title: 'Perfil Cliente Titular',
      description:
        'Acceso habilitado para consultar acometidas, reportar incidentes y gestionar trámites en línea.'
    },
    {
      id: 'jwt-enforcement',
      title: 'Protección basada en JWT',
      description:
        'Todas las operaciones validan tu identidad y permisos directamente en el gateway institucional.'
    },
    {
      id: 'audit-trail',
      title: 'Auditoría de acciones',
      description:
        'Cada cambio de estado y carga documental registra fecha y usuario autenticado.'
    }
  ],
  actions: [
    {
      id: 'go-profile',
      label: 'Ver Mi Perfil',
      to: APP_ROUTES.PROFILE,
      variant: 'primary'
    },
    {
      id: 'go-settings',
      label: 'Configuración',
      to: APP_ROUTES.SETTINGS,
      variant: 'outline'
    },
    {
      id: 'go-dashboard',
      label: 'Panel Principal',
      to: APP_ROUTES.DASHBOARD,
      variant: 'ghost'
    }
  ]
};

export const RolesManagementPage: React.FC = () => (
  <ModuleTemplatePage
    config={ROLES_TEMPLATE_CONFIG}
    icon={<Shield size={22} />}
    heroIcon={<KeyRound size={24} />}
  />
);
