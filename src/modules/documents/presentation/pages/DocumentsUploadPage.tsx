/**
 * PRESENTATION — DocumentsUploadPage
 *
 * Plantilla de módulo para `/documents/upload` dentro de `modules/documents`.
 * Clean Architecture: depende únicamente de `APP_ROUTES`, el contrato de dominio
 * `ModuleTemplateConfig` y el componente reutilizable `ModuleTemplatePage`.
 */

import React from 'react';
import { UploadCloud, FileUp } from 'lucide-react';
import { APP_ROUTES } from '@/shared/domain/constants/AppRoutes';
import type { ModuleTemplateConfig } from '@/shared/domain/models/ModuleTemplate';
import { ModuleTemplatePage } from '@/shared/presentation/components/templates/ModuleTemplatePage';

const DOCUMENTS_UPLOAD_TEMPLATE_CONFIG: ModuleTemplateConfig = {
  moduleTag: 'Módulo de Documentos',
  title: 'Subir Documentos',
  subtitle: 'Carga centralizada de requisitos y respaldos digitales para tus trámites',
  status: 'in_development',
  statusLabel: 'Próximamente en bandeja centralizada',
  noticeTitle: 'Bandeja centralizada de carga en preparación',
  noticeDescription:
    'Actualmente cada documento se carga directamente dentro del asistente de tu trámite o desde el detalle de una solicitud con correcciones pendientes. Pronto podrás subir y reutilizar documentos desde tu repositorio personal aquí.',
  highlights: [
    {
      id: 'reuse-docs',
      title: 'Reutilización de documentos',
      description:
        'Guarda tu cédula, escrituras o nombramientos vigentes para adjuntarlos en futuros trámites sin volver a subirlos.'
    },
    {
      id: 'format-validation',
      title: 'Validación automática de formato',
      description:
        'Verificación previa de peso, extensión (PDF/JPG/PNG) y legibilidad antes de enviar a revisión.'
    },
    {
      id: 'linked-requests',
      title: 'Vinculación directa a trámites',
      description:
        'Adjunta respaldos a solicitudes de nueva acometida, cambio de titular, suspensión o beneficios.'
    }
  ],
  actions: [
    {
      id: 'go-new-request',
      label: 'Iniciar Nueva Solicitud',
      to: APP_ROUTES.REQUESTS.BY_CATEGORY.NEW('nueva_acometida'),
      variant: 'primary'
    },
    {
      id: 'go-requests-list',
      label: 'Ir a Mis Solicitudes',
      to: APP_ROUTES.REQUESTS.LIST,
      variant: 'outline'
    },
    {
      id: 'go-documents-list',
      label: 'Ver Mis Documentos',
      to: APP_ROUTES.DOCUMENTS.LIST,
      variant: 'ghost'
    }
  ]
};

export const DocumentsUploadPage: React.FC = () => (
  <ModuleTemplatePage
    config={DOCUMENTS_UPLOAD_TEMPLATE_CONFIG}
    icon={<UploadCloud size={22} />}
    heroIcon={<FileUp size={24} />}
  />
);
