import React, { useState } from 'react';
import { Hourglass, RefreshCcw, Rocket, X } from 'lucide-react';
import { useVersionCheck } from '../../hooks/useVersionCheck';
import { Button } from '../Button/Button';
import { Tooltip } from '../common/Tooltip/Tooltip';
import './VersionChecker.css';

/**
 * VersionChecker (SRP)
 * Muestra el aviso flotante de actualización cuando detecta una nueva versión
 * desplegada en producción (`/version.json`), permitiendo recargar o posponer.
 */
export const VersionChecker: React.FC = () => {
  const { hasNewVersion, reloadApp } = useVersionCheck();
  const [isDismissed, setIsDismissed] = useState(false);

  if (!hasNewVersion || isDismissed) {
    return null;
  }

  return (
    <div className="update-notification" role="alert" aria-live="assertive">
      <div className="update-icon">
        <Rocket size={22} strokeWidth={2} />
      </div>

      <div className="update-body">
        <h4 className="update-title">Nueva actualización disponible</h4>
        <p className="update-desc">
          Hay cambios recientes en el sistema, por favor recarga la página para
          aplicarlos. Antes de recargar, guarda tus cambios pendientes y pulsa
          recargar para sincronizar la última versión.
        </p>

        <div className="update-actions">
          <Button
            onClick={reloadApp}
            variant="dashed"
            size="xs"
            color="success"
            leftIcon={<RefreshCcw size={12} />}
          >
            Recargar ahora
          </Button>
          <Button
            onClick={() => setIsDismissed(true)}
            size="xs"
            color="amber"
            variant="dashed"
            leftIcon={<Hourglass size={12} />}
          >
            Más tarde
          </Button>
        </div>
      </div>

      <Tooltip content="Descartar por ahora" followCursor={false}>
        <Button
          onClick={() => setIsDismissed(true)}
          iconOnly
          size="xs"
          color="red"
          variant="dashed"
          circle
          leftIcon={<X size={18} />}
        />
      </Tooltip>
    </div>
  );
};
