import React from 'react';
import type { SuspensionType } from '../../domain/dto/suspension-process.dto';
import {
  CUSTOMER_SUSPENSION_TYPE_CONFIG,
  getCustomerSuspensionStatusConfig,
} from '../config/customerSuspensionConfig';

export const CustomerSuspensionStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const cfg = getCustomerSuspensionStatusConfig(status);
  return (
    <span className="csp-badge" style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.label}
    </span>
  );
};

export const CustomerSuspensionTypeBadge: React.FC<{
  type: SuspensionType;
}> = ({ type }) => {
  const cfg =
    CUSTOMER_SUSPENSION_TYPE_CONFIG[type] ??
    CUSTOMER_SUSPENSION_TYPE_CONFIG.TEMPORAL;
  return (
    <span className="csp-badge" style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.shortLabel}
    </span>
  );
};

export const CustomerSuspensionDocStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const upper = (status || '').toUpperCase();
  const cls =
    upper === 'APROBADO'
      ? 'csp-pill csp-pill--success'
      : upper === 'RECHAZADO'
        ? 'csp-pill csp-pill--danger'
        : upper === 'EXPIRADO'
          ? 'csp-pill csp-pill--neutral'
          : 'csp-pill csp-pill--warn';
  return <span className={cls}>{upper || 'CARGADO'}</span>;
};
