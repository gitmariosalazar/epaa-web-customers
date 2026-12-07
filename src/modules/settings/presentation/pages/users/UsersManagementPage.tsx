/**
 * PRESENTATION — UsersManagementPage
 *
 * Plantilla de módulo para `/users` dentro de `modules/settings`.
 * Clean Architecture: depende únicamente de `APP_ROUTES`, `ModuleTemplateConfig`
 * y `ModuleTemplatePage`.
 */

import React from 'react';
import { Users, UserCog } from 'lucide-react';
import { APP_ROUTES } from '@/shared/domain/constants/AppRoutes';
import type { ModuleTemplateConfig } from '@/shared/domain/models/ModuleTemplate';
import { ModuleTemplatePage } from '@/shared/presentation/components/templates/ModuleTemplatePage';

const USERS_TEMPLATE_CONFIG: ModuleTemplateConfig = {
  moduleTag: 'Seguridad y Acceso',
  title: 'Gestión de Usuarios',
  subtitle: 'Administración de cuentas autorizadas y perfiles vinculados a tu titularidad',
  status: 'restricted',
  statusLabel: 'Portal de clientes · Acceso limitado',
  noticeTitle: 'Gestión de usuarios reservada para administración',
  noticeDescription:
    'En el portal de clientes cada titular administra únicamente su propia cuenta desde Mi Perfil. La gestión multiusuario y de representantes autorizados se habilitará en una próxima versión.',
  highlights: [
    {
      id: 'personal-profile',
      title: 'Actualización de datos personales',
      description:
        'Mantén actualizados tu correo electrónico, teléfonos de contacto y dirección desde Mi Perfil.'
    },
    {
      id: 'account-security',
      title: 'Seguridad de la cuenta',
      description:
        'Administra tus preferencias de sesión, idioma y tema visual desde Configuración.'
    },
    {
      id: 'authorized-delegates',
      title: 'Delegados autorizados (próximamente)',
      description:
        'Permitirá autorizar representantes para personas jurídicas con trazabilidad completa.'
    }
  ],
  actions: [
    {
      id: 'go-profile',
      label: 'Ir a Mi Perfil',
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

export const UsersManagementPage: React.FC = () => (
  <ModuleTemplatePage
    config={USERS_TEMPLATE_CONFIG}
    icon={<Users size={22} />}
    heroIcon={<UserCog size={24} />}
  />
);
