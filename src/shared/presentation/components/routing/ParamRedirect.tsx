/**
 * PRESENTATION — ParamRedirect
 *
 * SRP: Redirige preservando los parámetros dinámicos de la URL (por ejemplo,
 *      `/solicitudes/nueva/:procedureId` -> `/requests/new/:procedureId`),
 *      evitando el bug de `<Navigate to="/requests/new/:procedureId" />` que
 *      enviaba la cadena literal `:procedureId`.
 */

import React from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';

interface ParamRedirectProps {
  /** Patrón destino con placeholders `:paramName` (ej: `/requests/new/:procedureId`) */
  to: string;
  replace?: boolean;
}

export const ParamRedirect: React.FC<ParamRedirectProps> = ({
  to,
  replace = true
}) => {
  const params = useParams<Record<string, string | undefined>>();
  const { search, hash } = useLocation();

  const resolvedPath = to.replace(/:([a-zA-Z0-9_]+)/g, (_, key: string) => {
    const value = params[key];
    return value ? encodeURIComponent(value) : '';
  });

  return <Navigate to={`${resolvedPath}${search}${hash}`} replace={replace} />;
};
