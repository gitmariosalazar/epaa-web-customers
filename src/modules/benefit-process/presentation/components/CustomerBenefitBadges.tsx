import React from 'react';
import type { BenefitType } from '../../domain/dto/benefit-process.dto';
import {
  CUSTOMER_BENEFIT_TYPE_CONFIG,
  getCustomerBenefitStatusConfig,
} from '../config/customerBenefitConfig';

export const CustomerBenefitStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const cfg = getCustomerBenefitStatusConfig(status);
  return (
    <span
      className="cbp-pill"
      style={{ color: cfg.color, backgroundColor: cfg.bgColor }}
    >
      {cfg.shortLabel}
    </span>
  );
};

export const CustomerBenefitTypeBadge: React.FC<{ type: BenefitType }> = ({
  type,
}) => {
  const cfg = CUSTOMER_BENEFIT_TYPE_CONFIG[type];
  return (
    <span
      className="cbp-pill"
      style={{ color: cfg.color, backgroundColor: cfg.bgColor }}
    >
      {cfg.shortLabel}
    </span>
  );
};

export const CustomerBenefitDocStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const upper = status?.toUpperCase();
  const map: Record<string, { color: string; bg: string }> = {
    APROBADO: { color: '#059669', bg: 'rgba(5, 150, 105, 0.14)' },
    RECHAZADO: { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.14)' },
    CARGADO: { color: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)' },
    PENDIENTE: { color: '#d97706', bg: 'rgba(217, 119, 6, 0.14)' },
  };
  const cfg = map[upper] ?? { color: '#64748b', bg: 'rgba(100,116,139,0.14)' };
  return (
    <span
      className="cbp-pill"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}
    >
      {upper || 'N/D'}
    </span>
  );
};
