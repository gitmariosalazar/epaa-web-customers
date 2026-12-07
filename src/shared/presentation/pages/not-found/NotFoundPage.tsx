/**
 * PRESENTATION — NotFoundPage (404)
 *
 * SRP: Página amigable para cualquier ruta inexistente (tanto en el nivel raíz
 *      protegido como en sub-rutas de módulos).
 */

import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home, ClipboardList } from 'lucide-react';
import { APP_ROUTES } from '@/shared/domain/constants/AppRoutes';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import './NotFoundPage.css';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <PageLayout>
      <div className="not-found-page">
        <div className="not-found-card">
          <div className="not-found-card__icon">
            <Compass size={32} />
          </div>

          <span className="not-found-card__code">Error 404</span>

          <h1 className="not-found-card__title">Página no encontrada</h1>

          <p className="not-found-card__desc">
            La ruta solicitada no existe o fue movida a una nueva ubicación en el
            portal de clientes.
          </p>

          <code className="not-found-card__path">{location.pathname}</code>

          <div className="not-found-card__actions">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft size={16} />}
              onClick={() => navigate(-1)}
            >
              Volver atrás
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Home size={16} />}
              onClick={() => navigate(APP_ROUTES.DASHBOARD)}
            >
              Panel Principal
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<ClipboardList size={16} />}
              onClick={() => navigate(APP_ROUTES.PROCEDURES.ROOT)}
            >
              Ver Trámites
            </Button>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};

export default NotFoundPage;
