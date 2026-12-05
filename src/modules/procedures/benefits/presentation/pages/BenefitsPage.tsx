/**
 * BenefitsPage — Unified Module: benefits
 * Clean Architecture: Presentation layer page component.
 * Layout mirrors AcometidasPage with tab switching, sticky hero, scrollable requirements, and summary.
 */
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { TramiteRequisitosList } from '@/shared/presentation/components/TramiteRequisitosList';
import { SupportContactCard } from '@/modules/procedures/transactions/presentation/components/SupportContactCard';
import {
  Heart,
  Accessibility,
  Clock,
  DollarSign,
  FileText,
  AlertCircle,
  HelpCircle,
  FilePlus2,
  List as ListIcon,
  Award
} from 'lucide-react';
import { useBenefitsViewModel } from '../hooks/useBenefitsViewModel';
import '@/shared/presentation/components/TramiteRequisitosList/TramiteProcedurePage.css';

export interface BenefitsPageProps {
  initialBenefitId?: string;
}

const renderBenefitTabIcon = (iconName: string) => {
  switch (iconName) {
    case 'accessibility':
      return <Accessibility size={13} />;
    case 'heart':
      return <Heart size={13} />;
    default:
      return <HelpCircle size={13} />;
  }
};

const renderHeroIcon = (iconName: string) => {
  switch (iconName) {
    case 'accessibility':
      return <Accessibility size={20} />;
    case 'heart':
      return <Heart size={20} />;
    default:
      return <HelpCircle size={20} />;
  }
};

export const BenefitsPage: React.FC<BenefitsPageProps> = ({ initialBenefitId }) => {
  const location = useLocation();
  const navigate = useNavigate();

  // Resolve initial tab from prop or route path
  const resolvedInitialId = React.useMemo(() => {
    if (initialBenefitId) return initialBenefitId;
    if (location.pathname.includes('discapacidad')) return 'beneficio-discapacidad';
    if (location.pathname.includes('tercera-edad')) return 'beneficio-tercera-edad';
    return undefined;
  }, [initialBenefitId, location.pathname]);

  const {
    benefits,
    activeBenefit,
    activeId,
    isLoading,
    error,
    selectBenefit
  } = useBenefitsViewModel({ initialBenefitId: resolvedInitialId });

  return (
    <PageLayout>
      {isLoading && (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Cargando beneficios...
        </div>
      )}

      {error && !isLoading && (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-danger, #ef4444)' }}>
          {error}
        </div>
      )}

      {!isLoading && activeBenefit && (
        <div
          style={
            {
              height: '100%',
              '--tp-color': activeBenefit.color,
              '--tp-accent-bg': `${activeBenefit.color}14`
            } as React.CSSProperties
          }
        >
          <div className="tp-scroll-layout">
            {/* ══ LEFT: sticky title + hero + tabs | scrollable requirements ══ */}
            <div className="tp-scroll-layout__left">
              {/* Sticky section */}
              <div className="tp-scroll-layout__sticky">
                {/* Title */}
                <div>
                  <h1
                    style={{
                      margin: 0,
                      fontSize: '1.1rem',
                      fontWeight: 800,
                      color: 'var(--text-main)',
                      lineHeight: 1.25
                    }}
                  >
                    Beneficios y Descuentos
                  </h1>
                  <span style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                    Descuentos en planillas de agua potable según normativa vigente
                  </span>
                </div>

                {/* Hero */}
                <div
                  className="tp-hero"
                  style={{ borderColor: `${activeBenefit.color}30`, padding: '0.875rem 1.1rem' }}
                >
                  <div
                    className="tp-hero__icon"
                    style={{
                      background: `${activeBenefit.color}20`,
                      color: activeBenefit.color,
                      width: 40,
                      height: 40
                    }}
                  >
                    {renderHeroIcon(activeBenefit.icon)}
                  </div>
                  <div className="tp-hero__text">
                    <h2 className="tp-hero__title" style={{ fontSize: '0.9rem' }}>
                      {activeBenefit.name}
                    </h2>
                    <p className="tp-hero__desc" style={{ fontSize: '0.75rem' }}>
                      {activeBenefit.description}
                    </p>
                  </div>
                  <div className="tp-hero__badges">
                    <span className="tp-badge tp-badge--accent" style={{ fontSize: '0.68rem' }}>
                      <Clock size={10} /> {activeBenefit.estimatedDays}d
                    </span>
                    <span className="tp-badge tp-badge--accent" style={{ fontSize: '0.68rem' }}>
                      <DollarSign size={10} /> ${activeBenefit.totalCost.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Tabs */}
                <div
                  className="tp-tabs"
                  style={{ gap: '0.35rem', paddingBottom: '0.25rem', marginTop: '-20px' }}
                >
                  {benefits.map((benefit) => {
                    const isActive = benefit.id === activeId;
                    return (
                      <button
                        key={benefit.id}
                        className={`tp-tab${isActive ? ' tp-tab--active' : ''}`}
                        style={{
                          ...(isActive ? { background: benefit.color } : {}),
                          fontSize: '0.72rem',
                          padding: '0.35rem 0.7rem'
                        }}
                        onClick={() => selectBenefit(benefit.id)}
                      >
                        {renderBenefitTabIcon(benefit.icon)}
                        {benefit.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable requirements body */}
              <div className="tp-scroll-layout__body">
                <div className="tp-card">
                  <div className="tp-card__header">
                    <div
                      className="tp-card__header-icon"
                      style={{
                        background: `${activeBenefit.color}20`,
                        color: activeBenefit.color
                      }}
                    >
                      <FileText size={13} />
                    </div>
                    <h3 className="tp-card__title" style={{ fontSize: '0.78rem' }}>
                      Requisitos ({activeBenefit.requirements.length})
                    </h3>
                  </div>
                  <div className="tp-card__body">
                    <TramiteRequisitosList requisitos={activeBenefit.requirements} />
                  </div>
                </div>
              </div>
            </div>

            {/* ══ RIGHT: sticky summary + support ══ */}
            <div className="tp-scroll-layout__right">
              <div className="tp-card">
                <div className="tp-card__header">
                  <div
                    className="tp-card__header-icon"
                    style={{
                      background: `${activeBenefit.color}20`,
                      color: activeBenefit.color
                    }}
                  >
                    <AlertCircle size={13} />
                  </div>
                  <h3 className="tp-card__title" style={{ fontSize: '0.78rem' }}>
                    Resumen
                  </h3>
                </div>
                <div className="tp-card__body" style={{ padding: '0.875rem 1rem' }}>
                  <div className="tp-info-list">
                    {[
                      {
                        icon: <Clock size={13} />,
                        label: 'Tiempo estimado',
                        value: `${activeBenefit.estimatedDays} días hábiles`
                      },
                      {
                        icon: <DollarSign size={13} />,
                        label: 'Costo del trámite',
                        value: `$${activeBenefit.totalCost.toFixed(2)} USD`,
                        colored: true
                      },
                      {
                        icon: <FileText size={13} />,
                        label: 'Total requisitos',
                        value: `${activeBenefit.requirements.length} ítems`
                      }
                    ].map(({ icon, label, value, colored }) => (
                      <div key={label} className="tp-info-item">
                        <div className="tp-info-item__icon" style={{ width: 26, height: 26 }}>
                          {icon}
                        </div>
                        <div className="tp-info-item__body">
                          <span className="tp-info-item__label" style={{ fontSize: '0.65rem' }}>
                            {label}
                          </span>
                          <span
                            className="tp-info-item__value"
                            style={{
                              fontSize: '0.82rem',
                              ...(colored ? { color: activeBenefit.color } : {})
                            }}
                          >
                            {value}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      marginTop: '0.875rem'
                    }}
                  >
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        navigate(
                          activeId.includes('discapacidad')
                            ? '/benefit-process/new?type=DISCAPACIDAD'
                            : '/benefit-process/new?type=TERCERA_EDAD'
                        )
                      }
                      leftIcon={<FilePlus2 size={14} />}
                    >
                      Solicitar este Beneficio
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(
                          activeId.includes('discapacidad')
                            ? '/benefit-process/list?type=DISCAPACIDAD'
                            : '/benefit-process/list?type=TERCERA_EDAD'
                        )
                      }
                      leftIcon={<ListIcon size={14} />}
                    >
                      Mis Solicitudes
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate('/benefit-process/history')}
                      leftIcon={<Award size={14} />}
                    >
                      Mis Beneficios Activos
                    </Button>
                  </div>
                </div>
              </div>

              <div className="tp-support-compact">
                <SupportContactCard />
              </div>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
};
