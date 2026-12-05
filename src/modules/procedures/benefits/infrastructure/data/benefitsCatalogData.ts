// ============================================================
// BENEFITS — Catalog Static Data
// Clean Architecture: Infrastructure Layer (Data Source)
// OCP: Add new benefits by appending them here without altering use cases.
// SRP: Pure data asset containing benefit requirements and specifications.
// ============================================================
import type { Benefit } from '../../domain/models/Benefit';

export const BENEFITS_CATALOG_DATA: Benefit[] = [
  {
    id: 'beneficio-discapacidad',
    type: 'disability',
    name: 'Descuento por Discapacidad',
    description: 'Solicitud de descuento en la planilla de agua potable para personas con discapacidad reconocida.',
    category: 'beneficio',
    totalCost: 1,
    estimatedDays: 3,
    color: '#8b5cf6',
    icon: 'accessibility',
    active: true,
    targetAudience: 'Personas con carnet de CONADIS o certificado del Ministerio de Salud',
    legalBasis: 'Ley Orgánica de Discapacidades',
    notes: 'Trámite presencial en Ventanillas EPAA-AA',
    requirements: [
      {
        id: 'bd-01',
        descripcion: 'Copia de cédula del beneficiario',
        tipo: 'documento',
        nota: 'Cédula de identidad vigente',
        obligatorio: true,
        documentTypeId: 1
      },
      {
        id: 'bd-02',
        descripcion: 'Carnet de CONADIS o certificado del Ministerio de Salud',
        tipo: 'documento',
        nota: 'Documento que acredite la condición de discapacidad. Vigente.',
        obligatorio: true,
        documentTypeId: 18
      },
      {
        id: 'bd-03',
        descripcion: 'Última factura de consumo de agua cancelada',
        tipo: 'documento',
        nota: 'La más reciente',
        obligatorio: true,
        documentTypeId: 2
      },
      {
        id: 'bd-04',
        descripcion: 'Formulario de solicitud de descuento por discapacidad',
        tipo: 'formulario',
        costo: 1.0,
        nota: 'Disponible en Ventanillas EPAA-AA',
        obligatorio: true,
        documentTypeId: 27
      }
    ],
    // Spanish compatibility aliases
    nombre: 'Descuento por Discapacidad',
    descripcion: 'Solicitud de descuento en la planilla de agua potable para personas con discapacidad reconocida.',
    costoTotal: 1,
    tiempoEstimadoDias: 3,
    colorHex: '#8b5cf6',
    icono: 'accessibility',
    activo: true,
    requisitos: [
      {
        id: 'bd-01',
        descripcion: 'Copia de cédula del beneficiario',
        tipo: 'documento',
        nota: 'Cédula de identidad vigente',
        obligatorio: true,
        documentTypeId: 1
      },
      {
        id: 'bd-02',
        descripcion: 'Carnet de CONADIS o certificado del Ministerio de Salud',
        tipo: 'documento',
        nota: 'Documento que acredite la condición de discapacidad. Vigente.',
        obligatorio: true,
        documentTypeId: 18
      },
      {
        id: 'bd-03',
        descripcion: 'Última factura de consumo de agua cancelada',
        tipo: 'documento',
        nota: 'La más reciente',
        obligatorio: true,
        documentTypeId: 2
      },
      {
        id: 'bd-04',
        descripcion: 'Formulario de solicitud de descuento por discapacidad',
        tipo: 'formulario',
        costo: 1.0,
        nota: 'Disponible en Ventanillas EPAA-AA',
        obligatorio: true,
        documentTypeId: 27
      }
    ]
  },
  {
    id: 'beneficio-tercera-edad',
    type: 'senior_citizen',
    name: 'Descuento Tercera Edad',
    description: 'Solicitud de descuento en la planilla de agua potable para ciudadanos adultos mayores (65 años o más).',
    category: 'beneficio',
    totalCost: 1,
    estimatedDays: 3,
    color: '#10b981',
    icon: 'heart',
    active: true,
    targetAudience: 'Ciudadanos adultos mayores (65 años o más)',
    legalBasis: 'Ley Orgánica de las Personas Adultas Mayores',
    notes: 'Trámite presencial en Ventanillas EPAA-AA',
    requirements: [
      {
        id: 'bte-01',
        descripcion: 'Copia de cédula que acredite ser adulto mayor (65 años o más)',
        tipo: 'documento',
        nota: 'Cédula de identidad vigente',
        obligatorio: true,
        documentTypeId: 1
      },
      {
        id: 'bte-02',
        descripcion: 'Última factura de consumo de agua cancelada',
        tipo: 'documento',
        nota: 'La más reciente',
        obligatorio: true,
        documentTypeId: 2
      },
      {
        id: 'bte-03',
        descripcion: 'Formulario de solicitud de descuento por tercera edad',
        tipo: 'formulario',
        costo: 1.0,
        nota: 'Disponible en Ventanillas EPAA-AA',
        obligatorio: true,
        documentTypeId: 26
      }
    ],
    // Spanish compatibility aliases
    nombre: 'Descuento Tercera Edad',
    descripcion: 'Solicitud de descuento en la planilla de agua potable para ciudadanos adultos mayores (65 años o más).',
    costoTotal: 1,
    tiempoEstimadoDias: 3,
    colorHex: '#10b981',
    icono: 'heart',
    activo: true,
    requisitos: [
      {
        id: 'bte-01',
        descripcion: 'Copia de cédula que acredite ser adulto mayor (65 años o más)',
        tipo: 'documento',
        nota: 'Cédula de identidad vigente',
        obligatorio: true,
        documentTypeId: 1
      },
      {
        id: 'bte-02',
        descripcion: 'Última factura de consumo de agua cancelada',
        tipo: 'documento',
        nota: 'La más reciente',
        obligatorio: true,
        documentTypeId: 2
      },
      {
        id: 'bte-03',
        descripcion: 'Formulario de solicitud de descuento por tercera edad',
        tipo: 'formulario',
        costo: 1.0,
        nota: 'Disponible en Ventanillas EPAA-AA',
        obligatorio: true,
        documentTypeId: 26
      }
    ]
  }
];
