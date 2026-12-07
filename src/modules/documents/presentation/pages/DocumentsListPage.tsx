/**
 * PRESENTATION — DocumentsListPage
 *
 * Plantilla de módulo para `/documents/list` dentro de `modules/documents`.
 * Clean Architecture: depende únicamente de `APP_ROUTES`, `ModuleTemplateConfig`
 * y `ModuleTemplatePage`.
 */

import React from 'react';
import { FileText, FolderOpen } from 'lucide-react';
import { APP_ROUTES } from '@/shared/domain/constants/AppRoutes';
import type { ModuleTemplateConfig } from '@/shared/domain/models/ModuleTemplate';
import { ModuleTemplatePage } from '@/shared/presentation/components/templates/ModuleTemplatePage';

const DOCUMENTS_LIST_TEMPLATE_CONFIG: ModuleTemplateConfig = {
  moduleTag: 'Módulo de Documentos',
  title: 'Mis Documentos',
  subtitle: 'Consulta histórica, vista previa y descarga de documentos adjuntados en tus trámites',
  status: 'in_development',
  statusLabel: 'Repositorio unificado en desarrollo',
  noticeTitle: 'Repositorio unificado de documentos en construcción',
  noticeDescription:
    'Por el momento puedes previsualizar, descargar y reemplazar cada documento directamente dentro del expediente de cada solicitud. Esta vista consolidará todos tus archivos en un solo lugar.',
  highlights: [
    {
      id: 'unified-history',
      title: 'Historial consolidado',
      description:
        'Visualiza todos los documentos enviados en acometidas, cambio de titular, suspensiones y beneficios.'
    },
    {
      id: 'validation-status',
      title: 'Estado de validación en tiempo real',
      description:
        'Identifica rápidamente archivos aprobados, pendientes o con observaciones del analista.'
    },
    {
      id: 'secure-download',
      title: 'Descarga y vista previa segura',
      description:
        'Accede a tus PDFs e imágenes verificadas con integridad SHA-256.'
    }
  ],
  actions: [
    {
      id: 'go-requests',
      label: 'Ver Mis Solicitudes',
      to: APP_ROUTES.REQUESTS.LIST,
      variant: 'primary'
    },
    {
      id: 'go-owner-requests',
      label: 'Cambio de Titular',
      to: APP_ROUTES.OWNER_PROCESS.LIST,
      variant: 'outline'
    },
    {
      id: 'go-upload',
      label: 'Subir Documentos',
      to: APP_ROUTES.DOCUMENTS.UPLOAD,
      variant: 'ghost'
    }
  ]
};

export const DocumentsListPage: React.FC = () => (
  <ModuleTemplatePage
    config={DOCUMENTS_LIST_TEMPLATE_CONFIG}
    icon={<FileText size={22} />}
    heroIcon={<FolderOpen size={24} />}
  />
);
