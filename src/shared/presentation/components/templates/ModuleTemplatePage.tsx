/**
 * PRESENTATION — ModuleTemplatePage
 *
 * Plantilla reutilizable para rutas de módulos en desarrollo, próximamente disponibles
 * o reservados para administración, evitando rutas rotas o pantallas en blanco.
 *
 * Clean Architecture & SOLID:
 *   - SRP: únicamente presenta un `ModuleTemplateConfig` y delega navegación.
 *   - OCP: nuevos módulos pasan su propia configuración sin modificar este componente.
 *   - DIP: depende del contrato de dominio `ModuleTemplateConfig`.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, ShieldCheck, Wrench } from 'lucide-react';
import type {
  ModuleTemplateConfig,
  ModuleTemplateStatus
} from '@/shared/domain/models/ModuleTemplate';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import './ModuleTemplatePage.css';

interface ModuleTemplatePageProps {
  config: ModuleTemplateConfig;
  icon: React.ReactNode;
  heroIcon?: React.ReactNode;
}

const DEFAULT_STATUS_META: Record<
  ModuleTemplateStatus,
  { label: string; icon: React.ReactNode }
> = {
  in_development: {
    label: 'Módulo en desarrollo',
    icon: <Wrench size={14} />
  },
  coming_soon: {
    label: 'Próximamente disponible',
    icon: <Clock size={14} />
  },
  restricted: {
    label: 'Gestión administrativa',
    icon: <ShieldCheck size={14} />
  }
};

export const ModuleTemplatePage: React.FC<ModuleTemplatePageProps> = ({
  config,
  icon,
  heroIcon
}) => {
  const navigate = useNavigate();
  const statusMeta = DEFAULT_STATUS_META[config.status];

  return (
    <PageLayout
      header={
        <div className="module-template__header">
          <div className="module-template__header-main">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ArrowLeft size={16} />}
              onClick={() => navigate(-1)}
            >
              Volver
            </Button>
            <div className="module-template__icon-box">{icon}</div>
            <div>
              <span className="module-template__tag">{config.moduleTag}</span>
              <h2 className="module-template__title">{config.title}</h2>
              <p className="module-template__subtitle">{config.subtitle}</p>
            </div>
          </div>

          <span
            className={`module-template__status-pill module-template__status-pill--${config.status}`}
          >
            {statusMeta.icon}
            {config.statusLabel ?? statusMeta.label}
          </span>
        </div>
      }
    >
      <div className="module-template">
        <section className="module-template__hero">
          <div className="module-template__hero-top">
            <div className="module-template__hero-badge">
              {heroIcon ?? icon}
            </div>
            <div>
              <h3 className="module-template__notice-title">
                {config.noticeTitle}
              </h3>
              <p className="module-template__notice-desc">
                {config.noticeDescription}
              </p>
            </div>
          </div>

          {config.highlights.length > 0 && (
            <div className="module-template__highlights">
              {config.highlights.map((item) => (
                <article
                  key={item.id}
                  className="module-template__highlight-card"
                >
                  <h4 className="module-template__highlight-title">
                    <span className="module-template__highlight-dot" />
                    {item.title}
                  </h4>
                  <p className="module-template__highlight-desc">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          )}

          {config.actions.length > 0 && (
            <div className="module-template__actions">
              {config.actions.map((action) => (
                <Button
                  key={action.id}
                  variant={action.variant ?? 'primary'}
                  size="sm"
                  rightIcon={<ArrowRight size={15} />}
                  onClick={() => navigate(action.to)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageLayout>
  );
};
