import {
  ClipboardList,
  Users,
  XCircle,
  Heart,
  FileText,
  FilePlus2,
  List as ListIcon,
  History,
  Award
} from 'lucide-react';
import { MdOutlineWaterDrop } from 'react-icons/md';
import type { NavSection } from '@/shared/domain/models/Navigation';
import { generateTramiteMenu } from '../builders/tramiteMenuBuilder';

export const getTramitesSection = (): NavSection => ({
  title: 'Trámites',
  hideTitle: true,
  items: [
    {
      icon: <ClipboardList size={20} />,
      label: 'Trámites',
      subItems: [
        // Acometidas: fully operational
        generateTramiteMenu(<MdOutlineWaterDrop size={18} />, 'Acometidas', 'nueva_acometida', { general: '/procedures/acometidas' }, false),
        // Cambio de Titular (Trámite 3): portal ciudadano 100% operativo
        {
          icon: <Users size={18} />,
          label: 'Cambio de Titular',
          subItems: [
            {
              icon: <FileText size={16} />,
              label: 'Requisitos',
              to: '/procedures/cambio-titular'
            },
            {
              icon: <FilePlus2 size={16} />,
              label: 'Nueva Solicitud',
              to: '/owner-process/new'
            },
            {
              icon: <ListIcon size={16} />,
              label: 'Mis Solicitudes',
              to: '/owner-process/list'
            },
            {
              icon: <History size={16} />,
              label: 'Mi Historial',
              to: '/owner-process/history'
            }
          ]
        },
        // Suspensión de Servicio (Trámite 7): portal ciudadano 100% operativo
        {
          icon: <XCircle size={18} />,
          label: 'Suspensión',
          subItems: [
            {
              icon: <FileText size={16} />,
              label: 'Requisitos',
              to: '/procedures/suspension'
            },
            {
              icon: <FilePlus2 size={16} />,
              label: 'Solicitar Suspensión',
              to: '/suspension-process/new'
            },
            {
              icon: <ListIcon size={16} />,
              label: 'Mis Solicitudes',
              to: '/suspension-process/list'
            },
            {
              icon: <History size={16} />,
              label: 'Mi Historial',
              to: '/suspension-process/history'
            }
          ]
        },
        // Beneficios Sociales unificado (Tercera Edad y Discapacidad)
        {
          icon: <Heart size={18} />,
          label: 'Beneficios',
          subItems: [
            {
              icon: <FileText size={16} />,
              label: 'Requisitos',
              to: '/procedures/benefits'
            },
            {
              icon: <FilePlus2 size={16} />,
              label: 'Solicitar Beneficio',
              to: '/benefit-process/new'
            },
            {
              icon: <ListIcon size={16} />,
              label: 'Mis Solicitudes',
              to: '/benefit-process/list'
            },
            {
              icon: <Award size={16} />,
              label: 'Mis Beneficios',
              to: '/benefit-process/history'
            }
          ]
        }
      ]
    }
  ]
});
