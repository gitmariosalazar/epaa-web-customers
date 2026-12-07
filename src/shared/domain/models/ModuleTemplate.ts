/**
 * DOMAIN — ModuleTemplate
 *
 * Contratos de dominio puros para las plantillas de páginas de módulos
 * en construcción, próximamente disponibles o con acceso restringido.
 *
 * SOLID:
 *   - SRP: define únicamente el modelo de datos de una plantilla de módulo.
 *   - OCP: nuevos módulos solo proveen una configuración que cumple este contrato.
 *   - DIP: la capa de presentación depende de estas interfaces, no de datos hardcodeados.
 */

export type ModuleTemplateStatus =
  | 'in_development'
  | 'coming_soon'
  | 'restricted';

export type ModuleTemplateActionVariant = 'primary' | 'outline' | 'ghost';

export interface ModuleTemplateAction {
  id: string;
  label: string;
  to: string;
  variant?: ModuleTemplateActionVariant;
}

export interface ModuleTemplateHighlight {
  id: string;
  title: string;
  description: string;
}

export interface ModuleTemplateConfig {
  /** Código o categoría del módulo mostrado como badge superior */
  moduleTag: string;
  /** Título principal de la página */
  title: string;
  /** Subtítulo / descripción de propósito */
  subtitle: string;
  /** Estado actual del módulo */
  status: ModuleTemplateStatus;
  /** Etiqueta legible del estado (opcional; usa valor por defecto según status) */
  statusLabel?: string;
  /** Mensaje explicativo en la tarjeta principal */
  noticeTitle: string;
  noticeDescription: string;
  /** Capacidades planificadas o información clave del módulo */
  highlights: ModuleTemplateHighlight[];
  /** Acciones rápidas de navegación hacia secciones operativas */
  actions: ModuleTemplateAction[];
}
