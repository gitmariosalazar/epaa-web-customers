-- =============================================================================
-- SIGEPAA — MIGRACIÓN ARQUITECTÓNICA AL SCHEMA UNIFICADO DE TRÁMITES
-- =============================================================================
-- Archivo: tramites.sql
-- Objetivo: Crear y migrar hacia el schema "tramites" preservando los 21 estados
--           reales de acometidas.cat_estado_solicitud, los 2 tipos de persona
--           de cat_tipo_persona y los tipos de trámite de acometidas.tipo_solicitud.
-- Principios de Seguridad y No Regresión:
--   1. 100% Libre de ENUMs / Tipos personalizados (Tablas lookup relacionales).
--   2. Limpieza total: Elimina sin dejar rastros tablas, vistas de compatibilidad,
--      secuencias y funciones obsoletas de lo migrado en acometidas.*.
--   3. Re-apuntado seguro de 7 Foreign Keys, 5 Funciones/Triggers en tablas que
--      permanecen en acometidas.* y 4 Vistas del sistema.
--   4. Idempotente y 100% transaccional (BEGIN ... COMMIT). Funciona tanto en
--      BD de producción nueva como en BD donde se ejecutó una versión previa.
--   5. Sincronización automática de secuencias y triggers generadores de número.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. CREACIÓN DEL SCHEMA
-- -----------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS tramites;
COMMENT ON SCHEMA tramites IS 'Motor centralizado de trámites y solicitudes ciudadanas en SIGEPAA';


-- -----------------------------------------------------------------------------
-- 2. TABLAS DE CATÁLOGO / LOOKUP (Cero tipos ENUM para máxima mantenibilidad)
-- -----------------------------------------------------------------------------

-- 2.1 Categorías de Trámites
CREATE TABLE IF NOT EXISTS tramites.cat_categoria_tramite (
    codigo VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO tramites.cat_categoria_tramite (codigo, nombre, descripcion) VALUES
('AGUA_POTABLE', 'Agua Potable', 'Trámites de conexión, reinstalación o inspección de agua potable'),
('ALCANTARILLADO', 'Alcantarillado', 'Trámites de conexión a la red pública de alcantarillado sanitario'),
('BENEFICIO', 'Beneficios Tarifarios', 'Tarifas preferenciales por leyes sociales (Tercera Edad, Discapacidad)'),
('ADMINISTRATIVO', 'Trámites Administrativos', 'Cambio de titular, certificados, solvencias y actualizaciones'),
('TECNICO', 'Servicios Técnicos', 'Calibración, cambio de medidor, fugas o inspecciones especiales')
ON CONFLICT (codigo) DO UPDATE 
SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion;

-- 2.2 Catálogo de Tipo de Persona (Coincidencia exacta con base de datos)
CREATE TABLE IF NOT EXISTS tramites.cat_tipo_persona (
    codigo VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    activo BOOLEAN DEFAULT true
);

INSERT INTO tramites.cat_tipo_persona (codigo, nombre, activo) VALUES
('NATURAL', 'Persona Natural', true),
('JURIDICA', 'Persona Jurídica', true)
ON CONFLICT (codigo) DO UPDATE 
SET nombre = EXCLUDED.nombre, activo = EXCLUDED.activo;

-- 2.3 Estados de la Solicitud (Catálogo Maestro Unificado de Estados de Trámite)
CREATE TABLE IF NOT EXISTS tramites.cat_estado_solicitud (
    codigo VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    orden INT DEFAULT 1,
    es_terminal BOOLEAN DEFAULT false,
    categoria_fase VARCHAR(50) DEFAULT 'OPERATIVO',
    activo BOOLEAN DEFAULT true
);

ALTER TABLE tramites.cat_estado_solicitud 
ADD COLUMN IF NOT EXISTS categoria_fase VARCHAR(50) DEFAULT 'OPERATIVO';

INSERT INTO tramites.cat_estado_solicitud (codigo, nombre, descripcion, orden, es_terminal, categoria_fase, activo) VALUES
('DRAFT',                         'Borrador',                 'Solicitud en borrador',                                1,  false, 'BORRADOR',               true),
('DOCS_SUBMITTED',                'Enviado',                  'Documentos enviados por el cliente',                  2,  false, 'REVISION_DOCUMENTAL',    true),
('DOCS_REJECTED',                 'Rechazado',                'Documentos rechazados por analista',                  3,  false, 'REVISION_DOCUMENTAL',    true),
('DOCS_APPROVED',                 'Aprobado',                 'Documentos aprobados conforme',                       4,  false, 'REVISION_DOCUMENTAL',    true),
('FACTURA_INSPECCION_EMITIDA',    'Factura Emitida',          'Factura de tasa de inspección generada',              5,  false, 'RECAUDACION',            true),
('PAGO_PENDIENTE',                'Pago Pendiente',           'Pendiente de confirmación de pago',                   6,  false, 'RECAUDACION',            true),
('PAGO_CONFIRMADO',               'Pago Confirmado',          'Pago de inspección verificado en recaudación',        7,  false, 'RECAUDACION',            true),
('ORDEN_INSPECCION_EMITIDA',      'Orden Emitida',            'Orden de inspección técnica enviada a cuadrilla',     8,  false, 'INSPECCION_TECNICA',     true),
('INSPECCION_EN_PROCESO',         'En Inspección',            'Cuadrilla realizando inspección en predio',           9,  false, 'INSPECCION_TECNICA',     true),
('INFORME_EN_REVISION',           'Informe en Revisión',      'Informe técnico de campo en evaluación',              10, false, 'INSPECCION_TECNICA',     true),
('RECHAZADA_TECNICA',             'Rechazada Técnica',        'Inspección técnica desaprobada por inviabilidad',    11, true,  'INSPECCION_TECNICA',     true),
('INFORME_APROBADO',              'Informe Aprobado',         'Factibilidad técnica aprobada',                      12, false, 'INSPECCION_TECNICA',     true),
('CONTRATO_GENERADO',             'Contrato Generado',        'Contrato emitido pendiente de legalización',          13, false, 'CONTRATACION',           true),
('CONTRATO_FIRMADO',              'Contrato Firmado',         'Contrato legalizado y firmado por las partes',        14, false, 'CONTRATACION',           true),
('OT_INSTALACION_EMITIDA',        'OT Instalación Emitida',   'Orden de trabajo para instalación de acometida',      15, false, 'OBRAS_CAMPO',            true),
('INSTALACION_EN_PROCESO',        'Instalación en Proceso',   'Cuadrilla ejecutando obras físicas de conexión',      16, false, 'OBRAS_CAMPO',            true),
('INSTALACION_FALLIDA',           'Instalación Fallida',      'Inconveniente físico impidió la instalación',         17, false, 'OBRAS_CAMPO',            true),
('INSTALACION_COMPLETADA',        'Instalación Completada',   'Medidor y acometida instalados con éxito',            18, false, 'OBRAS_CAMPO',            true),
('REGISTRO_CATASTRAL_PENDIENTE',   'Pendiente Catastro',       'Pendiente de alta en catastro comercial',             19, false, 'CATASTRO_Y_ALTA',        true),
('SUMINISTRO_ACTIVO',             'Suministro Activo',        'Servicio habilitado y suministro activo',             20, true,  'CATASTRO_Y_ALTA',        true),
('COMPLETADA',                    'Completada / Aplicada',    'Trámite finalizado y aplicado exitosamente',          20, true,  'FINALIZADO',             true),
('ANULADA',                       'Anulada',                  'Solicitud anulada por desistimiento o caducidad',     21, true,  'ANULACION',              true)
ON CONFLICT (codigo) DO UPDATE 
SET nombre = EXCLUDED.nombre, orden = EXCLUDED.orden, es_terminal = EXCLUDED.es_terminal, categoria_fase = EXCLUDED.categoria_fase, activo = EXCLUDED.activo;

-- 2.4 Canales de Atención
CREATE TABLE IF NOT EXISTS tramites.cat_canal_atencion (
    codigo VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    activo BOOLEAN DEFAULT true
);

INSERT INTO tramites.cat_canal_atencion (codigo, nombre, descripcion) VALUES
('WEB_CLIENTES', 'Portal Web Clientes', 'Autoservicio ciudadano desde epaa-web-customers'),
('VENTANILLA_PRESENCIAL', 'Ventanilla de Atención al Cliente', 'Registro asistido en ventanilla física EPAA'),
('APP_MOVIL', 'Aplicación Móvil', 'Trámite iniciado desde dispositivo móvil'),
('OFICINA_VIRTUAL', 'Oficina Virtual / WhatsApp Bot', 'Canal virtual o mensajería institucional')
ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre;

-- 2.5 Prioridades de Trámite
CREATE TABLE IF NOT EXISTS tramites.cat_prioridad (
    codigo VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    nivel_urgencia INT DEFAULT 2,
    activo BOOLEAN DEFAULT true
);

INSERT INTO tramites.cat_prioridad (codigo, nombre, nivel_urgencia) VALUES
('BAJA', 'Baja', 1),
('NORMAL', 'Normal', 2),
('ALTA', 'Alta (Adultos Mayores / Discapacidad)', 3),
('URGENTE', 'Urgente / Emergencia Operativa', 4)
ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre, nivel_urgencia = EXCLUDED.nivel_urgencia;


-- -----------------------------------------------------------------------------
-- 3. INTEGRACIÓN PRERREQUISITO: CATÁLOGO DE DOCUMENTOS (documents.tipo_documento)
-- -----------------------------------------------------------------------------
-- Asegura que documents.tipo_documento cuente con los IDs requeridos por los trámites
-- ciudadanos (evita errores de Foreign Key en tramite_requisito).
-- -----------------------------------------------------------------------------
ALTER TABLE documents.tipo_documento 
ADD COLUMN IF NOT EXISTS origen VARCHAR(20) DEFAULT 'CLIENTE';

UPDATE documents.tipo_documento 
SET origen = 'INTERNO' 
WHERE codigo IN (
    'CONTRATO_SERVICIO', 'INFORME_INSPECCION', 'ACTA_ENTREGA_RECEPCION',
    'EVIDENCIA_SUSPENSION', 'ACTA_CORTE', 'ACTA_RECONEXION', 
    'ACTA_CLAUSURA', 'INFORME_DANO_TECNICO', 'EVIDENCIA_CAMBIO_ESTADO'
);

INSERT INTO documents.tipo_documento (
    tipo_documento_id, codigo, nombre, extensiones_permitidas, tamano_maximo_mb, activo, requiere_firma, descripcion, origen
) VALUES
(15, 'PAPELETA_VOTACION', 'Certificado o Papeleta de Votación', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Certificado de votación del último proceso electoral o exención del CNE.', 'CLIENTE'),
(16, 'PAGO_PREDIAL', 'Comprobante de Pago de Impuesto Predial', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Comprobante o carta de pago del impuesto predial del año vigente emitido por GADM-AA.', 'CLIENTE'),
(17, 'CERTIFICADO_NO_ADEUDAR', 'Certificado de No Adeudar', ARRAY['pdf'], 5.00, true, false, 'Certificado de no adeudar a la empresa pública municipal o al GADM-AA.', 'CLIENTE'),
(18, 'CARNET_DISCAPACIDAD', 'Carnet de Discapacidad / Certificado MSP', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Carnet emitido por el CONADIS o certificado único de discapacidad del Ministerio de Salud Pública.', 'CLIENTE'),
(19, 'NOMBRAMIENTO_REPRESENTANTE', 'Nombramiento de Representante Legal', ARRAY['pdf'], 10.00, true, false, 'Nombramiento vigente inscrito en el Registro Mercantil para personas jurídicas.', 'CLIENTE'),
(20, 'AUTORIZACION_PROPIETARIO', 'Carta de Autorización del Propietario', ARRAY['pdf'], 5.00, true, false, 'Poder o carta de autorización notarizada en caso de trámites realizados por terceros.', 'CLIENTE'),
(21, 'CROQUIS_UBICACION', 'Croquis de Ubicación / Plano Hidrosanitario', ARRAY['pdf','jpg','jpeg','png'], 10.00, true, false, 'Croquis detallado de acceso al predio o plano de instalaciones hidrosanitarias.', 'CLIENTE'),
(22, 'FORMULARIO_CAMBIO_TITULAR_PN', 'Formulario de Solicitud de Cambio de Titular — Persona Natural', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Formulario oficial valorado de cambio de titular para personas naturales ($3.00, ventanillas EPAA).', 'CLIENTE'),
(23, 'FORMULARIO_CAMBIO_TITULAR_PJ', 'Formulario de Solicitud de Cambio de Titular — Persona Jurídica', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Formulario oficial valorado de cambio de titular para personas jurídicas ($5.00, ventanillas EPAA).', 'CLIENTE'),
(24, 'FORMULARIO_SUSPENSION_SERVICIO', 'Solicitud de Suspensión de Servicio a Gerencia General', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Solicitud formal dirigida al Gerente General detallando el motivo de suspensión temporal o definitiva ($1.00).', 'CLIENTE'),
(25, 'COMPROBANTE_TASA_SUSPENSION', 'Comprobante de Pago Tasa Administrativa de Suspensión', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Comprobante de pago o depósito de la tasa administrativa por suspensión ($25.00 en ventanillas EPAA).', 'CLIENTE'),
(26, 'FORMULARIO_BENEFICIO_TERCERA_EDAD', 'Formulario de Solicitud de Descuento por Tercera Edad', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Formulario oficial valorado para solicitud de subsidio LOPAM para personas de 65 años o más ($1.00).', 'CLIENTE'),
(27, 'FORMULARIO_BENEFICIO_DISCAPACIDAD', 'Formulario de Solicitud de Descuento por Discapacidad', ARRAY['pdf','jpg','jpeg','png'], 5.00, true, false, 'Formulario oficial valorado para solicitud de subsidio bajo la Ley de Discapacidades ($1.00).', 'CLIENTE')
ON CONFLICT (tipo_documento_id) DO UPDATE 
SET codigo = EXCLUDED.codigo, nombre = EXCLUDED.nombre, origen = EXCLUDED.origen;

-- Sincronizar secuencia de documentos
SELECT setval('documents.tipo_documento_tipo_documento_id_seq', (SELECT MAX(tipo_documento_id) FROM documents.tipo_documento));


-- -----------------------------------------------------------------------------
-- 4. CATÁLOGO MAESTRO DE TIPOS DE TRÁMITE (tramites.tipo_solicitud)
-- -----------------------------------------------------------------------------
-- Preserva la secuencia y los 4 IDs originales de acometidas.tipo_solicitud:
--   1: NUEVA_ACOMETIDA
--   2: CAMBIO_MEDIDOR
--   3: CAMBIO_TITULAR
--   4: CAMBIO_TARIFA
-- Y agrega de forma limpia los nuevos trámites de beneficios y servicios.
-- -----------------------------------------------------------------------------

CREATE SEQUENCE IF NOT EXISTS tramites.tipo_solicitud_id_tipo_solicitud_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE TABLE IF NOT EXISTS tramites.tipo_solicitud (
    id_tipo_solicitud INTEGER PRIMARY KEY DEFAULT nextval('tramites.tipo_solicitud_id_tipo_solicitud_seq'),
    codigo VARCHAR(50) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    categoria_codigo VARCHAR(50) DEFAULT 'AGUA_POTABLE' REFERENCES tramites.cat_categoria_tramite(codigo),
    costo_base NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    tiempo_estimado_dias INT DEFAULT 5 NOT NULL,
    requiere_inspeccion BOOLEAN DEFAULT false NOT NULL,
    icono VARCHAR(50) DEFAULT 'file-text',
    color VARCHAR(20) DEFAULT '#3b82f6',
    activo BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER SEQUENCE tramites.tipo_solicitud_id_tipo_solicitud_seq OWNED BY tramites.tipo_solicitud.id_tipo_solicitud;

-- Sembrado exacto de los datos existentes y nuevos
INSERT INTO tramites.tipo_solicitud (
    id_tipo_solicitud, codigo, nombre, descripcion, categoria_codigo, costo_base, tiempo_estimado_dias, requiere_inspeccion, icono, color, activo, created_at
) VALUES
(
    1,
    'NUEVA_ACOMETIDA',
    'Nueva Acometida',
    'Instalación de acometida por primera vez en un predio',
    'AGUA_POTABLE',
    25.00,
    15,
    true,
    'droplets',
    '#3b82f6',
    true,
    '2026-07-31 09:33:59.561454+00'
),
(
    2,
    'CAMBIO_MEDIDOR',
    'Cambio de Medidor',
    'Sustitución de medidor por daño o antigüedad',
    'TECNICO',
    0.00,
    5,
    true,
    'gauge',
    '#6366f1',
    true,
    '2026-07-31 09:33:59.561454+00'
),
(
    3,
    'CAMBIO_TITULAR',
    'Cambio de Titular',
    'Cambio de dueño o responsable del predio',
    'ADMINISTRATIVO',
    5.00,
    5,
    false,
    'users',
    '#f59e0b',
    true,
    '2026-07-31 09:33:59.561454+00'
),
(
    4,
    'CAMBIO_TARIFA',
    'Cambio de Tarifa',
    'Re-categorización (ej. de Residencial a Comercial)',
    'ADMINISTRATIVO',
    0.00,
    3,
    false,
    'refresh-cw',
    '#0ea5e9',
    true,
    '2026-07-31 09:33:59.561454+00'
),
(
    5,
    'BENEFICIO_TERCERA_EDAD',
    'Descuento Tercera Edad',
    'Exoneración del 50% de la tarifa básica mensual para personas de 65 años o más',
    'BENEFICIO',
    1.00,
    3,
    false,
    'heart',
    '#10b981',
    true,
    NOW()
),
(
    6,
    'BENEFICIO_DISCAPACIDAD',
    'Descuento por Discapacidad',
    'Descuento tarifario para personas con carnet de discapacidad CONADIS/MSP',
    'BENEFICIO',
    1.00,
    3,
    false,
    'accessibility',
    '#8b5cf6',
    true,
    NOW()
),
(
    7,
    'SUSPENSION_SERVICIO',
    'Suspensión Temporal o Definitiva',
    'Suspensión voluntaria temporal o clausura definitiva del servicio a solicitud del titular',
    'ADMINISTRATIVO',
    25.00,
    3,
    true,
    'x-circle',
    '#ef4444',
    true,
    NOW()
),
(
    8,
    'REHABILITACION_SERVICIO',
    'Rehabilitación de Servicio',
    'Reapertura y reinstalación de servicio de una acometida previamente suspendida',
    'ADMINISTRATIVO',
    10.00,
    2,
    true,
    'check-circle',
    '#14b8a6',
    true,
    NOW()
),
(
    9,
    'CERTIFICADO_NO_ADEUDAR',
    'Certificado de No Adeudar',
    'Emisión de certificado oficial de solvencia con la empresa pública EPAA-AA',
    'ADMINISTRATIVO',
    2.00,
    1,
    false,
    'file-check',
    '#64748b',
    true,
    NOW()
)
ON CONFLICT (id_tipo_solicitud) DO UPDATE 
SET 
    codigo = EXCLUDED.codigo,
    nombre = EXCLUDED.nombre,
    descripcion = EXCLUDED.descripcion,
    categoria_codigo = EXCLUDED.categoria_codigo,
    costo_base = EXCLUDED.costo_base,
    tiempo_estimado_dias = EXCLUDED.tiempo_estimado_dias,
    requiere_inspeccion = EXCLUDED.requiere_inspeccion,
    icono = EXCLUDED.icono,
    color = EXCLUDED.color,
    activo = EXCLUDED.activo;

SELECT setval('tramites.tipo_solicitud_id_tipo_solicitud_seq', (SELECT MAX(id_tipo_solicitud) FROM tramites.tipo_solicitud));


-- -----------------------------------------------------------------------------
-- 4.1 MATRIZ DE ESTADOS POR TRÁMITE (tramites.tipo_solicitud_estado)
-- -----------------------------------------------------------------------------
-- Define qué estados específicos utiliza cada trámite, su orden en el stepper,
-- su etiqueta contextualizada y si es estado inicial o terminal.
-- Permite que cada trámite tenga sus propios estados aislados sin crear tablas.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tramites.tipo_solicitud_estado (
    id_tipo_solicitud INTEGER NOT NULL REFERENCES tramites.tipo_solicitud(id_tipo_solicitud) ON DELETE CASCADE,
    estado_codigo VARCHAR(50) NOT NULL REFERENCES tramites.cat_estado_solicitud(codigo),
    orden_flujo INTEGER NOT NULL,
    etiqueta_personalizada VARCHAR(100) NOT NULL,
    descripcion_paso TEXT,
    es_inicial BOOLEAN DEFAULT FALSE NOT NULL,
    es_terminal BOOLEAN DEFAULT FALSE NOT NULL,
    color VARCHAR(20) DEFAULT '#3b82f6',
    icono VARCHAR(50) DEFAULT 'circle',
    activo BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (id_tipo_solicitud, estado_codigo)
);

CREATE INDEX IF NOT EXISTS idx_tipo_solicitud_estado_flujo 
ON tramites.tipo_solicitud_estado (id_tipo_solicitud, orden_flujo);

-- -----------------------------------------------------------------------------
-- 4.2 GRAFO / MATRIZ DE TRANSICIONES POR TRÁMITE (tramites.tipo_solicitud_transicion)
-- -----------------------------------------------------------------------------
-- Motor de Workflow dinámico por datos. Sustituye condicionales quemados en código.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tramites.tipo_solicitud_transicion (
    id_transicion SERIAL PRIMARY KEY,
    id_tipo_solicitud INTEGER NOT NULL REFERENCES tramites.tipo_solicitud(id_tipo_solicitud) ON DELETE CASCADE,
    estado_origen VARCHAR(50) NOT NULL REFERENCES tramites.cat_estado_solicitud(codigo),
    estado_destino VARCHAR(50) NOT NULL REFERENCES tramites.cat_estado_solicitud(codigo),
    rol_permitido VARCHAR(50) DEFAULT 'ANALISTA',
    descripcion VARCHAR(255),
    activo BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_tramite_transicion UNIQUE (id_tipo_solicitud, estado_origen, estado_destino)
);

CREATE INDEX IF NOT EXISTS idx_transicion_lookup 
ON tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino)
WHERE activo IS TRUE;

-- -----------------------------------------------------------------------------
-- 4.3 VISTA DE CONSULTA PARA STEPPER DINÁMICO EN EL FRONTEND
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW tramites.v_stepper_estados_tramite AS
SELECT 
    tse.id_tipo_solicitud,
    ts.codigo AS tipo_tramite_codigo,
    ts.nombre AS tipo_tramite_nombre,
    tse.orden_flujo,
    tse.estado_codigo,
    tse.etiqueta_personalizada,
    tse.descripcion_paso,
    tse.es_inicial,
    tse.es_terminal,
    tse.color,
    tse.icono,
    ces.categoria_fase
FROM tramites.tipo_solicitud_estado tse
JOIN tramites.tipo_solicitud ts ON ts.id_tipo_solicitud = tse.id_tipo_solicitud
JOIN tramites.cat_estado_solicitud ces ON ces.codigo = tse.estado_codigo
WHERE tse.activo IS TRUE
ORDER BY tse.id_tipo_solicitud, tse.orden_flujo;

-- -----------------------------------------------------------------------------
-- SEMBRADO DE ESTADOS POR TRÁMITE (tramites.tipo_solicitud_estado)
-- -----------------------------------------------------------------------------

-- 1. Trámite 1: NUEVA ACOMETIDA (21 estados completos)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(1, 'DRAFT', 1, 'Borrador', 'Solicitud en elaboración por el cliente', true, false, '#94a3b8', 'file-edit'),
(1, 'DOCS_SUBMITTED', 2, 'Expediente Enviado', 'Documentación entregada y en cola de revisión', false, false, '#3b82f6', 'send'),
(1, 'DOCS_REJECTED', 3, 'Documentos Observados', 'Requisitos rechazados con observaciones', false, false, '#ef4444', 'alert-circle'),
(1, 'DOCS_APPROVED', 4, 'Expediente Aprobado', 'Requisitos documentales aprobados conforme', false, false, '#10b981', 'check-circle'),
(1, 'FACTURA_INSPECCION_EMITIDA', 5, 'Factura Inspección Emitida', 'Factura de tasa técnica emitida para pago', false, false, '#f59e0b', 'file-text'),
(1, 'PAGO_PENDIENTE', 6, 'Pago Pendiente', 'Esperando confirmación de pago de inspección', false, false, '#f59e0b', 'clock'),
(1, 'PAGO_CONFIRMADO', 7, 'Pago Confirmado', 'Comprobante validado en recaudación', false, false, '#10b981', 'dollar-sign'),
(1, 'ORDEN_INSPECCION_EMITIDA', 8, 'Orden de Inspección', 'Orden de trabajo asignada a cuadrilla técnica', false, false, '#6366f1', 'clipboard-list'),
(1, 'INSPECCION_EN_PROCESO', 9, 'Inspección en Terreno', 'Técnico evaluando factibilidad física en predio', false, false, '#8b5cf6', 'map-pin'),
(1, 'INFORME_EN_REVISION', 10, 'Informe en Revisión', 'Informe técnico de campo en evaluación', false, false, '#0ea5e9', 'search'),
(1, 'RECHAZADA_TECNICA', 11, 'Rechazada Técnica', 'Factibilidad no viable técnicamente', false, true, '#ef4444', 'x-circle'),
(1, 'INFORME_APROBADO', 12, 'Factibilidad Aprobada', 'Inspección aprobada conforme', false, false, '#10b981', 'check-check'),
(1, 'CONTRATO_GENERADO', 13, 'Contrato Generado', 'Contrato de adhesión emitido listo para firma', false, false, '#f59e0b', 'file-signature'),
(1, 'CONTRATO_FIRMADO', 14, 'Contrato Legalizado', 'Contrato firmado por el titular y la EPAA', false, false, '#10b981', 'check'),
(1, 'OT_INSTALACION_EMITIDA', 15, 'OT Instalación Emitida', 'Orden de conexión física emitida a fontanería', false, false, '#6366f1', 'wrench'),
(1, 'INSTALACION_EN_PROCESO', 16, 'En Instalación', 'Cuadrilla ejecutando obras físicas de conexión', false, false, '#8b5cf6', 'tool'),
(1, 'INSTALACION_FALLIDA', 17, 'Instalación Fallida', 'Imprevisto en terreno impidió instalar acometida', false, false, '#ef4444', 'alert-triangle'),
(1, 'INSTALACION_COMPLETADA', 18, 'Acometida Conectada', 'Medidor y tubería instalados conforme', false, false, '#10b981', 'badge-check'),
(1, 'REGISTRO_CATASTRAL_PENDIENTE', 19, 'Alta Catastral en Proceso', 'Generando cuenta catastral definitiva', false, false, '#0ea5e9', 'database'),
(1, 'SUMINISTRO_ACTIVO', 20, 'Suministro Activo', 'Cuenta creada y servicio de agua habilitado', false, true, '#10b981', 'droplets'),
(1, 'ANULADA', 21, 'Solicitud Anulada', 'Trámite anulado por desistimiento o caducidad', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 2. Trámite 2: CAMBIO DE MEDIDOR (10 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(2, 'DRAFT', 1, 'Borrador', 'Solicitud de sustitución en borrador', true, false, '#94a3b8', 'file-edit'),
(2, 'DOCS_SUBMITTED', 2, 'Solicitud Ingresada', 'Petición enviada para revisión técnica', false, false, '#3b82f6', 'send'),
(2, 'DOCS_REJECTED', 3, 'Documentos Observados', 'Observaciones en la documentación', false, false, '#ef4444', 'alert-circle'),
(2, 'DOCS_APPROVED', 4, 'Petición Aprobada', 'Cambio de medidor autorizado', false, false, '#10b981', 'check-circle'),
(2, 'OT_INSTALACION_EMITIDA', 5, 'OT Sustitución Emitida', 'Orden asignada a cuadrilla de medidores', false, false, '#6366f1', 'wrench'),
(2, 'INSTALACION_EN_PROCESO', 6, 'En Sustitución', 'Cuadrilla sustituyendo medidor en terreno', false, false, '#8b5cf6', 'tool'),
(2, 'INSTALACION_FALLIDA', 7, 'Sustitución Fallida', 'Impedimento técnico o acceso obstaculizado', false, false, '#ef4444', 'alert-triangle'),
(2, 'INSTALACION_COMPLETADA', 8, 'Nuevo Medidor Instalado', 'Medidor nuevo colocado y precintado', false, false, '#10b981', 'badge-check'),
(2, 'SUMINISTRO_ACTIVO', 9, 'Medidor Activo en Catastro', 'Catastro actualizado con nuevo número de serie', false, true, '#10b981', 'gauge'),
(2, 'ANULADA', 10, 'Trámite Anulado', 'Sustitución cancelada', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 3. Trámite 3: CAMBIO DE TITULAR (8 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(3, 'DRAFT', 1, 'Borrador', 'Solicitud en borrador', true, false, '#94a3b8', 'file-edit'),
(3, 'DOCS_SUBMITTED', 2, 'Expediente Ingresado', 'Documentos de dominio entregados', false, false, '#3b82f6', 'send'),
(3, 'DOCS_REJECTED', 3, 'Escrituras Observadas', 'Requisitos con observaciones legales', false, false, '#ef4444', 'alert-circle'),
(3, 'DOCS_APPROVED', 4, 'Dominio Validado', 'Escritura y cédula aprobadas por asesoría jurídica', false, false, '#10b981', 'check-circle'),
(3, 'PAGO_PENDIENTE', 5, 'Tasa Administrativa Pendiente', 'Pendiente de pago de tasa ($3.00 / $5.00)', false, false, '#f59e0b', 'clock'),
(3, 'PAGO_CONFIRMADO', 6, 'Tasa Cancelada', 'Pago de formulario confirmado en ventanilla', false, false, '#10b981', 'dollar-sign'),
(3, 'SUMINISTRO_ACTIVO', 7, 'Titular Actualizado', 'Titularidad y contrato actualizados en Catastro', false, true, '#10b981', 'users'),
(3, 'ANULADA', 8, 'Trámite Anulado', 'Solicitud cancelada', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 4. Trámite 4: CAMBIO DE TARIFA (6 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(4, 'DRAFT', 1, 'Borrador', 'Solicitud en borrador', true, false, '#94a3b8', 'file-edit'),
(4, 'DOCS_SUBMITTED', 2, 'Solicitud Ingresada', 'Petición de re-categorización enviada', false, false, '#3b82f6', 'send'),
(4, 'DOCS_REJECTED', 3, 'Petición Observada', 'Faltan respaldos de actividad económica o predial', false, false, '#ef4444', 'alert-circle'),
(4, 'DOCS_APPROVED', 4, 'Re-categorización Aprobada', 'Uso de suelo y categoría aprobados', false, false, '#10b981', 'check-circle'),
(4, 'SUMINISTRO_ACTIVO', 5, 'Tarifa Actualizada', 'Nueva categoría tarifaria aplicada en Catastro', false, true, '#10b981', 'refresh-cw'),
(4, 'ANULADA', 6, 'Trámite Anulado', 'Solicitud cancelada', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 5. Trámite 5: BENEFICIO TERCERA EDAD (6 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(5, 'DRAFT', 1, 'Borrador', 'Solicitud en borrador', true, false, '#94a3b8', 'file-edit'),
(5, 'DOCS_SUBMITTED', 2, 'Expediente Social Enviado', 'Cédula y formulario enviados para revisión', false, false, '#3b82f6', 'send'),
(5, 'DOCS_REJECTED', 3, 'Documentos Observados', 'Observaciones en cédula o residencia habitual', false, false, '#ef4444', 'alert-circle'),
(5, 'DOCS_APPROVED', 4, 'Derecho Validado (65+)', 'Edad y ausencia de deudas validadas conforme a LOPAM', false, false, '#10b981', 'check-circle'),
(5, 'SUMINISTRO_ACTIVO', 5, 'Beneficio 3ra Edad Activo', 'Subsidio del 50% activo en acometida_beneficio', false, true, '#10b981', 'heart'),
(5, 'ANULADA', 6, 'Trámite Anulado', 'Solicitud cancelada', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 6. Trámite 6: BENEFICIO DISCAPACIDAD (6 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(6, 'DRAFT', 1, 'Borrador', 'Solicitud en borrador', true, false, '#94a3b8', 'file-edit'),
(6, 'DOCS_SUBMITTED', 2, 'Expediente Social Enviado', 'Carnet CONADIS y formulario enviados para revisión', false, false, '#3b82f6', 'send'),
(6, 'DOCS_REJECTED', 3, 'Carnet/Documentos Observados', 'Carnet vencido o no legible', false, false, '#ef4444', 'alert-circle'),
(6, 'DOCS_APPROVED', 4, 'Discapacidad y Grado Validados', 'Porcentaje y vigencia CONADIS/MSP aprobados', false, false, '#10b981', 'check-circle'),
(6, 'SUMINISTRO_ACTIVO', 5, 'Beneficio Discapacidad Activo', 'Subsidio escalonado activo en acometida_beneficio', false, true, '#10b981', 'accessibility'),
(6, 'ANULADA', 6, 'Trámite Anulado', 'Solicitud cancelada', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 7. Trámite 7: SUSPENSIÓN DE SERVICIO (11 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(7, 'DRAFT', 1, 'Borrador', 'Solicitud en borrador', true, false, '#94a3b8', 'file-edit'),
(7, 'DOCS_SUBMITTED', 2, 'Solicitud Ingresada', 'Solicitud a Gerencia General entregada', false, false, '#3b82f6', 'send'),
(7, 'DOCS_REJECTED', 3, 'Solicitud Observada', 'Cuenta con valores pendientes o falta documento', false, false, '#ef4444', 'alert-circle'),
(7, 'DOCS_APPROVED', 4, 'Suspensión Autorizada', 'Cuenta sin mora y suspensión aprobada', false, false, '#10b981', 'check-circle'),
(7, 'PAGO_PENDIENTE', 5, 'Pago Tasa Suspensión Pendiente', 'Pendiente de pago de tasa administrativa ($25.00)', false, false, '#f59e0b', 'clock'),
(7, 'PAGO_CONFIRMADO', 6, 'Tasa Cancelada ($25.00)', 'Comprobante verificado en recaudación', false, false, '#10b981', 'dollar-sign'),
(7, 'OT_INSTALACION_EMITIDA', 7, 'Orden de Corte Emitida', 'Orden asignada a cuadrilla técnica de campo', false, false, '#6366f1', 'wrench'),
(7, 'INSTALACION_EN_PROCESO', 8, 'Cuadrilla en Corte', 'Técnicos ejecutando corte y precintado de acometida', false, false, '#8b5cf6', 'tool'),
(7, 'INSTALACION_COMPLETADA', 9, 'Corte Ejecutado en Campo', 'Acta técnica de corte y foto registradas', false, false, '#10b981', 'badge-check'),
(7, 'SUMINISTRO_ACTIVO', 10, 'Servicio Suspendido', 'Acometida pasada a SUSPENDIDA_VOLUNTARIA en Catastro', false, true, '#ef4444', 'x-circle'),
(7, 'ANULADA', 11, 'Trámite Anulado', 'Suspensión desistida', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 8. Trámite 8: REHABILITACIÓN DE SERVICIO (11 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(8, 'DRAFT', 1, 'Borrador', 'Solicitud de rehabilitación en borrador', true, false, '#94a3b8', 'file-edit'),
(8, 'DOCS_SUBMITTED', 2, 'Solicitud Ingresada', 'Petición de reapertura entregada para verificación', false, false, '#3b82f6', 'send'),
(8, 'DOCS_REJECTED', 3, 'Solicitud Observada', 'Cuenta con valores pendientes o documentación incompleta', false, false, '#ef4444', 'alert-circle'),
(8, 'DOCS_APPROVED', 4, 'Rehabilitación Autorizada', 'Cuenta al día y reapertura aprobada', false, false, '#10b981', 'check-circle'),
(8, 'PAGO_PENDIENTE', 5, 'Pago Tasa Rehabilitación Pendiente', 'Pendiente de pago de tasa de reconexión ($10.00)', false, false, '#f59e0b', 'clock'),
(8, 'PAGO_CONFIRMADO', 6, 'Tasa Cancelada ($10.00)', 'Pago verificado en recaudación', false, false, '#10b981', 'dollar-sign'),
(8, 'OT_INSTALACION_EMITIDA', 7, 'Orden de Reconexión Emitida', 'Orden asignada a cuadrilla técnica de campo', false, false, '#6366f1', 'wrench'),
(8, 'INSTALACION_EN_PROCESO', 8, 'Cuadrilla en Reconexión', 'Técnicos ejecutando reapertura física del servicio', false, false, '#8b5cf6', 'tool'),
(8, 'INSTALACION_COMPLETADA', 9, 'Reconexión Ejecutada en Campo', 'Acta técnica de reconexión registrada', false, false, '#10b981', 'badge-check'),
(8, 'SUMINISTRO_ACTIVO', 10, 'Servicio Rehabilitado', 'Acometida reactivada en Catastro comercial', false, true, '#10b981', 'check-circle'),
(8, 'ANULADA', 11, 'Trámite Anulado', 'Rehabilitación desistida', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- 9. Trámite 9: CERTIFICADO DE NO ADEUDAR (7 estados)
INSERT INTO tramites.tipo_solicitud_estado 
(id_tipo_solicitud, estado_codigo, orden_flujo, etiqueta_personalizada, descripcion_paso, es_inicial, es_terminal, color, icono)
VALUES
(9, 'DRAFT', 1, 'Borrador', 'Solicitud en borrador', true, false, '#94a3b8', 'file-edit'),
(9, 'DOCS_SUBMITTED', 2, 'Petición Ingresada', 'Cédula ingresada para verificación financiera', false, false, '#3b82f6', 'send'),
(9, 'DOCS_APPROVED', 3, 'Sin Deudas Pendientes', 'Verificación de cartera aprobada (sin saldos)', false, false, '#10b981', 'check-circle'),
(9, 'PAGO_PENDIENTE', 4, 'Pago Tasa ($2.00)', 'Pendiente pago especie valorada', false, false, '#f59e0b', 'clock'),
(9, 'PAGO_CONFIRMADO', 5, 'Tasa Cancelada', 'Pago verificado', false, false, '#10b981', 'dollar-sign'),
(9, 'SUMINISTRO_ACTIVO', 6, 'Certificado Emitido', 'Certificado digital firmado con código QR', false, true, '#10b981', 'file-badge'),
(9, 'ANULADA', 7, 'Trámite Anulado', 'Petición cancelada', false, true, '#64748b', 'ban')
ON CONFLICT (id_tipo_solicitud, estado_codigo) DO UPDATE
SET orden_flujo = EXCLUDED.orden_flujo, etiqueta_personalizada = EXCLUDED.etiqueta_personalizada, es_terminal = EXCLUDED.es_terminal;

-- -----------------------------------------------------------------------------
-- SEMBRADO DE TRANSICIONES POR TRÁMITE (tramites.tipo_solicitud_transicion)
-- -----------------------------------------------------------------------------

-- Transiciones Trámite 1: NUEVA ACOMETIDA
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(1, 'DRAFT',                        'DOCS_SUBMITTED',               'Cliente envía requisitos completos'),
(1, 'DRAFT',                        'ANULADA',                      'Desistimiento en borrador'),
(1, 'DOCS_SUBMITTED',               'DOCS_APPROVED',                'Analista aprueba requisitos documentales'),
(1, 'DOCS_SUBMITTED',               'DOCS_REJECTED',                'Analista observa o rechaza documentos'),
(1, 'DOCS_SUBMITTED',               'ANULADA',                      'Anulación de solicitud'),
(1, 'DOCS_REJECTED',                'DOCS_SUBMITTED',               'Cliente resube documentos subsanados'),
(1, 'DOCS_REJECTED',                'DOCS_APPROVED',                'Analista reconsidera y aprueba'),
(1, 'DOCS_REJECTED',                'ANULADA',                      'Desistimiento por observaciones'),
(1, 'DOCS_APPROVED',                'FACTURA_INSPECCION_EMITIDA',   'Emisión de orden de cobro de inspección'),
(1, 'DOCS_APPROVED',                'ANULADA',                      'Anulación voluntaria'),
(1, 'FACTURA_INSPECCION_EMITIDA',   'PAGO_PENDIENTE',               'Esperando pago en ventanilla o web'),
(1, 'FACTURA_INSPECCION_EMITIDA',   'PAGO_CONFIRMADO',              'Pago validado inmediatamente'),
(1, 'FACTURA_INSPECCION_EMITIDA',   'ANULADA',                      'Caducidad de orden de cobro'),
(1, 'PAGO_PENDIENTE',               'PAGO_CONFIRMADO',              'Confirmación de recaudación'),
(1, 'PAGO_PENDIENTE',               'FACTURA_INSPECCION_EMITIDA',   'Re-emisión de comprobante'),
(1, 'PAGO_PENDIENTE',               'ANULADA',                      'Falta de pago dentro del plazo'),
(1, 'PAGO_CONFIRMADO',              'ORDEN_INSPECCION_EMITIDA',     'Envío de orden a cuadrilla técnica'),
(1, 'PAGO_CONFIRMADO',              'ANULADA',                      'Anulación con nota de crédito'),
(1, 'ORDEN_INSPECCION_EMITIDA',     'INSPECCION_EN_PROCESO',        'Cuadrilla inicia inspección en terreno'),
(1, 'ORDEN_INSPECCION_EMITIDA',     'ANULADA',                      'Cancelación de orden técnica'),
(1, 'INSPECCION_EN_PROCESO',        'INFORME_EN_REVISION',          'Carga de informe de campo'),
(1, 'INFORME_EN_REVISION',          'INFORME_APROBADO',             'Aprobación de factibilidad técnica'),
(1, 'INFORME_EN_REVISION',          'RECHAZADA_TECNICA',            'Inviabilidad técnica constatada'),
(1, 'INFORME_APROBADO',             'CONTRATO_GENERADO',            'Generación de contrato de servicio'),
(1, 'CONTRATO_GENERADO',            'CONTRATO_FIRMADO',             'Legalización y firma del contrato'),
(1, 'CONTRATO_GENERADO',            'ANULADA',                      'Titular no suscribe contrato'),
(1, 'CONTRATO_FIRMADO',             'OT_INSTALACION_EMITIDA',       'Emisión de OT de conexión física'),
(1, 'OT_INSTALACION_EMITIDA',       'INSTALACION_EN_PROCESO',       'Fontaneros inician obras en vía'),
(1, 'INSTALACION_EN_PROCESO',       'INSTALACION_COMPLETADA',       'Acometida y medidor instalados'),
(1, 'INSTALACION_EN_PROCESO',       'INSTALACION_FALLIDA',          'Inconveniente físico impide conexión'),
(1, 'INSTALACION_FALLIDA',          'OT_INSTALACION_EMITIDA',       'Reasignación de orden técnica'),
(1, 'INSTALACION_FALLIDA',          'ANULADA',                      'Imposibilidad definitiva de conexión'),
(1, 'INSTALACION_COMPLETADA',       'REGISTRO_CATASTRAL_PENDIENTE', 'Envío a Catastro para alta comercial'),
(1, 'INSTALACION_COMPLETADA',       'SUMINISTRO_ACTIVO',            'Activación inmediata del servicio'),
(1, 'REGISTRO_CATASTRAL_PENDIENTE', 'SUMINISTRO_ACTIVO',            'Cuenta registrada y servicio habilitado')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 2: CAMBIO DE MEDIDOR
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(2, 'DRAFT',                  'DOCS_SUBMITTED',         'Envío de solicitud de cambio de medidor'),
(2, 'DRAFT',                  'ANULADA',                'Desistimiento'),
(2, 'DOCS_SUBMITTED',         'DOCS_APPROVED',          'Aprobación técnica de sustitución'),
(2, 'DOCS_SUBMITTED',         'DOCS_REJECTED',          'Observaciones a la solicitud'),
(2, 'DOCS_SUBMITTED',         'ANULADA',                'Anulación'),
(2, 'DOCS_REJECTED',          'DOCS_SUBMITTED',         'Resubida de documentación'),
(2, 'DOCS_REJECTED',          'ANULADA',                'Desistimiento'),
(2, 'DOCS_APPROVED',          'OT_INSTALACION_EMITIDA', 'Emisión de OT de cambio de medidor'),
(2, 'DOCS_APPROVED',          'ANULADA',                'Anulación'),
(2, 'OT_INSTALACION_EMITIDA', 'INSTALACION_EN_PROCESO', 'Cuadrilla inicia retiro e instalación'),
(2, 'OT_INSTALACION_EMITIDA', 'ANULADA',                'Cancelación de orden'),
(2, 'INSTALACION_EN_PROCESO', 'INSTALACION_COMPLETADA', 'Nuevo medidor instalado con éxito'),
(2, 'INSTALACION_EN_PROCESO', 'INSTALACION_FALLIDA',    'Dificultad de acceso al medidor'),
(2, 'INSTALACION_FALLIDA',    'OT_INSTALACION_EMITIDA', 'Re-programación de cuadrilla'),
(2, 'INSTALACION_FALLIDA',    'ANULADA',                'Cancelación por impedimento permanente'),
(2, 'INSTALACION_COMPLETADA', 'SUMINISTRO_ACTIVO',      'Actualización en catastro de nuevo número de medidor')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 3: CAMBIO DE TITULAR
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(3, 'DRAFT',          'DOCS_SUBMITTED',   'Envío de escrituras y cédula'),
(3, 'DRAFT',          'ANULADA',          'Desistimiento'),
(3, 'DOCS_SUBMITTED', 'DOCS_APPROVED',    'Asesoría jurídica aprueba dominio'),
(3, 'DOCS_SUBMITTED', 'DOCS_REJECTED',    'Observaciones legales a la escritura'),
(3, 'DOCS_SUBMITTED', 'ANULADA',          'Anulación'),
(3, 'DOCS_REJECTED',  'DOCS_SUBMITTED',   'Resubida de escrituras corregidas'),
(3, 'DOCS_REJECTED',  'ANULADA',          'Desistimiento'),
(3, 'DOCS_APPROVED',  'PAGO_PENDIENTE',   'Emisión de orden de pago formulario'),
(3, 'DOCS_APPROVED',  'PAGO_CONFIRMADO',  'Pago inmediato confirmado'),
(3, 'DOCS_APPROVED',  'SUMINISTRO_ACTIVO','Actualización inmediata sin costo'),
(3, 'DOCS_APPROVED',  'ANULADA',          'Anulación'),
(3, 'PAGO_PENDIENTE', 'PAGO_CONFIRMADO',  'Confirmación de recaudación'),
(3, 'PAGO_PENDIENTE', 'ANULADA',          'Falta de pago'),
(3, 'PAGO_CONFIRMADO','SUMINISTRO_ACTIVO','Actualización de titular en catastro y acometida'),
(3, 'PAGO_CONFIRMADO','ANULADA',          'Anulación con nota de crédito')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 4: CAMBIO DE TARIFA
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(4, 'DRAFT',          'DOCS_SUBMITTED',   'Envío de solicitud de cambio tarifario'),
(4, 'DRAFT',          'ANULADA',          'Desistimiento'),
(4, 'DOCS_SUBMITTED', 'DOCS_APPROVED',    'Inspección comercial aprueba nueva categoría'),
(4, 'DOCS_SUBMITTED', 'DOCS_REJECTED',    'Observaciones a la solicitud'),
(4, 'DOCS_SUBMITTED', 'ANULADA',          'Anulación'),
(4, 'DOCS_REJECTED',  'DOCS_SUBMITTED',   'Resubida de documentación'),
(4, 'DOCS_REJECTED',  'ANULADA',          'Desistimiento'),
(4, 'DOCS_APPROVED',  'SUMINISTRO_ACTIVO','Actualización de categoría tarifaria en catastro'),
(4, 'DOCS_APPROVED',  'ANULADA',          'Anulación')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 5: BENEFICIO TERCERA EDAD
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(5, 'DRAFT',          'DOCS_SUBMITTED',   'Envío de cédula y formulario 3ra edad'),
(5, 'DRAFT',          'ANULADA',          'Desistimiento'),
(5, 'DOCS_SUBMITTED', 'DOCS_APPROVED',    'Validación de edad (65+) y sin deudas'),
(5, 'DOCS_SUBMITTED', 'DOCS_REJECTED',    'Cédula no legible o no reside en predio'),
(5, 'DOCS_SUBMITTED', 'ANULADA',          'Anulación'),
(5, 'DOCS_REJECTED',  'DOCS_SUBMITTED',   'Resubida de documentos'),
(5, 'DOCS_REJECTED',  'ANULADA',          'Desistimiento'),
(5, 'DOCS_APPROVED',  'SUMINISTRO_ACTIVO','Activación del subsidio del 50% en acometida_beneficio'),
(5, 'DOCS_APPROVED',  'ANULADA',          'Anulación')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 6: BENEFICIO DISCAPACIDAD
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(6, 'DRAFT',          'DOCS_SUBMITTED',   'Envío de carnet CONADIS/MSP y formulario'),
(6, 'DRAFT',          'ANULADA',          'Desistimiento'),
(6, 'DOCS_SUBMITTED', 'DOCS_APPROVED',    'Validación de porcentaje y vigencia CONADIS'),
(6, 'DOCS_SUBMITTED', 'DOCS_REJECTED',    'Carnet caducado o grado insuficiente'),
(6, 'DOCS_SUBMITTED', 'ANULADA',          'Anulación'),
(6, 'DOCS_REJECTED',  'DOCS_SUBMITTED',   'Resubida de carnet actualizado'),
(6, 'DOCS_REJECTED',  'ANULADA',          'Desistimiento'),
(6, 'DOCS_APPROVED',  'SUMINISTRO_ACTIVO','Activación del subsidio escalonado en acometida_beneficio'),
(6, 'DOCS_APPROVED',  'ANULADA',          'Anulación')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 7: SUSPENSIÓN DE SERVICIO
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(7, 'DRAFT',                  'DOCS_SUBMITTED',         'Envío de solicitud a Gerencia General'),
(7, 'DRAFT',                  'ANULADA',                'Desistimiento'),
(7, 'DOCS_SUBMITTED',         'DOCS_APPROVED',          'Aprobación administrativa de suspensión'),
(7, 'DOCS_SUBMITTED',         'DOCS_REJECTED',          'Valores pendientes de mora impiden suspensión'),
(7, 'DOCS_SUBMITTED',         'ANULADA',                'Anulación'),
(7, 'DOCS_REJECTED',          'DOCS_SUBMITTED',         'Resubida de factura cancelada'),
(7, 'DOCS_REJECTED',          'ANULADA',                'Desistimiento'),
(7, 'DOCS_APPROVED',          'PAGO_PENDIENTE',         'Emisión de tasa administrativa ($25)'),
(7, 'DOCS_APPROVED',          'PAGO_CONFIRMADO',        'Pago verificado en caja'),
(7, 'DOCS_APPROVED',          'OT_INSTALACION_EMITIDA', 'Emisión directa de orden de corte'),
(7, 'DOCS_APPROVED',          'ANULADA',                'Anulación'),
(7, 'PAGO_PENDIENTE',         'PAGO_CONFIRMADO',        'Recaudación confirmada'),
(7, 'PAGO_PENDIENTE',         'ANULADA',                'Falta de pago de tasa'),
(7, 'PAGO_CONFIRMADO',        'OT_INSTALACION_EMITIDA', 'Orden de corte asignada a cuadrilla'),
(7, 'PAGO_CONFIRMADO',        'ANULADA',                'Anulación'),
(7, 'OT_INSTALACION_EMITIDA', 'INSTALACION_EN_PROCESO', 'Cuadrilla inicia operativo de corte'),
(7, 'OT_INSTALACION_EMITIDA', 'ANULADA',                'Cancelación de orden técnica'),
(7, 'INSTALACION_EN_PROCESO', 'INSTALACION_COMPLETADA', 'Corte físico y precintado ejecutado'),
(7, 'INSTALACION_COMPLETADA', 'SUMINISTRO_ACTIVO',      'Actualización a estado SUSPENDIDA en Catastro')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 8: REHABILITACIÓN DE SERVICIO
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(8, 'DRAFT',                  'DOCS_SUBMITTED',         'Envío de solicitud de rehabilitación'),
(8, 'DRAFT',                  'ANULADA',                'Desistimiento'),
(8, 'DOCS_SUBMITTED',         'DOCS_APPROVED',          'Aprobación administrativa de rehabilitación'),
(8, 'DOCS_SUBMITTED',         'DOCS_REJECTED',          'Valores pendientes o requisitos observados'),
(8, 'DOCS_SUBMITTED',         'ANULADA',                'Anulación'),
(8, 'DOCS_REJECTED',          'DOCS_SUBMITTED',         'Resubida de documentación subsanada'),
(8, 'DOCS_REJECTED',          'ANULADA',                'Desistimiento'),
(8, 'DOCS_APPROVED',          'PAGO_PENDIENTE',         'Emisión de tasa de rehabilitación ($10.00)'),
(8, 'DOCS_APPROVED',          'PAGO_CONFIRMADO',        'Pago inmediato confirmado en caja'),
(8, 'DOCS_APPROVED',          'OT_INSTALACION_EMITIDA', 'Emisión directa de orden de reconexión'),
(8, 'DOCS_APPROVED',          'ANULADA',                'Anulación'),
(8, 'PAGO_PENDIENTE',         'PAGO_CONFIRMADO',        'Recaudación confirmada'),
(8, 'PAGO_PENDIENTE',         'ANULADA',                'Falta de pago de tasa'),
(8, 'PAGO_CONFIRMADO',        'OT_INSTALACION_EMITIDA', 'Orden de reconexión asignada a cuadrilla'),
(8, 'PAGO_CONFIRMADO',        'ANULADA',                'Anulación'),
(8, 'OT_INSTALACION_EMITIDA', 'INSTALACION_EN_PROCESO', 'Cuadrilla inicia reconexión en terreno'),
(8, 'OT_INSTALACION_EMITIDA', 'ANULADA',                'Cancelación de orden técnica'),
(8, 'INSTALACION_EN_PROCESO', 'INSTALACION_COMPLETADA', 'Reconexión física ejecutada'),
(8, 'INSTALACION_COMPLETADA', 'SUMINISTRO_ACTIVO',      'Servicio reactivado en Catastro')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;

-- Transiciones Trámite 9: CERTIFICADO DE NO ADEUDAR
INSERT INTO tramites.tipo_solicitud_transicion (id_tipo_solicitud, estado_origen, estado_destino, descripcion) VALUES
(9, 'DRAFT',          'DOCS_SUBMITTED',   'Ingreso de cédula para certificado'),
(9, 'DRAFT',          'ANULADA',          'Desistimiento'),
(9, 'DOCS_SUBMITTED', 'DOCS_APPROVED',    'Verificación de cartera aprobada (sin deuda)'),
(9, 'DOCS_SUBMITTED', 'ANULADA',          'Anulación'),
(9, 'DOCS_APPROVED',  'PAGO_PENDIENTE',   'Emisión de cobro de tasa ($2.00)'),
(9, 'DOCS_APPROVED',  'PAGO_CONFIRMADO',  'Pago inmediato confirmado'),
(9, 'DOCS_APPROVED',  'SUMINISTRO_ACTIVO','Emisión directa del certificado'),
(9, 'DOCS_APPROVED',  'ANULADA',          'Anulación'),
(9, 'PAGO_PENDIENTE', 'PAGO_CONFIRMADO',  'Pago confirmado en ventanilla o pasarela'),
(9, 'PAGO_PENDIENTE', 'ANULADA',          'Falta de pago'),
(9, 'PAGO_CONFIRMADO','SUMINISTRO_ACTIVO','Emisión digital de certificado con QR')
ON CONFLICT (id_tipo_solicitud, estado_origen, estado_destino) DO NOTHING;


-- -----------------------------------------------------------------------------
-- 5. REQUISITOS POR TRÁMITE (tramites.tramite_requisito)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tramites.tramite_requisito (
    id_requisito VARCHAR(50) PRIMARY KEY,
    id_tipo_solicitud INT NOT NULL REFERENCES tramites.tipo_solicitud(id_tipo_solicitud) ON DELETE CASCADE,
    tipo_documento_id INT NOT NULL REFERENCES documents.tipo_documento(tipo_documento_id),
    descripcion VARCHAR(255) NOT NULL,
    tipo VARCHAR(20) DEFAULT 'documento',
    es_obligatorio BOOLEAN DEFAULT true NOT NULL,
    costo NUMERIC(10,2) DEFAULT 0.00 NOT NULL,
    nota TEXT,
    orden INT DEFAULT 1 NOT NULL,
    activo BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO tramites.tramite_requisito 
(id_requisito, id_tipo_solicitud, tipo_documento_id, descripcion, tipo, es_obligatorio, costo, nota, orden)
VALUES
-- Requisitos: 1 - Nueva Acometida
('nan-01', 1, 1,  'Cédula de identidad del beneficiario (copia legible)', 'documento', true,  0.00, 'Titular del predio', 1),
('nan-02', 1, 15, 'Papeleta de votación del beneficiario', 'documento', true,  0.00, 'Último proceso electoral', 2),
('nan-03', 1, 3,  'Escritura del predio inscrita en Registro de la Propiedad', 'documento', true, 0.00, 'Copia certificada', 3),
('nan-04', 1, 16, 'Comprobante de pago de impuesto predial del año vigente', 'documento', true, 0.00, 'Emitido por GADM-AA', 4),
('nan-05', 1, 17, 'Certificado de no adeudar al Municipio (GADM-AA)', 'documento', true,  0.00, 'Vigente', 5),
('nan-06', 1, 17, 'Certificado de no adeudar a EPAA-AA', 'documento', true,  0.00, 'Del titular', 6),
('nan-07', 1, 4,  'Fotografía de la fachada del predio', 'documento', false, 0.00, 'Opcional para georreferenciación', 7),

-- Requisitos: 3 - Cambio de Titular
('ct-01', 3, 1,  'Copia de cédula y papeleta de votación del nuevo titular', 'documento', true,  0.00, 'Documentos vigentes (Natural o Representante Legal)', 1),
('ct-02', 3, 2,  'Última factura de consumo cancelada',                       'documento', true,  0.00, 'La más reciente sin valores pendientes de pago', 2),
('ct-03', 3, 3,  'Escrituras públicas inscritas en el Registro de la Propiedad', 'documento', true, 0.00, 'Copia notariada o simple según el caso', 3),
('ct-04', 3, 16, 'Pago del impuesto predial del año en curso',               'documento', true,  0.00, 'Año vigente emitido por GADM-AA', 4),
('ct-05', 3, 22, 'Formulario de solicitud de cambio de titular — Persona Natural', 'formulario', false, 3.00, 'Disponible en Ventanillas EPAA-AA ($3.00) — Aplica Persona Natural', 5),
('ct-06', 3, 23, 'Formulario de solicitud de cambio de titular — Persona Jurídica', 'formulario', false, 5.00, 'Disponible en Ventanillas EPAA-AA ($5.00) — Aplica Persona Jurídica', 6),
('ct-07', 3, 19, 'Nombramiento de Representante Legal vigente',              'documento', false, 0.00, 'Obligatorio únicamente para Personas Jurídicas', 7),

-- Requisitos: 5 - Beneficio Tercera Edad
('bte-01', 5, 1,  'Copia de cédula que acredite ser adulto mayor (65 años o más)', 'documento', true,  0.00, 'Cédula de identidad vigente', 1),
('bte-02', 5, 2,  'Última factura de consumo de agua cancelada',                   'documento', true,  0.00, 'La más reciente', 2),
('bte-03', 5, 26, 'Formulario de solicitud de descuento por tercera edad',         'formulario', true, 1.00, 'Disponible en Ventanillas EPAA-AA ($1.00)', 3),

-- Requisitos: 6 - Beneficio Discapacidad
('bd-01', 6, 1,  'Copia de cédula del beneficiario',                              'documento', true,  0.00, 'Cédula de identidad vigente', 1),
('bd-02', 6, 18, 'Carnet de CONADIS o certificado del Ministerio de Salud',         'documento', true,  0.00, 'Documento que acredite la condición de discapacidad. Vigente.', 2),
('bd-03', 6, 2,  'Última factura de consumo de agua cancelada',                   'documento', true,  0.00, 'La más reciente', 3),
('bd-04', 6, 27, 'Formulario de solicitud de descuento por discapacidad',          'formulario', true, 1.00, 'Disponible en Ventanillas EPAA-AA ($1.00)', 4),

-- Requisitos: 7 - Suspensión Temporal o Definitiva
('sus-01', 7, 24, 'Solicitud dirigida al Gerente General (motivo: temporal o definitiva)', 'formulario', true,  1.00, 'Redactar en papel o solicitar formulario en ventanillas EPAA-AA ($1.00)', 1),
('sus-02', 7, 1,  'Copia de cédula y papeleta de votación actualizada del titular',       'documento',  true,  0.00, 'Del titular de la cuenta (o representante legal acreditado)', 2),
('sus-03', 7, 25, 'Comprobante de pago de la tasa administrativa por suspensión',        'pago',       true, 25.00, 'Cancelado en ventanillas de recaudación EPAA-AA ($25.00)', 3),
('sus-04', 7, 2,  'Copia de la última factura cancelada',                                'documento',  true,  0.00, 'Factura más reciente pagada (sin valores pendientes de mora)', 4),
('sus-05', 7, 9,  'Acta o fotografía de suspensión en campo',                            'documento',  false, 0.00, 'Emitida por la cuadrilla técnica tras ejecutar el corte físico', 5),

-- Requisitos: 8 - Rehabilitación de Servicio
('rehab-01', 8, 1,  'Copia de cédula de identidad del titular',                          'documento', true,  0.00, 'Titular de la cuenta o representante legal', 1),
('rehab-02', 8, 2,  'Última factura de consumo cancelada',                               'documento', true,  0.00, 'Sin valores pendientes de mora', 2),
('rehab-03', 8, 17, 'Certificado de no adeudar a EPAA-AA',                               'documento', false, 0.00, 'Verificación de solvencia de la cuenta', 3)
ON CONFLICT (id_requisito) DO UPDATE 
SET descripcion = EXCLUDED.descripcion, tipo_documento_id = EXCLUDED.tipo_documento_id, costo = EXCLUDED.costo, orden = EXCLUDED.orden;


-- -----------------------------------------------------------------------------
-- 6. TABLA PRINCIPAL TRANSACCIONAL (tramites.solicitud) Y SOPORTE
-- -----------------------------------------------------------------------------

-- Secuencia para numeración automática de solicitudes
CREATE SEQUENCE IF NOT EXISTS tramites.seq_solicitud
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;

CREATE TABLE IF NOT EXISTS tramites.solicitud (
    id_solicitud UUID PRIMARY KEY DEFAULT public.uuid_generate_v4(),
    numero_solicitud VARCHAR(30) UNIQUE NOT NULL,
    id_tipo_solicitud INTEGER NOT NULL DEFAULT 1 REFERENCES tramites.tipo_solicitud(id_tipo_solicitud),
    id_cliente VARCHAR(13) NOT NULL,
    id_usuario UUID REFERENCES public.usuarios(usuario_id),
    
    -- Vínculo opcional con acometida física existente (NULL en nuevas conexiones)
    acometida_id VARCHAR(10) REFERENCES public.acometida(acometida_id),
    
    -- Campos compatibles con acometidas.solicitud
    tipo_persona VARCHAR(50) NOT NULL DEFAULT 'NATURAL' REFERENCES tramites.cat_tipo_persona(codigo),
    tipo_acometida VARCHAR(50) NOT NULL DEFAULT 'AGUA_POTABLE',
    uso_predio VARCHAR(50) NOT NULL DEFAULT 'RESIDENCIAL',
    direccion VARCHAR(500) NOT NULL,
    clave_catastral VARCHAR(100),
    geom public.geometry(Point, 4326),
    estado VARCHAR(50) NOT NULL DEFAULT 'DRAFT' REFERENCES tramites.cat_estado_solicitud(codigo),
    
    prioridad_codigo VARCHAR(50) DEFAULT 'NORMAL' REFERENCES tramites.cat_prioridad(codigo),
    canal_atencion_codigo VARCHAR(50) DEFAULT 'WEB_CLIENTES' REFERENCES tramites.cat_canal_atencion(codigo),
    
    -- Payload flexible para datos específicos según tipo de trámite
    datos_adicionales JSONB DEFAULT '{}'::jsonb,
    
    id_analista UUID,
    motivo_rechazo TEXT,
    fecha_finalizacion TIMESTAMPTZ,
    
    is_deleted BOOLEAN DEFAULT false,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Asegurar default en instalaciones donde la tabla ya existía
ALTER TABLE tramites.solicitud
    ALTER COLUMN id_tipo_solicitud SET DEFAULT 1;

-- Tablas de Trazabilidad y Gestión Operativa
CREATE TABLE IF NOT EXISTS tramites.solicitud_historial (
    id_historial UUID PRIMARY KEY DEFAULT public.uuid_generate_v4(),
    id_solicitud UUID NOT NULL REFERENCES tramites.solicitud(id_solicitud) ON DELETE CASCADE,
    estado_anterior VARCHAR(50) REFERENCES tramites.cat_estado_solicitud(codigo),
    estado_nuevo VARCHAR(50) NOT NULL REFERENCES tramites.cat_estado_solicitud(codigo),
    id_usuario_accion UUID,
    comentario TEXT,
    datos_extra JSONB DEFAULT '{}'::jsonb,
    fecha_cambio TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Asegurar columna fecha_cambio en instalaciones previas
ALTER TABLE tramites.solicitud_historial
    ADD COLUMN IF NOT EXISTS fecha_cambio TIMESTAMPTZ DEFAULT NOW();

UPDATE tramites.solicitud_historial
SET fecha_cambio = created_at
WHERE fecha_cambio IS NULL;

CREATE TABLE IF NOT EXISTS tramites.solicitud_orden_trabajo (
    id_solicitud UUID NOT NULL REFERENCES tramites.solicitud(id_solicitud) ON DELETE CASCADE,
    id_orden_trabajo UUID NOT NULL REFERENCES work_orders.orden_trabajo(id_orden_trabajo) ON DELETE CASCADE,
    tipo_orden VARCHAR(50) NOT NULL,
    numero_orden VARCHAR(30),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (id_solicitud, id_orden_trabajo)
);

CREATE TABLE IF NOT EXISTS tramites.solicitud_observacion (
    id_observacion UUID PRIMARY KEY DEFAULT public.uuid_generate_v4(),
    id_solicitud UUID NOT NULL REFERENCES tramites.solicitud(id_solicitud) ON DELETE CASCADE,
    id_usuario UUID NOT NULL REFERENCES public.usuarios(usuario_id),
    es_publica_ciudadano BOOLEAN DEFAULT true NOT NULL,
    titulo VARCHAR(150),
    mensaje TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Restaurar Foreign Keys de integridad referencial de forma segura (idempotente y NOT VALID para cero bloqueos)
DO $$
BEGIN
    -- FK id_cliente -> public.cliente(cliente_id)
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'solicitud_id_cliente_fkey'
          AND conrelid = 'tramites.solicitud'::regclass
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'cliente' AND table_type = 'BASE TABLE'
    ) THEN
        ALTER TABLE tramites.solicitud
            ADD CONSTRAINT solicitud_id_cliente_fkey
            FOREIGN KEY (id_cliente) REFERENCES public.cliente(cliente_id) NOT VALID;
    END IF;

    -- FK id_analista -> public.usuarios(usuario_id)
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'solicitud_id_analista_fkey'
          AND conrelid = 'tramites.solicitud'::regclass
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'usuarios' AND table_type = 'BASE TABLE'
    ) THEN
        ALTER TABLE tramites.solicitud
            ADD CONSTRAINT solicitud_id_analista_fkey
            FOREIGN KEY (id_analista) REFERENCES public.usuarios(usuario_id) NOT VALID;
    END IF;

    -- FK tipo_acometida -> acometidas.cat_tipo_acometida(codigo)
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'solicitud_tipo_acometida_fkey'
          AND conrelid = 'tramites.solicitud'::regclass
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'acometidas' AND table_name = 'cat_tipo_acometida' AND table_type = 'BASE TABLE'
    ) THEN
        ALTER TABLE tramites.solicitud
            ADD CONSTRAINT solicitud_tipo_acometida_fkey
            FOREIGN KEY (tipo_acometida) REFERENCES acometidas.cat_tipo_acometida(codigo) NOT VALID;
    END IF;

    -- FK uso_predio -> acometidas.cat_uso_predio(codigo)
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'solicitud_uso_predio_fkey'
          AND conrelid = 'tramites.solicitud'::regclass
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'acometidas' AND table_name = 'cat_uso_predio' AND table_type = 'BASE TABLE'
    ) THEN
        ALTER TABLE tramites.solicitud
            ADD CONSTRAINT solicitud_uso_predio_fkey
            FOREIGN KEY (uso_predio) REFERENCES acometidas.cat_uso_predio(codigo) NOT VALID;
    END IF;

    -- FK tipo_orden -> acometidas.cat_tipo_orden(codigo)
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'solicitud_orden_trabajo_tipo_orden_fkey'
          AND conrelid = 'tramites.solicitud_orden_trabajo'::regclass
    ) AND EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'acometidas' AND table_name = 'cat_tipo_orden' AND table_type = 'BASE TABLE'
    ) THEN
        ALTER TABLE tramites.solicitud_orden_trabajo
            ADD CONSTRAINT solicitud_orden_trabajo_tipo_orden_fkey
            FOREIGN KEY (tipo_orden) REFERENCES acometidas.cat_tipo_orden(codigo) NOT VALID;
    END IF;
END $$;


-- -----------------------------------------------------------------------------
-- 7. FUNCIONES Y TRIGGERS DEL MOTOR TRANSACCIONAL (tramites.*)
-- -----------------------------------------------------------------------------

-- 7.1 Generación de Código Único de Solicitud (SOL-EPAA-YYYY-0000001)
CREATE OR REPLACE FUNCTION tramites.fn_generar_numero_solicitud() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.numero_solicitud IS NULL OR NEW.numero_solicitud = '' THEN
        NEW.numero_solicitud :=
            'SOL-EPAA-'
            || TO_CHAR(NOW(), 'YYYY')
            || '-'
            || LPAD(nextval('tramites.seq_solicitud')::TEXT, 7, '0');
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_generar_numero_solicitud ON tramites.solicitud;
CREATE TRIGGER trg_generar_numero_solicitud
BEFORE INSERT ON tramites.solicitud
FOR EACH ROW
EXECUTE FUNCTION tramites.fn_generar_numero_solicitud();

-- 7.2 Actualización de timestamp updated_at
CREATE OR REPLACE FUNCTION tramites.fn_set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_solicitud_updated_at ON tramites.solicitud;
CREATE TRIGGER trg_solicitud_updated_at
BEFORE UPDATE ON tramites.solicitud
FOR EACH ROW
EXECUTE FUNCTION tramites.fn_set_updated_at();

-- 7.3 Máquina de Estados Inteligente y Dinámica por Tipo de Trámite
-- Consulta tramites.tipo_solicitud_transicion de forma 100% data-driven
CREATE OR REPLACE FUNCTION tramites.fn_validar_transicion(
    p_id_tipo_solicitud integer,
    p_estado_actual character varying,
    p_nuevo_estado character varying
) RETURNS boolean
LANGUAGE plpgsql AS $$
DECLARE
    v_has_transitions boolean;
BEGIN
    -- Mismo estado no requiere cambio ni transición
    IF p_estado_actual = p_nuevo_estado THEN
        RETURN TRUE;
    END IF;

    -- Transición hacia ANULADA universalmente válida desde cualquier estado no terminal
    IF p_nuevo_estado = 'ANULADA' AND p_estado_actual NOT IN ('SUMINISTRO_ACTIVO', 'COMPLETADA', 'ANULADA', 'DOCS_REJECTED', 'RECHAZADA_TECNICA') THEN
        RETURN TRUE;
    END IF;

    -- 1. Verificación dinámica en la matriz de transiciones tramites.tipo_solicitud_transicion
    SELECT EXISTS (
        SELECT 1 FROM tramites.tipo_solicitud_transicion 
        WHERE (id_tipo_solicitud = p_id_tipo_solicitud OR (p_id_tipo_solicitud IS NULL AND id_tipo_solicitud = 1))
          AND activo = TRUE
    ) INTO v_has_transitions;

    IF v_has_transitions THEN
        RETURN EXISTS (
            SELECT 1 
            FROM tramites.tipo_solicitud_transicion
            WHERE (id_tipo_solicitud = p_id_tipo_solicitud OR (p_id_tipo_solicitud IS NULL AND id_tipo_solicitud = 1))
              AND estado_origen = p_estado_actual
              AND estado_destino = p_nuevo_estado
              AND activo = TRUE
        );
    END IF;

    -- 2. Fallback de seguridad en caso de trámites sin configurar en la matriz de transiciones
    IF p_id_tipo_solicitud IS NULL OR p_id_tipo_solicitud = 1 THEN
        RETURN CASE
            WHEN p_estado_actual = 'DRAFT'                        AND p_nuevo_estado IN ('DOCS_SUBMITTED', 'ANULADA')                    THEN TRUE
            WHEN p_estado_actual = 'DOCS_SUBMITTED'               AND p_nuevo_estado IN ('DOCS_APPROVED', 'DOCS_REJECTED', 'ANULADA')    THEN TRUE
            WHEN p_estado_actual = 'DOCS_REJECTED'                AND p_nuevo_estado IN ('DOCS_SUBMITTED', 'DOCS_APPROVED', 'ANULADA')   THEN TRUE
            WHEN p_estado_actual = 'DOCS_APPROVED'                AND p_nuevo_estado IN ('FACTURA_INSPECCION_EMITIDA', 'ANULADA')        THEN TRUE
            WHEN p_estado_actual = 'FACTURA_INSPECCION_EMITIDA'   AND p_nuevo_estado IN ('PAGO_PENDIENTE', 'PAGO_CONFIRMADO', 'ANULADA') THEN TRUE
            WHEN p_estado_actual = 'PAGO_PENDIENTE'               AND p_nuevo_estado IN ('PAGO_CONFIRMADO', 'FACTURA_INSPECCION_EMITIDA', 'ANULADA') THEN TRUE
            WHEN p_estado_actual = 'PAGO_CONFIRMADO'              AND p_nuevo_estado IN ('ORDEN_INSPECCION_EMITIDA', 'ANULADA')          THEN TRUE
            WHEN p_estado_actual = 'ORDEN_INSPECCION_EMITIDA'     AND p_nuevo_estado IN ('INSPECCION_EN_PROCESO', 'ANULADA')             THEN TRUE
            WHEN p_estado_actual = 'INSPECCION_EN_PROCESO'        AND p_nuevo_estado IN ('INFORME_EN_REVISION')                          THEN TRUE
            WHEN p_estado_actual = 'INFORME_EN_REVISION'          AND p_nuevo_estado IN ('INFORME_APROBADO', 'RECHAZADA_TECNICA')        THEN TRUE
            WHEN p_estado_actual = 'INFORME_APROBADO'             AND p_nuevo_estado IN ('CONTRATO_GENERADO')                            THEN TRUE
            WHEN p_estado_actual = 'CONTRATO_GENERADO'            AND p_nuevo_estado IN ('CONTRATO_FIRMADO', 'ANULADA')                  THEN TRUE
            WHEN p_estado_actual = 'CONTRATO_FIRMADO'             AND p_nuevo_estado IN ('OT_INSTALACION_EMITIDA')                       THEN TRUE
            WHEN p_estado_actual = 'OT_INSTALACION_EMITIDA'       AND p_nuevo_estado IN ('INSTALACION_EN_PROCESO')                       THEN TRUE
            WHEN p_estado_actual = 'INSTALACION_EN_PROCESO'       AND p_nuevo_estado IN ('INSTALACION_COMPLETADA', 'INSTALACION_FALLIDA') THEN TRUE
            WHEN p_estado_actual = 'INSTALACION_FALLIDA'          AND p_nuevo_estado IN ('OT_INSTALACION_EMITIDA', 'ANULADA')            THEN TRUE
            WHEN p_estado_actual = 'INSTALACION_COMPLETADA'       AND p_nuevo_estado IN ('REGISTRO_CATASTRAL_PENDIENTE', 'SUMINISTRO_ACTIVO') THEN TRUE
            WHEN p_estado_actual = 'REGISTRO_CATASTRAL_PENDIENTE' AND p_nuevo_estado IN ('SUMINISTRO_ACTIVO')                            THEN TRUE
            ELSE FALSE
        END;
    END IF;

    RETURN FALSE;
END;
$$;

CREATE OR REPLACE FUNCTION tramites.fn_enforce_state_machine() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.estado <> NEW.estado THEN
        IF NOT tramites.fn_validar_transicion(NEW.id_tipo_solicitud, OLD.estado, NEW.estado) THEN
            RAISE EXCEPTION 'Transición de estado inválida para trámite %: % → %', 
                NEW.id_tipo_solicitud, OLD.estado, NEW.estado;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_state_machine ON tramites.solicitud;
CREATE TRIGGER trg_state_machine
BEFORE UPDATE OF estado ON tramites.solicitud
FOR EACH ROW
EXECUTE FUNCTION tramites.fn_enforce_state_machine();

-- 7.4 Función de validación de usuario en historial (el trigger se activa tras la migración de datos)
CREATE OR REPLACE FUNCTION tramites.fn_validar_usuario_accion() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.id_usuario_accion IS NULL THEN
        RETURN NEW;
    END IF;

    IF EXISTS (SELECT 1 FROM public.usuarios WHERE usuario_id = NEW.id_usuario_accion) OR
       EXISTS (SELECT 1 FROM public.cliente_usuario WHERE cliente_usuario_id = NEW.id_usuario_accion) THEN
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'El id_usuario_accion (%) no existe en public.usuarios ni en public.cliente_usuario', NEW.id_usuario_accion;
END;
$$;

-- 7.5 Función centralizada de cambio de estado
CREATE OR REPLACE FUNCTION tramites.fn_cambiar_estado_solicitud(
    p_id_solicitud uuid, 
    p_nuevo_estado character varying, 
    p_id_usuario uuid, 
    p_comentario text DEFAULT NULL::text, 
    p_datos_extra jsonb DEFAULT '{}'::jsonb
) RETURNS void
LANGUAGE plpgsql AS $$
DECLARE
    v_estado_anterior VARCHAR(50);
BEGIN
    SELECT estado INTO v_estado_anterior
    FROM tramites.solicitud
    WHERE id_solicitud = p_id_solicitud
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Solicitud % no encontrada en tramites.solicitud', p_id_solicitud;
    END IF;

    UPDATE tramites.solicitud
    SET estado = p_nuevo_estado, updated_at = NOW()
    WHERE id_solicitud = p_id_solicitud;

    INSERT INTO tramites.solicitud_historial (
        id_solicitud, estado_anterior, estado_nuevo,
        id_usuario_accion, comentario, datos_extra,
        fecha_cambio, created_at
    ) VALUES (
        p_id_solicitud, v_estado_anterior, p_nuevo_estado,
        p_id_usuario, p_comentario, p_datos_extra,
        NOW(), NOW()
    );
END;
$$;

-- 7.6 Vínculo de Cambio de Titularidad con documents.* y public.propietario_acometida
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'propietario_acometida') THEN
        ALTER TABLE public.propietario_acometida 
            ADD COLUMN IF NOT EXISTS documento_id UUID REFERENCES documents.documento(documento_id) ON DELETE SET NULL,
            ADD COLUMN IF NOT EXISTS id_solicitud UUID REFERENCES tramites.solicitud(id_solicitud) ON DELETE SET NULL;
            
        CREATE INDEX IF NOT EXISTS idx_propietario_acometida_doc ON public.propietario_acometida (documento_id) WHERE documento_id IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_propietario_acometida_sol ON public.propietario_acometida (id_solicitud) WHERE id_solicitud IS NOT NULL;
    END IF;
END $$;

-- Eliminar sobrecarga previa de 7 parámetros para evitar ambigüedad (42725: function is not unique)
DROP FUNCTION IF EXISTS public.fn_cambiar_propietario_acometida(
    character varying,
    character varying,
    uuid,
    character varying,
    character varying,
    numeric,
    text
);

-- Actualizar fn_cambiar_propietario_acometida para soportar documento_id, id_solicitud y replicación a documents.relacion_acometida
CREATE OR REPLACE FUNCTION public.fn_cambiar_propietario_acometida(
    p_acometida_id character varying, 
    p_nuevo_cliente_id character varying, 
    p_usuario_id uuid DEFAULT NULL::uuid, 
    p_numero_tramite character varying DEFAULT NULL::character varying, 
    p_documento_respaldo character varying DEFAULT NULL::character varying, 
    p_lectura_corte numeric DEFAULT NULL::numeric, 
    p_observacion text DEFAULT NULL::text,
    p_documento_id uuid DEFAULT NULL::uuid,
    p_id_solicitud uuid DEFAULT NULL::uuid
) RETURNS uuid
LANGUAGE plpgsql AS $$
DECLARE
    v_cliente_actual character varying(13);
    v_medidor_actual character varying(20);
    v_predio_actual character varying(25);
    v_nuevo_registro_id UUID;
    v_ahora timestamp with time zone := now();
BEGIN
    -- 1. Bloqueo pesimista para serializar transacciones concurrentes sobre la misma acometida
    SELECT cliente_id, numero_medidor, predio_clave_catastral
    INTO v_cliente_actual, v_medidor_actual, v_predio_actual
    FROM public.acometida
    WHERE acometida_id = p_acometida_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Error de validación: La acometida % no existe.', p_acometida_id;
    END IF;

    -- 2. Validar que el cliente receptor exista en el padrón
    IF NOT EXISTS (SELECT 1 FROM public.cliente WHERE cliente_id = p_nuevo_cliente_id) THEN
        RAISE EXCEPTION 'Error de validación: El cliente receptor % no se encuentra registrado en el sistema.', p_nuevo_cliente_id;
    END IF;

    -- 3. Validar que no se esté asignando al mismo propietario actual
    IF v_cliente_actual = p_nuevo_cliente_id THEN
        RAISE EXCEPTION 'Operación rechazada: El cliente % ya es el propietario vigente de la acometida %.', p_nuevo_cliente_id, p_acometida_id;
    END IF;

    -- 4. Cerrar la vigencia del propietario que entrega (establecer fecha_hasta)
    UPDATE public.propietario_acometida
    SET fecha_hasta = v_ahora,
        updated_at = v_ahora
    WHERE acometida_id = p_acometida_id
      AND fecha_hasta IS NULL;

    -- 5. Registrar la nueva titularidad con su snapshot técnico y documental
    INSERT INTO public.propietario_acometida (
        acometida_id,
        cliente_id_anterior,
        cliente_id_actual,
        fecha_desde,
        numero_medidor,
        lectura_corte,
        numero_tramite,
        documento_respaldo,
        predio_clave_catastral,
        usuario_id,
        observacion,
        documento_id,
        id_solicitud
    ) VALUES (
        p_acometida_id,
        v_cliente_actual,
        p_nuevo_cliente_id,
        v_ahora,
        v_medidor_actual,
        p_lectura_corte,
        p_numero_tramite,
        p_documento_respaldo,
        v_predio_actual,
        p_usuario_id,
        p_observacion,
        p_documento_id,
        p_id_solicitud
    )
    RETURNING propietario_acometida_id INTO v_nuevo_registro_id;

    -- 6. Actualizar el titular vigente en la tabla acometida
    UPDATE public.acometida
    SET cliente_id = p_nuevo_cliente_id,
        updated_at = v_ahora
    WHERE acometida_id = p_acometida_id;

    -- 7. Integración documental: Replicar documentos hacia documents.relacion_acometida
    IF p_id_solicitud IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'documents' AND table_name = 'relacion_acometida') THEN
        INSERT INTO documents.relacion_acometida (documento_id, acometida_id)
        SELECT rs.documento_id, p_acometida_id
        FROM documents.relacion_solicitud rs
        WHERE rs.solicitud_id = p_id_solicitud
        ON CONFLICT (documento_id) DO NOTHING;
    END IF;

    IF p_documento_id IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'documents' AND table_name = 'relacion_acometida') THEN
        INSERT INTO documents.relacion_acometida (documento_id, acometida_id)
        VALUES (p_documento_id, p_acometida_id)
        ON CONFLICT (documento_id) DO NOTHING;
    END IF;

    RETURN v_nuevo_registro_id;
END;
$$;

-- 7.7 Trigger de Automatización de Cambio de Titular al finalizar el trámite
CREATE OR REPLACE FUNCTION tramites.fn_trg_aplicar_cambio_titular() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_documento_id UUID;
    v_lectura_corte NUMERIC(10,2);
BEGIN
    -- Actúa cuando el trámite de CAMBIO_TITULAR (id_tipo_solicitud = 3) alcanza estado SUMINISTRO_ACTIVO
    IF NEW.id_tipo_solicitud = 3 AND NEW.estado = 'SUMINISTRO_ACTIVO' AND (OLD.estado IS DISTINCT FROM NEW.estado) THEN
        IF NEW.acometida_id IS NULL THEN
            RAISE EXCEPTION 'El trámite de cambio de titular % requiere tener asignada la acometida_id correspondiente', NEW.numero_solicitud;
        END IF;

        -- Localizar documento de escritura de propiedad en el expediente digital
        SELECT rs.documento_id INTO v_documento_id
        FROM documents.relacion_solicitud rs
        JOIN documents.documento d ON d.documento_id = rs.documento_id
        WHERE rs.solicitud_id = NEW.id_solicitud
          AND d.tipo_documento_id = 3
        LIMIT 1;

        BEGIN
            v_lectura_corte := (NEW.datos_adicionales->>'lectura_corte')::numeric;
        EXCEPTION WHEN OTHERS THEN
            v_lectura_corte := NULL;
        END;

        PERFORM public.fn_cambiar_propietario_acometida(
            p_acometida_id := NEW.acometida_id,
            p_nuevo_cliente_id := NEW.id_cliente,
            p_usuario_id := NEW.id_analista,
            p_numero_tramite := NEW.numero_solicitud,
            p_documento_respaldo := COALESCE(NEW.datos_adicionales->>'documento_respaldo', 'Escritura Pública Registrada / Trámite ' || NEW.numero_solicitud),
            p_lectura_corte := v_lectura_corte,
            p_observacion := 'Traspaso de titularidad aprobado y ejecutado mediante trámite ' || NEW.numero_solicitud,
            p_documento_id := v_documento_id,
            p_id_solicitud := NEW.id_solicitud
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tramite_cambio_titular_completado ON tramites.solicitud;
CREATE TRIGGER trg_tramite_cambio_titular_completado
AFTER UPDATE OF estado ON tramites.solicitud
FOR EACH ROW
EXECUTE FUNCTION tramites.fn_trg_aplicar_cambio_titular();

-- 7.8 Función Transaccional de Suspensión de Acometida (Conexión con cat_estados_acometida y documents.*)
CREATE OR REPLACE FUNCTION public.fn_suspender_servicio_acometida(
    p_acometida_id character varying,
    p_tipo_suspension character varying DEFAULT 'TEMPORAL'::character varying,
    p_usuario_id uuid DEFAULT NULL::uuid,
    p_numero_tramite character varying DEFAULT NULL::character varying,
    p_motivo text DEFAULT 'Suspensión voluntaria a solicitud del titular'::text,
    p_observaciones text DEFAULT NULL::text,
    p_id_solicitud uuid DEFAULT NULL::uuid,
    p_documento_id uuid DEFAULT NULL::uuid,
    p_fecha_efectiva timestamptz DEFAULT NOW(),
    p_ubicacion_evento public.geometry DEFAULT NULL
) RETURNS bigint
LANGUAGE plpgsql AS $$
DECLARE
    v_estado_actual_id INT;
    v_estado_nuevo_id INT;
    v_nuevo_historial_id BIGINT;
    v_usuario_id UUID;
BEGIN
    -- 1. Bloqueo determinista y validación de existencia de la acometida
    SELECT estado_id INTO v_estado_actual_id
    FROM public.acometida
    WHERE acometida_id = p_acometida_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Acometida % no existe en la base de datos.', p_acometida_id;
    END IF;

    -- 2. Determinar estado destino en public.cat_estados_acometida
    -- 3: SUSPENDIDA_VOLUNTARIA (si es temporal)
    -- 15: RETIRADA o 5: CLAUSURADA (si es definitiva)
    IF UPPER(TRIM(p_tipo_suspension)) IN ('DEFINITIVA', 'PERMANENTE', 'CLAUSURA', 'BAJA') THEN
        SELECT id_estado INTO v_estado_nuevo_id
        FROM public.cat_estados_acometida
        WHERE id_estado = 15 OR UPPER(nombre) = 'RETIRADA'
        ORDER BY CASE WHEN id_estado = 15 THEN 1 ELSE 2 END
        LIMIT 1;

        IF v_estado_nuevo_id IS NULL THEN
            v_estado_nuevo_id := 5; -- CLAUSURADA como fallback seguro
        END IF;
    ELSE
        SELECT id_estado INTO v_estado_nuevo_id
        FROM public.cat_estados_acometida
        WHERE id_estado = 3 OR UPPER(nombre) = 'SUSPENDIDA_VOLUNTARIA'
        ORDER BY CASE WHEN id_estado = 3 THEN 1 ELSE 2 END
        LIMIT 1;

        IF v_estado_nuevo_id IS NULL THEN
            v_estado_nuevo_id := 3;
        END IF;
    END IF;

    -- Validar que no esté ya en ese estado
    IF v_estado_actual_id = v_estado_nuevo_id THEN
        RAISE EXCEPTION 'La acometida % ya se encuentra en el estado solicitado (ID: %).', p_acometida_id, v_estado_nuevo_id;
    END IF;

    -- Resolver usuario responsable (sin UUID ficticio que viole FK hacia public.usuarios)
    v_usuario_id := p_usuario_id;
    IF v_usuario_id IS NULL THEN
        SELECT usuario_id INTO v_usuario_id
        FROM public.usuarios
        WHERE activo = TRUE
        ORDER BY created_at ASC
        LIMIT 1;
    END IF;

    IF v_usuario_id IS NULL THEN
        RAISE EXCEPTION 'No se pudo determinar un usuario responsable válido en public.usuarios para suspender la acometida %.', p_acometida_id;
    END IF;

    -- 3. Registrar en acometidas.acometida_estado_historial (Dispara trg_sync_acometida_estado automáticamente)
    INSERT INTO acometidas.acometida_estado_historial (
        acometida_id,
        estado_anterior_id,
        estado_nuevo_id,
        fecha_cambio,
        fecha_efectiva,
        motivo,
        documento_respaldo,
        observaciones,
        usuario_id,
        origen,
        id_documento,
        ubicacion_evento
    ) VALUES (
        p_acometida_id,
        v_estado_actual_id,
        v_estado_nuevo_id,
        NOW(),
        COALESCE(p_fecha_efectiva, NOW()),
        p_motivo,
        p_numero_tramite,
        p_observaciones,
        v_usuario_id,
        'WEB',
        p_documento_id,
        p_ubicacion_evento
    )
    RETURNING historial_id INTO v_nuevo_historial_id;

    -- 4. Replicación documental: Vincular documentos de la solicitud a documents.relacion_acometida
    IF p_id_solicitud IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'documents' AND table_name = 'relacion_acometida') THEN
        INSERT INTO documents.relacion_acometida (documento_id, acometida_id)
        SELECT rs.documento_id, p_acometida_id
        FROM documents.relacion_solicitud rs
        WHERE rs.solicitud_id = p_id_solicitud
        ON CONFLICT (documento_id) DO NOTHING;
    END IF;

    IF p_documento_id IS NOT NULL AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'documents' AND table_name = 'relacion_acometida') THEN
        INSERT INTO documents.relacion_acometida (documento_id, acometida_id)
        VALUES (p_documento_id, p_acometida_id)
        ON CONFLICT (documento_id) DO NOTHING;
    END IF;

    RETURN v_nuevo_historial_id;
END;
$$;

-- 7.9 Trigger de Automatización de Suspensión de Servicio al finalizar el trámite
CREATE OR REPLACE FUNCTION tramites.fn_trg_aplicar_suspension_servicio() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_documento_id UUID;
    v_tipo_suspension VARCHAR(20);
    v_motivo TEXT;
BEGIN
    -- Actúa cuando el trámite de SUSPENSION_SERVICIO (id_tipo_solicitud = 7) alcanza SUMINISTRO_ACTIVO (finalizado)
    IF NEW.id_tipo_solicitud = 7 AND NEW.estado = 'SUMINISTRO_ACTIVO' AND (OLD.estado IS DISTINCT FROM NEW.estado) THEN
        IF NEW.acometida_id IS NULL THEN
            RAISE EXCEPTION 'El trámite de suspensión % requiere tener asignada la acometida_id correspondiente', NEW.numero_solicitud;
        END IF;

        -- Localizar documento de solicitud o evidencia de suspensión en el expediente digital
        SELECT rs.documento_id INTO v_documento_id
        FROM documents.relacion_solicitud rs
        JOIN documents.documento d ON d.documento_id = rs.documento_id
        WHERE rs.solicitud_id = NEW.id_solicitud
          AND d.tipo_documento_id IN (24, 9, 25, 7)
        ORDER BY CASE 
            WHEN d.tipo_documento_id = 9 THEN 1  -- EVIDENCIA_SUSPENSION (Acta técnica de campo)
            WHEN d.tipo_documento_id = 24 THEN 2 -- FORMULARIO_SUSPENSION_SERVICIO
            ELSE 3 
        END
        LIMIT 1;

        v_tipo_suspension := COALESCE(NEW.datos_adicionales->>'tipo_suspension', 'TEMPORAL');
        v_motivo := COALESCE(NEW.datos_adicionales->>'motivo', 'Suspensión voluntaria solicitada mediante trámite ' || NEW.numero_solicitud);

        PERFORM public.fn_suspender_servicio_acometida(
            p_acometida_id := NEW.acometida_id,
            p_tipo_suspension := v_tipo_suspension,
            p_usuario_id := NEW.id_analista,
            p_numero_tramite := NEW.numero_solicitud,
            p_motivo := v_motivo,
            p_observaciones := 'Suspensión ejecutada automáticamente por finalización del trámite ' || NEW.numero_solicitud,
            p_id_solicitud := NEW.id_solicitud,
            p_documento_id := v_documento_id
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tramite_suspension_completado ON tramites.solicitud;
CREATE TRIGGER trg_tramite_suspension_completado
AFTER UPDATE OF estado ON tramites.solicitud
FOR EACH ROW
EXECUTE FUNCTION tramites.fn_trg_aplicar_suspension_servicio();


-- -----------------------------------------------------------------------------
-- -----------------------------------------------------------------------------
-- 7.10 CONEXIÓN CON ACOMETIDA_BENEFICIO (INSERCIÓN DIRECTA TRAS APROBACIÓN)
-- -----------------------------------------------------------------------------
-- La lógica de cálculo, pliegos tarifarios y facturación reside en el backend.
-- Este módulo únicamente gestiona los requisitos en documents.* e inserta el
-- registro activo en public.acometida_beneficio al aprobarse el trámite.
-- -----------------------------------------------------------------------------

-- 1. Ampliar acometida_beneficio con id_solicitud y documento_soporte_id si no existen
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'acometida_beneficio') THEN
        ALTER TABLE public.acometida_beneficio 
        ADD COLUMN IF NOT EXISTS id_solicitud UUID REFERENCES tramites.solicitud(id_solicitud);

        ALTER TABLE public.acometida_beneficio 
        ADD COLUMN IF NOT EXISTS documento_soporte_id UUID REFERENCES documents.documento(documento_id);

        CREATE INDEX IF NOT EXISTS idx_acometida_beneficio_solicitud ON public.acometida_beneficio (id_solicitud) WHERE id_solicitud IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_acometida_beneficio_doc ON public.acometida_beneficio (documento_soporte_id) WHERE documento_soporte_id IS NOT NULL;
    END IF;
END $$;

-- 2. Índices de rendimiento para acelerar validaciones de subsidio activo
-- Se definen como índices regulares (B-Tree) para garantizar 100% de tolerancia
-- a datos históricos duplicados en acometida_beneficio (cero errores 23505)
CREATE INDEX IF NOT EXISTS idx_acometida_un_beneficio_por_grupo_no_acumulable
ON public.acometida_beneficio (acometida_id, grupo_beneficio)
WHERE (estado = 'ACTIVO' AND es_acumulable IS FALSE);

CREATE INDEX IF NOT EXISTS idx_cliente_un_beneficio_por_grupo_no_acumulable
ON public.acometida_beneficio (cliente_id, grupo_beneficio)
WHERE (estado = 'ACTIVO' AND es_acumulable IS FALSE);


-- -----------------------------------------------------------------------------
-- 7.11 FUNCIÓN TRANSACCIONAL DE INSERCIÓN EN ACOMETIDA_BENEFICIO
-- -----------------------------------------------------------------------------
-- Inserta directamente en public.acometida_beneficio para que el backend aplique
-- los cálculos y replica los respaldos cargados a documents.relacion_acometida.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_aplicar_beneficio_acometida(
    p_acometida_id character varying,
    p_cliente_id character varying,
    p_tipo_beneficio_codigo character varying, -- 'TERCERA_EDAD' o 'DISCAPACIDAD'
    p_usuario_id uuid DEFAULT NULL::uuid,
    p_numero_resolucion character varying DEFAULT NULL::character varying,
    p_carnet_conadis character varying DEFAULT NULL::character varying,
    p_porcentaje_discapacidad numeric DEFAULT NULL::numeric,
    p_fecha_inicio date DEFAULT CURRENT_DATE,
    p_fecha_vencimiento date DEFAULT NULL::date,
    p_id_solicitud uuid DEFAULT NULL::uuid,
    p_documento_id uuid DEFAULT NULL::uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_tipo_beneficio_id integer;
    v_grupo_beneficio character varying(50);
    v_es_acumulable boolean;
    v_requiere_escala boolean;
    v_concepto_id integer;
    v_id_beneficio uuid;
BEGIN
    -- 1. Validar existencia de la acometida
    IF NOT EXISTS (SELECT 1 FROM public.acometida WHERE acometida_id = p_acometida_id) THEN
        RAISE EXCEPTION 'Acometida % no encontrada en catastro', p_acometida_id;
    END IF;

    -- 2. Validar existencia del cliente en el padrón (public.cliente requiere tipo_identificacion_id y cliente_id_valido NOT NULL)
    IF NOT EXISTS (SELECT 1 FROM public.cliente WHERE cliente_id = p_cliente_id) THEN
        RAISE EXCEPTION 'Error de validación: El cliente % no se encuentra registrado en public.cliente.', p_cliente_id;
    END IF;

    -- 3. Obtener metadatos del tipo de beneficio desde catálogo existente
    SELECT id_tipo_beneficio, grupo_beneficio, es_acumulable
    INTO v_tipo_beneficio_id, v_grupo_beneficio, v_es_acumulable
    FROM public.cat_tipo_beneficio
    WHERE codigo = p_tipo_beneficio_codigo AND activo IS TRUE
    LIMIT 1;

    IF v_tipo_beneficio_id IS NULL THEN
        SELECT id_tipo_beneficio, grupo_beneficio, es_acumulable
        INTO v_tipo_beneficio_id, v_grupo_beneficio, v_es_acumulable
        FROM public.cat_tipo_beneficio
        WHERE codigo ILIKE '%' || p_tipo_beneficio_codigo || '%'
        LIMIT 1;
    END IF;

    IF v_tipo_beneficio_id IS NULL THEN
        v_tipo_beneficio_id := CASE WHEN p_tipo_beneficio_codigo = 'TERCERA_EDAD' THEN 1 ELSE 2 END;
        v_grupo_beneficio := 'VULNERABILIDAD';
        v_es_acumulable := false;
    END IF;

    -- 4. Obtener concepto de cobro de descuento existente
    SELECT id_concepto INTO v_concepto_id
    FROM public.concepto_cobro
    WHERE codigo = CASE 
        WHEN p_tipo_beneficio_codigo = 'TERCERA_EDAD' THEN 'DESC_TERCERA_EDAD_AGUA'
        WHEN p_tipo_beneficio_codigo = 'DISCAPACIDAD' THEN 'DESC_DISCAPACIDAD_AGUA'
        ELSE 'DESC_CRUZ_ROJA'
    END
    LIMIT 1;

    IF v_concepto_id IS NULL THEN
        SELECT id_concepto INTO v_concepto_id
        FROM public.concepto_cobro
        WHERE tipo_calculo = 'DESCUENTO'
        LIMIT 1;
    END IF;

    IF v_concepto_id IS NULL THEN
        SELECT concepto_cobro_id INTO v_concepto_id
        FROM public.acometida_beneficio
        LIMIT 1;
    END IF;

    IF v_concepto_id IS NULL THEN
        v_concepto_id := 1;
    END IF;

    -- 5. Exclusión mutua e integridad legal (si no es acumulable):
    -- Si existe otro beneficio activo del mismo grupo en el mismo predio, revocar anterior
    IF NOT v_es_acumulable THEN
        UPDATE public.acometida_beneficio
        SET estado = 'REVOCADO',
            fecha_fin = CURRENT_DATE,
            motivo_finalizacion = CASE 
                WHEN cliente_id <> p_cliente_id THEN 'CAMBIO_BENEFICIARIO'
                ELSE 'ACTUALIZACION_SUBSIDIO'
            END,
            updated_at = NOW()
        WHERE acometida_id = p_acometida_id
          AND grupo_beneficio = v_grupo_beneficio
          AND estado = 'ACTIVO';

        -- Principio de Residencia Habitual (LOPAM Art. 73):
        -- Un ciudadano solo puede gozar del subsidio en una única acometida en todo el cantón.
        -- Si tenía un subsidio activo en otra acometida, se revoca por mudanza
        UPDATE public.acometida_beneficio
        SET estado = 'REVOCADO',
            fecha_fin = CURRENT_DATE,
            motivo_finalizacion = 'MUDANZA',
            updated_at = NOW()
        WHERE cliente_id = p_cliente_id
          AND grupo_beneficio = v_grupo_beneficio
          AND acometida_id <> p_acometida_id
          AND estado = 'ACTIVO';
    END IF;

    -- 6. Insertar el nuevo beneficio activo
    INSERT INTO public.acometida_beneficio (
        id_acometida_beneficio,
        acometida_id,
        cliente_id,
        tipo_beneficio_id,
        concepto_cobro_id,
        grupo_beneficio,
        es_acumulable,
        numero_resolucion,
        carnet_conadis,
        porcentaje_discapacidad,
        fecha_inicio,
        fecha_vencimiento,
        fecha_fin,
        motivo_finalizacion,
        estado,
        id_solicitud,
        documento_soporte_id,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        p_acometida_id,
        p_cliente_id,
        v_tipo_beneficio_id,
        v_concepto_id,
        v_grupo_beneficio,
        v_es_acumulable,
        p_numero_resolucion,
        p_carnet_conadis,
        p_porcentaje_discapacidad,
        COALESCE(p_fecha_inicio, CURRENT_DATE),
        p_fecha_vencimiento,
        NULL,
        NULL,
        'ACTIVO',
        p_id_solicitud,
        p_documento_id,
        NOW(),
        NOW()
    )
    RETURNING id_acometida_beneficio INTO v_id_beneficio;

    -- 7. Integración documental: Replicar documentos del expediente hacia documents.relacion_acometida
    IF p_id_solicitud IS NOT NULL AND EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'documents' AND table_name = 'relacion_acometida'
    ) THEN
        INSERT INTO documents.relacion_acometida (documento_id, acometida_id)
        SELECT rs.documento_id, p_acometida_id
        FROM documents.relacion_solicitud rs
        WHERE rs.solicitud_id = p_id_solicitud
        ON CONFLICT (documento_id) DO NOTHING;
    END IF;

    IF p_documento_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'documents' AND table_name = 'relacion_acometida'
    ) THEN
        INSERT INTO documents.relacion_acometida (documento_id, acometida_id)
        VALUES (p_documento_id, p_acometida_id)
        ON CONFLICT (documento_id) DO NOTHING;
    END IF;

    RETURN v_id_beneficio;
END;
$$;


-- -----------------------------------------------------------------------------
-- 7.12 TRIGGER AUTOMÁTICO DE ACTIVACIÓN DE BENEFICIOS SOCIALES
-- -----------------------------------------------------------------------------
-- Cuando una solicitud de BENEFICIO_TERCERA_EDAD (5) o BENEFICIO_DISCAPACIDAD (6)
-- alcanza el estado final SUMINISTRO_ACTIVO, aplica el beneficio en catastro.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION tramites.fn_trg_aplicar_beneficio_social()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_documento_id uuid;
    v_tipo_beneficio varchar(50);
    v_carnet_conadis varchar(50);
    v_pct_disc numeric(5,2);
    v_fecha_venc date;
BEGIN
    IF NEW.id_tipo_solicitud IN (5, 6) 
       AND NEW.estado = 'SUMINISTRO_ACTIVO' 
       AND (OLD.estado IS NULL OR OLD.estado <> 'SUMINISTRO_ACTIVO')
    THEN
        IF NEW.acometida_id IS NULL THEN
            RAISE EXCEPTION 'La solicitud % no tiene asociada una acometida_id para aplicar el subsidio', NEW.numero_solicitud;
        END IF;

        -- Identificar documento de soporte principal cargado por el cliente
        SELECT rs.documento_id INTO v_documento_id
        FROM documents.relacion_solicitud rs
        JOIN documents.documento d ON d.documento_id = rs.documento_id
        WHERE rs.solicitud_id = NEW.id_solicitud
        ORDER BY CASE 
            WHEN d.tipo_documento_id = 18 THEN 1        -- CARNET_DISCAPACIDAD
            WHEN d.tipo_documento_id IN (26, 27) THEN 2 -- FORMULARIO_BENEFICIO_*
            WHEN d.tipo_documento_id = 1 THEN 3         -- CEDULA
            ELSE 4 
        END
        LIMIT 1;

        -- Parámetros según tipo de beneficio
        IF NEW.id_tipo_solicitud = 5 THEN
            v_tipo_beneficio := 'TERCERA_EDAD';
            v_carnet_conadis := NULL;
            v_pct_disc := NULL;
            v_fecha_venc := NULL;
        ELSE
            v_tipo_beneficio := 'DISCAPACIDAD';
            v_carnet_conadis := NEW.datos_adicionales->>'carnet_conadis';
            BEGIN
                v_pct_disc := NULLIF(NEW.datos_adicionales->>'porcentaje_discapacidad', '')::numeric;
            EXCEPTION WHEN OTHERS THEN
                v_pct_disc := NULL;
            END;
            BEGIN
                v_fecha_venc := NULLIF(NEW.datos_adicionales->>'fecha_vencimiento', '')::date;
            EXCEPTION WHEN OTHERS THEN
                v_fecha_venc := NULL;
            END;
        END IF;

        PERFORM public.fn_aplicar_beneficio_acometida(
            p_acometida_id := NEW.acometida_id,
            p_cliente_id := NEW.id_cliente,
            p_tipo_beneficio_codigo := v_tipo_beneficio,
            p_usuario_id := NEW.id_analista,
            p_numero_resolucion := NEW.numero_solicitud,
            p_carnet_conadis := v_carnet_conadis,
            p_porcentaje_discapacidad := v_pct_disc,
            p_fecha_inicio := CURRENT_DATE,
            p_fecha_vencimiento := v_fecha_venc,
            p_id_solicitud := NEW.id_solicitud,
            p_documento_id := v_documento_id
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tramite_beneficio_completado ON tramites.solicitud;
CREATE TRIGGER trg_tramite_beneficio_completado
AFTER UPDATE OF estado ON tramites.solicitud
FOR EACH ROW
EXECUTE FUNCTION tramites.fn_trg_aplicar_beneficio_social();


-- -----------------------------------------------------------------------------
-- 8. MIGRACIÓN IDEMPOTENTE DE DATOS PREVIOS (acometidas.* -> tramites.*)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'acometidas' AND table_name = 'solicitud' AND table_type = 'BASE TABLE'
    ) THEN
        -- 1. Migrar solicitudes principales
        INSERT INTO tramites.solicitud (
            id_solicitud, numero_solicitud, id_tipo_solicitud, id_cliente,
            tipo_persona, tipo_acometida, uso_predio, direccion,
            clave_catastral, geom, estado, datos_adicionales, id_analista,
            is_deleted, deleted_at, created_at, updated_at
        )
        SELECT 
            s.id_solicitud,
            s.numero_solicitud,
            COALESCE(s.id_tipo_solicitud, 1) AS id_tipo_solicitud,
            s.id_cliente,
            s.tipo_persona,
            s.tipo_acometida,
            s.uso_predio,
            s.direccion,
            s.clave_catastral,
            s.geom,
            s.estado,
            s.datos_adicionales,
            s.id_analista,
            s.is_deleted,
            s.deleted_at,
            s.created_at,
            s.updated_at
        FROM acometidas.solicitud s
        ON CONFLICT (id_solicitud) DO NOTHING;

        -- 2. Migrar historial de estados previo
        IF EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'acometidas' AND table_name = 'historial_estado' AND table_type = 'BASE TABLE'
        ) THEN
            INSERT INTO tramites.solicitud_historial (
                id_historial, id_solicitud, estado_anterior, estado_nuevo, id_usuario_accion, comentario, datos_extra, fecha_cambio, created_at
            )
            SELECT 
                h.id_historial, h.id_solicitud, h.estado_anterior, h.estado_nuevo, h.id_usuario_accion, h.comentario, h.datos_extra, h.fecha_cambio, h.fecha_cambio
            FROM acometidas.historial_estado h
            ON CONFLICT (id_historial) DO NOTHING;
        END IF;

        -- 3. Migrar vínculos con órdenes de trabajo
        IF EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'acometidas' AND table_name = 'solicitud_orden_trabajo' AND table_type = 'BASE TABLE'
        ) THEN
            INSERT INTO tramites.solicitud_orden_trabajo (
                id_solicitud, id_orden_trabajo, tipo_orden, numero_orden, created_at
            )
            SELECT 
                sot.id_solicitud, sot.id_orden_trabajo, sot.tipo_orden, sot.numero_orden, sot.created_at
            FROM acometidas.solicitud_orden_trabajo sot
            ON CONFLICT (id_solicitud, id_orden_trabajo) DO NOTHING;
        END IF;

        RAISE NOTICE 'Migración de registros desde acometidas.* hacia tramites.* completada con éxito.';
    END IF;
END $$;

-- 8.1 Activar trigger de validación de usuario en historial y auditoría tras migrar datos históricos
DROP TRIGGER IF EXISTS trg_validar_usuario_accion ON tramites.solicitud_historial;
CREATE TRIGGER trg_validar_usuario_accion
BEFORE INSERT OR UPDATE ON tramites.solicitud_historial
FOR EACH ROW
EXECUTE FUNCTION tramites.fn_validar_usuario_accion();

DO $$
DECLARE
    v_tabla TEXT;
BEGIN
    -- Limpiar configuración de auditoría de tablas migradas en acometidas y registrar tramites.*
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'audit' AND table_name = 'tabla_config' AND table_type = 'BASE TABLE'
    ) THEN
        DELETE FROM audit.tabla_config
        WHERE schema_nombre = 'acometidas'
          AND tabla_nombre IN (
              'solicitud',
              'solicitud_orden_trabajo',
              'historial_estado',
              'tipo_solicitud',
              'cat_estado_solicitud',
              'cat_tipo_persona'
          );

        FOREACH v_tabla IN ARRAY ARRAY[
            'solicitud',
            'solicitud_historial',
            'solicitud_orden_trabajo',
            'solicitud_observacion',
            'tipo_solicitud',
            'cat_estado_solicitud',
            'cat_tipo_persona'
        ] LOOP
            INSERT INTO audit.tabla_config (schema_nombre, tabla_nombre, activo, descripcion)
            VALUES ('tramites', v_tabla, TRUE, 'Migrado desde acometidas hacia tramites')
            ON CONFLICT (schema_nombre, tabla_nombre) DO UPDATE
            SET activo = TRUE, updated_at = NOW();
        END LOOP;
    END IF;

    -- Crear triggers de auditoría en las tablas principales de tramites
    IF EXISTS (
        SELECT 1
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'audit' AND p.proname = 'fn_registrar'
    ) THEN
        FOREACH v_tabla IN ARRAY ARRAY[
            'solicitud',
            'solicitud_historial',
            'solicitud_orden_trabajo',
            'solicitud_observacion',
            'tipo_solicitud',
            'cat_estado_solicitud',
            'cat_tipo_persona'
        ] LOOP
            EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%I ON tramites.%I', v_tabla, v_tabla);
            EXECUTE format(
                'CREATE TRIGGER trg_audit_%I AFTER INSERT OR DELETE OR UPDATE ON tramites.%I FOR EACH ROW EXECUTE FUNCTION audit.fn_registrar()',
                v_tabla, v_tabla
            );
        END LOOP;
    END IF;
END $$;


-- -----------------------------------------------------------------------------
-- 9. RE-APUNTADO DE LAS 7 FOREIGN KEYS HACIA tramites.solicitud
-- -----------------------------------------------------------------------------
DO $$
BEGIN
    -- 1. Contrato de Servicio
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'contrato_servicio') THEN
        ALTER TABLE acometidas.contrato_servicio 
            DROP CONSTRAINT IF EXISTS contrato_servicio_id_solicitud_fkey,
            ADD CONSTRAINT contrato_servicio_id_solicitud_fkey 
            FOREIGN KEY (id_solicitud) REFERENCES tramites.solicitud(id_solicitud) ON DELETE RESTRICT;
    END IF;

    -- 2. Factura de Inspección
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'factura_inspeccion') THEN
        ALTER TABLE acometidas.factura_inspeccion 
            DROP CONSTRAINT IF EXISTS factura_inspeccion_id_solicitud_fkey,
            ADD CONSTRAINT factura_inspeccion_id_solicitud_fkey 
            FOREIGN KEY (id_solicitud) REFERENCES tramites.solicitud(id_solicitud) ON DELETE RESTRICT;
    END IF;

    -- 3. Informe de Inspección
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'informe_inspeccion') THEN
        ALTER TABLE acometidas.informe_inspeccion 
            DROP CONSTRAINT IF EXISTS informe_inspeccion_id_solicitud_fkey,
            ADD CONSTRAINT informe_inspeccion_id_solicitud_fkey 
            FOREIGN KEY (id_solicitud) REFERENCES tramites.solicitud(id_solicitud) ON DELETE RESTRICT;
    END IF;

    -- 4. Informe de Instalación
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'informe_instalacion') THEN
        ALTER TABLE acometidas.informe_instalacion 
            DROP CONSTRAINT IF EXISTS informe_instalacion_solicitud_fkey,
            ADD CONSTRAINT informe_instalacion_solicitud_fkey 
            FOREIGN KEY (id_solicitud) REFERENCES tramites.solicitud(id_solicitud) ON DELETE RESTRICT;
    END IF;

    -- 5. Registro Catastral
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'registro_catastral') THEN
        ALTER TABLE acometidas.registro_catastral 
            DROP CONSTRAINT IF EXISTS registro_catastral_id_solicitud_fkey,
            ADD CONSTRAINT registro_catastral_id_solicitud_fkey 
            FOREIGN KEY (id_solicitud) REFERENCES tramites.solicitud(id_solicitud) ON DELETE RESTRICT;
    END IF;

    -- 6. Documento Adjunto (acometidas)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'documento_adjunto') THEN
        ALTER TABLE acometidas.documento_adjunto 
            DROP CONSTRAINT IF EXISTS documento_adjunto_id_solicitud_fkey,
            ADD CONSTRAINT documento_adjunto_id_solicitud_fkey 
            FOREIGN KEY (id_solicitud) REFERENCES tramites.solicitud(id_solicitud) ON DELETE CASCADE;
    END IF;

    -- 7. Relación Solicitud (documents)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'documents' AND table_name = 'relacion_solicitud') THEN
        ALTER TABLE documents.relacion_solicitud 
            DROP CONSTRAINT IF EXISTS relacion_solicitud_solicitud_id_fkey,
            ADD CONSTRAINT relacion_solicitud_solicitud_id_fkey 
            FOREIGN KEY (solicitud_id) REFERENCES tramites.solicitud(id_solicitud) ON DELETE CASCADE;
    END IF;
END $$;


-- -----------------------------------------------------------------------------
-- 10. RE-APUNTADO Y ACTUALIZACIÓN DE LAS 5 FUNCIONES/TRIGGERS EN acometidas.*
-- -----------------------------------------------------------------------------
-- Estas 5 funciones permanecen en acometidas.* porque sus tablas dueñas
-- (registro_catastral, documento_adjunto, factura_inspeccion) siguen en acometidas.
-- Todas consultan tramites.solicitud y llaman a tramites.fn_cambiar_estado_solicitud.
-- -----------------------------------------------------------------------------

-- 10.1 Sincronización de clave catastral
CREATE OR REPLACE FUNCTION acometidas.fn_sync_clave_catastral_definitiva() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    UPDATE work_orders.orden_trabajo
    SET clave_catastral = NEW.clave_catastral, updated_at = NOW()
    WHERE id_orden_trabajo IN (
        SELECT id_orden_trabajo
        FROM tramites.solicitud_orden_trabajo
        WHERE id_solicitud = NEW.id_solicitud
    );

    UPDATE tramites.solicitud
    SET clave_catastral = NEW.clave_catastral, updated_at = NOW()
    WHERE id_solicitud = NEW.id_solicitud;

    RETURN NEW;
END;
$$;

-- 10.2 Resubida de documentos corregidos
CREATE OR REPLACE FUNCTION acometidas.fn_trg_documento_resubmitted() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_estado_solicitud VARCHAR(50);
    v_cliente_usuario_id UUID;
    v_id_cliente VARCHAR(13);
BEGIN
    SELECT estado, id_cliente INTO v_estado_solicitud, v_id_cliente
    FROM tramites.solicitud
    WHERE id_solicitud = NEW.id_solicitud;

    IF v_estado_solicitud = 'DOCS_REJECTED' THEN
        IF (TG_OP = 'INSERT') OR
           (TG_OP = 'UPDATE' AND (OLD.url_archivo IS DISTINCT FROM NEW.url_archivo OR OLD.hash_sha256 IS DISTINCT FROM NEW.hash_sha256)) THEN

            NEW.estado_validacion := 'CORREGIDO';
            NEW.observacion := NULL;
            NEW.id_validador := NULL;
            NEW.fecha_validacion := NULL;

            SELECT cliente_usuario_id INTO v_cliente_usuario_id
            FROM public.cliente_usuario
            WHERE cliente_id = v_id_cliente
            LIMIT 1;

            IF v_cliente_usuario_id IS NOT NULL THEN
                PERFORM tramites.fn_cambiar_estado_solicitud(
                    NEW.id_solicitud,
                    'DOCS_SUBMITTED',
                    v_cliente_usuario_id,
                    'Documento corregido y resubido por el cliente (Trigger automático BD)'
                );
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

-- 10.3 Creación de factura de inspección
CREATE OR REPLACE FUNCTION acometidas.fn_trg_factura_inspeccion_created() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_estado_solicitud VARCHAR(50);
    v_id_analista UUID;
    v_id_usuario_accion UUID;
BEGIN
    SELECT estado, id_analista INTO v_estado_solicitud, v_id_analista
    FROM tramites.solicitud
    WHERE id_solicitud = NEW.id_solicitud;

    IF v_estado_solicitud = 'DOCS_APPROVED' THEN
        v_id_usuario_accion := COALESCE(NEW.id_cajero, v_id_analista);

        -- 1. Si no hay cajero ni analista, buscar quién aprobó los documentos en el historial
        IF v_id_usuario_accion IS NULL THEN
            SELECT id_usuario_accion INTO v_id_usuario_accion
            FROM tramites.solicitud_historial
            WHERE id_solicitud = NEW.id_solicitud
              AND estado_nuevo = 'DOCS_APPROVED'
            ORDER BY fecha_cambio DESC
            LIMIT 1;
        END IF;

        -- 2. Si no, buscar el último usuario responsable en el historial
        IF v_id_usuario_accion IS NULL THEN
            SELECT id_usuario_accion INTO v_id_usuario_accion
            FROM tramites.solicitud_historial
            WHERE id_solicitud = NEW.id_solicitud
              AND id_usuario_accion IS NOT NULL
            ORDER BY fecha_cambio DESC
            LIMIT 1;
        END IF;

        -- 3. Si no, buscar el id_usuario creador en la solicitud
        IF v_id_usuario_accion IS NULL THEN
            SELECT id_usuario INTO v_id_usuario_accion
            FROM tramites.solicitud
            WHERE id_solicitud = NEW.id_solicitud;
        END IF;

        -- 4. Fallback a cualquier usuario activo del sistema
        IF v_id_usuario_accion IS NULL THEN
            SELECT usuario_id INTO v_id_usuario_accion
            FROM public.usuarios
            WHERE activo = TRUE
            ORDER BY created_at ASC
            LIMIT 1;
        END IF;

        IF v_id_usuario_accion IS NULL THEN
            RAISE EXCEPTION 'No se pudo determinar el usuario responsable para la solicitud %', NEW.id_solicitud;
        END IF;

        -- Si la solicitud no tenía analista asignado, vincular al usuario de la acción como analista
        IF v_id_analista IS NULL AND v_id_usuario_accion IS NOT NULL THEN
            UPDATE tramites.solicitud
            SET id_analista = v_id_usuario_accion
            WHERE id_solicitud = NEW.id_solicitud;
        END IF;

        PERFORM tramites.fn_cambiar_estado_solicitud(
            NEW.id_solicitud,
            'FACTURA_INSPECCION_EMITIDA',
            v_id_usuario_accion,
            'Factura de inspección generada (Trigger automático BD)'
        );
    END IF;
    RETURN NEW;
END;
$$;

-- 10.4 Actualización de factura de inspección (comprobante de pago subido)
CREATE OR REPLACE FUNCTION acometidas.fn_trg_factura_inspeccion_updated() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_estado_solicitud VARCHAR(50);
    v_cliente_usuario_id UUID;
    v_id_cliente VARCHAR(13);
    v_id_analista UUID;
    v_id_usuario_solicitud UUID;
    v_id_usuario_accion UUID;
BEGIN
    SELECT estado, id_cliente, id_analista, id_usuario
    INTO v_estado_solicitud, v_id_cliente, v_id_analista, v_id_usuario_solicitud
    FROM tramites.solicitud
    WHERE id_solicitud = NEW.id_solicitud;

    IF v_estado_solicitud = 'FACTURA_INSPECCION_EMITIDA' AND OLD.url_comprobante IS NULL AND NEW.url_comprobante IS NOT NULL THEN
        SELECT cliente_usuario_id INTO v_cliente_usuario_id
        FROM public.cliente_usuario
        WHERE cliente_id = v_id_cliente
        LIMIT 1;

        v_id_usuario_accion := COALESCE(v_cliente_usuario_id, NEW.id_cajero, v_id_usuario_solicitud, v_id_analista);

        -- Fallback al último usuario registrado en historial
        IF v_id_usuario_accion IS NULL THEN
            SELECT id_usuario_accion INTO v_id_usuario_accion
            FROM tramites.solicitud_historial
            WHERE id_solicitud = NEW.id_solicitud
              AND id_usuario_accion IS NOT NULL
            ORDER BY fecha_cambio DESC
            LIMIT 1;
        END IF;

        -- Fallback final a usuario activo del sistema
        IF v_id_usuario_accion IS NULL THEN
            SELECT usuario_id INTO v_id_usuario_accion
            FROM public.usuarios
            WHERE activo = TRUE
            ORDER BY created_at ASC
            LIMIT 1;
        END IF;

        IF v_id_usuario_accion IS NULL THEN
            RAISE EXCEPTION 'No se pudo determinar el usuario responsable para el pago de la solicitud %', NEW.id_solicitud;
        END IF;

        PERFORM tramites.fn_cambiar_estado_solicitud(
            NEW.id_solicitud,
            'PAGO_PENDIENTE',
            v_id_usuario_accion,
            'Comprobante de pago subido (Trigger automático BD)'
        );
    END IF;
    RETURN NEW;
END;
$$;

-- 10.5 Sincronización completa con public.acometida (lógica original preservada)
CREATE OR REPLACE FUNCTION acometidas.fn_trg_sincronizar_acometida_legacy() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    v_cliente_id VARCHAR(13);
    v_direccion VARCHAR(500);
    v_uso_predio VARCHAR(100);
    v_tipo_acometida VARCHAR(50);
    v_informe_geom public.geometry;
    v_informe_fecha TIMESTAMP;
    v_informe_medidor VARCHAR(50);
    v_final_medidor VARCHAR(20);
    v_final_geom public.geometry;
    v_final_fecha TIMESTAMP;
    v_sector INTEGER;
    v_cuenta INTEGER;
    v_alcantarillado BOOLEAN;
    v_numero_contrato VARCHAR(50);
    v_tarifa_id INTEGER;
    v_observaciones TEXT;
BEGIN
    SELECT id_cliente, direccion, uso_predio, tipo_acometida 
    INTO v_cliente_id, v_direccion, v_uso_predio, v_tipo_acometida
    FROM tramites.solicitud
    WHERE id_solicitud = NEW.id_solicitud;

    IF v_cliente_id IS NULL THEN
        RAISE EXCEPTION 'No se pudo determinar el cliente de la solicitud %', NEW.id_solicitud;
    END IF;

    SELECT numero_contrato, id_tarifa INTO v_numero_contrato, v_tarifa_id
    FROM acometidas.contrato_servicio
    WHERE id_solicitud = NEW.id_solicitud
    ORDER BY created_at DESC LIMIT 1;

    v_numero_contrato := COALESCE(v_numero_contrato, '0');

    IF v_tarifa_id IS NULL AND v_uso_predio IS NOT NULL THEN
        SELECT a.tarifa_id INTO v_tarifa_id
        FROM public.tarifa a
        INNER JOIN public.categoria b ON a.categoria_id = b.categoria_id
        WHERE b.nombre = v_uso_predio
        LIMIT 1;
    END IF;

    v_tarifa_id := COALESCE(v_tarifa_id, 0);

    SELECT observaciones, geom_medidor, fecha_instalacion, numero_medidor
    INTO v_observaciones, v_informe_geom, v_informe_fecha, v_informe_medidor
    FROM acometidas.informe_instalacion
    WHERE id_solicitud = NEW.id_solicitud
    ORDER BY created_at DESC LIMIT 1;

    v_final_medidor := SUBSTRING(COALESCE(NEW.numero_medidor, v_informe_medidor), 1, 20);
    v_final_geom := COALESCE(NEW.geom, v_informe_geom);
    v_final_fecha := COALESCE(NEW.fecha_instalacion::timestamp, v_informe_fecha);

    BEGIN
        v_sector := split_part(NEW.clave_catastral, '-', 1)::INTEGER;
        v_cuenta := split_part(NEW.clave_catastral, '-', 2)::INTEGER;
    EXCEPTION WHEN OTHERS THEN
        v_sector := 0;
        v_cuenta := 0;
    END;

    IF NEW.tipo_servicio IN ('ALCANTARILLADO', 'MIXTO') THEN
        v_alcantarillado := TRUE;
    ELSE
        v_alcantarillado := FALSE;
    END IF;

    IF EXISTS (
        SELECT 1 FROM public.acometida
        WHERE acometida_id = SUBSTRING(NEW.clave_catastral, 1, 10)
           OR clave_catastral = SUBSTRING(NEW.clave_catastral, 1, 10)
    ) THEN
        UPDATE public.acometida
        SET numero_medidor = v_final_medidor,
            cliente_id = v_cliente_id,
            tarifa_id = v_tarifa_id,
            alcantarillado = v_alcantarillado,
            updated_at = NOW()
        WHERE acometida_id = SUBSTRING(NEW.clave_catastral, 1, 10)
           OR clave_catastral = SUBSTRING(NEW.clave_catastral, 1, 10);
    ELSE
        IF v_final_medidor IS NOT NULL AND EXISTS (
            SELECT 1 FROM public.acometida WHERE numero_medidor = v_final_medidor
        ) THEN
            RAISE EXCEPTION 'El medidor % ya se encuentra asignado a otra acometida. Operación cancelada.', v_final_medidor;
        END IF;

        INSERT INTO public.acometida (
            acometida_id, cliente_id, tarifa_id, numero_medidor, sector, cuenta,
            clave_catastral, numero_contrato, alcantarillado, estado, observaciones,
            direccion, fecha_instalacion, numero_personas, zona, coordenadas,
            referencia, metadata, altitud, "precision", fecha_geolocalizacion,
            fecha_inicio_lecturas, zona_id, created_at, updated_at, estado_id, tipo_acometida
        ) VALUES (
            SUBSTRING(NEW.clave_catastral, 1, 10),
            v_cliente_id,
            v_tarifa_id,
            v_final_medidor,
            v_sector,
            v_cuenta,
            SUBSTRING(NEW.clave_catastral, 1, 10),
            SUBSTRING(v_numero_contrato, 1, 20),
            v_alcantarillado,
            TRUE,
            v_observaciones,
            COALESCE(NEW.direccion_exacta, v_direccion),
            v_final_fecha,
            NULL,
            NULL,
            v_final_geom,
            NULL,
            '{"source": "registro_catastral"}'::jsonb,
            NULL,
            NULL,
            NOW(),
            CURRENT_DATE,
            NULL,
            NOW(),
            NOW(),
            1,
            v_tipo_acometida
        );
    END IF;

    RETURN NEW;
END;
$$;

-- 10.6 Garantizar que los 5 triggers estén activos y enlazados en las tablas de acometidas.*
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'registro_catastral' AND table_type = 'BASE TABLE') THEN
        DROP TRIGGER IF EXISTS trg_sync_catastro_definitivo ON acometidas.registro_catastral;
        CREATE TRIGGER trg_sync_catastro_definitivo
            AFTER INSERT OR UPDATE OF clave_catastral ON acometidas.registro_catastral
            FOR EACH ROW EXECUTE FUNCTION acometidas.fn_sync_clave_catastral_definitiva();

        DROP TRIGGER IF EXISTS trg_sincronizar_acometida_legacy ON acometidas.registro_catastral;
        CREATE TRIGGER trg_sincronizar_acometida_legacy
            AFTER INSERT ON acometidas.registro_catastral
            FOR EACH ROW EXECUTE FUNCTION acometidas.fn_trg_sincronizar_acometida_legacy();
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'documento_adjunto' AND table_type = 'BASE TABLE') THEN
        DROP TRIGGER IF EXISTS trg_documento_resubmitted ON acometidas.documento_adjunto;
        CREATE TRIGGER trg_documento_resubmitted
            BEFORE INSERT OR UPDATE ON acometidas.documento_adjunto
            FOR EACH ROW EXECUTE FUNCTION acometidas.fn_trg_documento_resubmitted();
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'acometidas' AND table_name = 'factura_inspeccion' AND table_type = 'BASE TABLE') THEN
        DROP TRIGGER IF EXISTS trg_factura_inspeccion_created ON acometidas.factura_inspeccion;
        CREATE TRIGGER trg_factura_inspeccion_created
            AFTER INSERT ON acometidas.factura_inspeccion
            FOR EACH ROW EXECUTE FUNCTION acometidas.fn_trg_factura_inspeccion_created();

        DROP TRIGGER IF EXISTS trg_factura_inspeccion_updated ON acometidas.factura_inspeccion;
        CREATE TRIGGER trg_factura_inspeccion_updated
            BEFORE UPDATE ON acometidas.factura_inspeccion
            FOR EACH ROW EXECUTE FUNCTION acometidas.fn_trg_factura_inspeccion_updated();
    END IF;
END $$;


-- -----------------------------------------------------------------------------
-- 11. RE-APUNTADO DE LAS 4 VISTAS DEL SISTEMA HACIA tramites.solicitud
-- -----------------------------------------------------------------------------
-- Actualizamos las vistas ANTES de borrar las tablas obsoletas, evitando que
-- un DROP TABLE CASCADE elimine vistas de otros schemas.
-- -----------------------------------------------------------------------------

-- 11.1 Panel de Solicitudes (migrado a tramites.v_panel_solicitudes)
CREATE OR REPLACE VIEW tramites.v_panel_solicitudes AS
SELECT 
    s.id_solicitud,
    s.estado,
    s.tipo_acometida,
    s.uso_predio,
    s.direccion,
    s.clave_catastral,
    s.created_at AS fecha_solicitud,
    s.id_cliente AS identificacion_cliente,
    a.username AS nombre_analista,
    f.numero_factura,
    f.estado AS estado_pago,
    c.numero_contrato,
    c.estado_firma,
    c.valor_total,
    r.numero_cuenta,
    r.activo AS servicio_activo,
    (EXTRACT(day FROM (now() - s.created_at)))::integer AS dias_en_proceso
FROM tramites.solicitud s
LEFT JOIN public.usuarios a ON a.usuario_id = s.id_analista
LEFT JOIN acometidas.factura_inspeccion f ON f.id_solicitud = s.id_solicitud
LEFT JOIN acometidas.contrato_servicio c ON c.id_solicitud = s.id_solicitud
LEFT JOIN acometidas.registro_catastral r ON r.id_solicitud = s.id_solicitud
WHERE s.is_deleted = false;

-- 11.2 Dashboard Clientes (public.view_dashboard_clientes)
CREATE OR REPLACE VIEW public.view_dashboard_clientes AS
SELECT 
    cd.cliente_id AS client_id,
    cd.identificacion AS identification,
    cd.nombre_cliente AS client_name,
    cd.tipo_cliente AS client_type,
    COALESCE(a.total_acometidas, (0)::bigint) AS total_connections,
    COALESCE(a.acometidas_activas, (0)::bigint) AS active_connections,
    COALESCE(a.total_medidores_instalados, (0)::bigint) AS installed_meters,
    COALESCE(a.acometidas_con_alcantarillado, (0)::bigint) AS with_sewer_service,
    COALESCE(cs.total_lecturas_registradas, (0)::bigint) AS reading_history_count,
    COALESCE(cs.consumo_promedio_total_m3, 0.00) AS average_consumption_m3,
    to_char(cs.ultima_fecha_lectura, 'YYYY-MM-DD'::text) AS last_reading_date,
    COALESCE(s.total_solicitudes, (0)::bigint) AS total_requests,
    COALESCE(s.solicitudes_pendientes, (0)::bigint) AS pending_requests,
    COALESCE(o.total_ordenes_trabajo, (0)::bigint) AS total_work_orders,
    COALESCE(o.ordenes_en_proceso, (0)::bigint) AS active_work_orders,
    COALESCE(i.total_incidentes, (0)::bigint) AS total_incidents,
    COALESCE(i.incidentes_pendientes, (0)::bigint) AS pending_incidents,
    COALESCE(f.total_facturas, (0)::bigint) AS invoice_count,
    COALESCE(f.total_facturado, 0.00) AS total_invoiced_amount,
    COALESCE(f.total_deuda, 0.00) AS current_debt_amount,
    CASE
        WHEN (COALESCE(f.total_deuda, (0)::numeric) > (0)::numeric) THEN '🔴 IN_ARREARS'::text
        WHEN (COALESCE(a.total_acometidas, (0)::bigint) = 0) THEN '⚪ PROSPECT'::text
        ELSE '🟢 UP_TO_DATE'::text
    END AS financial_health_status,
    CASE
        WHEN (COALESCE(cs.consumo_promedio_total_m3, (0)::numeric) > (50)::numeric) THEN '🟠 HIGH_CONSUMPTION'::text
        WHEN (COALESCE(cs.consumo_promedio_total_m3, (0)::numeric) > (0)::numeric) THEN '🔵 NORMAL_CONSUMPTION'::text
        ELSE '⚪ NO_CONSUMPTION'::text
    END AS consumption_profile,
    to_char(cd.fecha_registro, 'YYYY-MM-DD'::text) AS client_since_date
FROM (
    SELECT 
        c.cliente_id,
        c.tipo_identificacion_id,
        c.cliente_id_valido AS identificacion,
        COALESCE(e.razon_social, e.nombre_comercial, (concat(ci.nombres, ' ', ci.apellidos))::character varying, 'SIN NOMBRE REGISTRADO'::character varying) AS nombre_cliente,
        CASE WHEN (e.empresa_id IS NOT NULL) THEN 'EMPRESA'::text ELSE 'PERSONA NATURAL'::text END AS tipo_cliente,
        COALESCE(e.direccion, ci.direccion) AS direccion_principal,
        c.fecha_registro
    FROM public.cliente c
    LEFT JOIN public.empresa e ON e.cliente_id = c.cliente_id
    LEFT JOIN public.ciudadano ci ON ci.ciudadano_id = c.cliente_id
) cd
LEFT JOIN LATERAL (
    SELECT count(acometida.acometida_id) AS total_acometidas,
        sum(CASE WHEN (acometida.estado = true) THEN 1 ELSE 0 END) AS acometidas_activas,
        sum(CASE WHEN (acometida.estado = false) THEN 1 ELSE 0 END) AS acometidas_inactivas,
        sum(CASE WHEN (acometida.numero_medidor IS NOT NULL) THEN 1 ELSE 0 END) AS total_medidores_instalados,
        sum(CASE WHEN (acometida.alcantarillado = true) THEN 1 ELSE 0 END) AS acometidas_con_alcantarillado
    FROM public.acometida
    WHERE acometida.cliente_id = cd.cliente_id
) a ON true
LEFT JOIN LATERAL (
    SELECT count(l.lectura_id) AS total_lecturas_registradas,
        sum(cp.average_consumption) AS consumo_promedio_total_m3,
        max(l.fecha_lectura) AS ultima_fecha_lectura,
        sum(l.valor_lectura) AS total_volumen_leido
    FROM public.acometida aco
    LEFT JOIN public.lectura l ON l.acometida_id = aco.acometida_id
    LEFT JOIN public.consumo_promedio cp ON cp.acometida_id = aco.acometida_id
    WHERE aco.cliente_id = cd.cliente_id
) cs ON true
LEFT JOIN LATERAL (
    SELECT count(solicitud.id_solicitud) AS total_solicitudes,
        sum(CASE WHEN (solicitud.estado = 'SUMINISTRO_ACTIVO' OR solicitud.estado = 'DOCS_APPROVED') THEN 1 ELSE 0 END) AS solicitudes_aprobadas,
        sum(CASE WHEN (solicitud.estado IN ('DRAFT', 'DOCS_SUBMITTED', 'INSPECCION_EN_PROCESO', 'INFORME_EN_REVISION')) THEN 1 ELSE 0 END) AS solicitudes_pendientes
    FROM tramites.solicitud
    WHERE solicitud.id_cliente = cd.cliente_id
) s ON true
LEFT JOIN LATERAL (
    SELECT count(orden_trabajo.id_orden_trabajo) AS total_ordenes_trabajo,
        sum(CASE WHEN (orden_trabajo.estado = 'COMPLETADA') THEN 1 ELSE 0 END) AS ordenes_completadas,
        sum(CASE WHEN (orden_trabajo.estado NOT IN ('COMPLETADA', 'CANCELADA', 'RECHAZADA')) THEN 1 ELSE 0 END) AS ordenes_en_proceso
    FROM work_orders.orden_trabajo
    WHERE orden_trabajo.id_cliente = cd.cliente_id
) o ON true
LEFT JOIN LATERAL (
    SELECT count(im.acometida_id) AS total_incidentes,
        sum(CASE WHEN (im.estado = 'REPORTADO') THEN 1 ELSE 0 END) AS incidentes_pendientes
    FROM public.incidente_medidor im
    JOIN public.acometida aco ON aco.acometida_id = im.acometida_id
    WHERE aco.cliente_id = cd.cliente_id
) i ON true
LEFT JOIN LATERAL (
    SELECT count(factura.factura_id) AS total_facturas,
        sum(factura.valor_factura) AS total_facturado,
        sum(CASE WHEN (factura.estado_pago_id = 1) THEN factura.valor_factura ELSE 0 END) AS total_pagado,
        sum(CASE WHEN (factura.estado_pago_id <> 1) THEN factura.valor_factura ELSE 0 END) AS total_deuda
    FROM public.factura
    WHERE factura.cliente_id = cd.cliente_id
) f ON true;

-- 11.3 Informe de Inspección (work_orders.view_informe_inspeccion)
CREATE OR REPLACE VIEW work_orders.view_informe_inspeccion AS
WITH trabajadores_ot AS (
    SELECT ato.id_orden_trabajo,
        json_agg(json_build_object('assignment_id', ato.id_asignacion, 'worker_id', ato.id_trabajador, 'is_responsible', ato.es_responsable, 'assignment_date', ato.fecha_asignacion, 'first_name', emp.nombres, 'last_name', emp.apellidos, 'email', COALESCE(emp.email_interno, u.email), 'phone', emp.telefono_interno, 'role_id', emp.cargo_id)) AS trabajadores
    FROM work_orders.asignacion_trabajador_orden ato
    LEFT JOIN public.usuarios u ON u.usuario_id = ato.id_trabajador
    LEFT JOIN public.empleados emp ON emp.usuario_id = u.usuario_id
    WHERE ato.is_deleted = false
    GROUP BY ato.id_orden_trabajo
), materiales_ot AS (
    SELECT m_1.id_orden_trabajo,
        json_agg(json_build_object('material_id', m_1.material_id, 'code', m_1.code, 'name', m_1.name, 'quantity', m_1.quantity, 'unit_cost', m_1.unit_cost, 'subtotal', m_1.subtotal, 'type', m_1.tipo)) AS materiales
    FROM (
        SELECT detalle_orden_trabajo_material.id_orden_trabajo,
            (detalle_orden_trabajo_material.id_material)::text AS material_id,
            detalle_orden_trabajo_material.codigo AS code,
            detalle_orden_trabajo_material.nombre AS name,
            detalle_orden_trabajo_material.cantidad AS quantity,
            detalle_orden_trabajo_material.costo_unitario AS unit_cost,
            detalle_orden_trabajo_material.subtotal,
            'MATERIAL'::text AS tipo
        FROM work_orders.detalle_orden_trabajo_material
        WHERE detalle_orden_trabajo_material.is_deleted = false
        UNION ALL
        SELECT costo_adicional_orden.id_orden_trabajo,
            (costo_adicional_orden.id_costo_adicional)::text AS material_id,
            'COSTO_ADICIONAL'::character varying AS code,
            costo_adicional_orden.concepto AS name,
            costo_adicional_orden.cantidad AS quantity,
            costo_adicional_orden.costo_unitario AS unit_cost,
            costo_adicional_orden.total AS subtotal,
            'COSTO_ADICIONAL'::text AS tipo
        FROM work_orders.costo_adicional_orden
        WHERE costo_adicional_orden.is_deleted = false
    ) m_1
    GROUP BY m_1.id_orden_trabajo
), documentos_sol AS (
    SELECT documento_adjunto.id_solicitud,
        json_agg(json_build_object('document_id', documento_adjunto.id_documento, 'file_url', documento_adjunto.url_archivo, 'original_name', documento_adjunto.nombre_original, 'validation_status', documento_adjunto.estado_validacion)) AS documentos
    FROM acometidas.documento_adjunto
    GROUP BY documento_adjunto.id_solicitud
), adjuntos_ot AS (
    SELECT adjuntos_orden_trabajo.id_orden_trabajo,
        json_agg(json_build_object('attachment_id', adjuntos_orden_trabajo.id_adjunto, 'type', adjuntos_orden_trabajo.tipo_adjunto, 'file_url', adjuntos_orden_trabajo.url_archivo, 'created_at', adjuntos_orden_trabajo.created_at)) AS adjuntos
    FROM work_orders.adjuntos_orden_trabajo
    WHERE adjuntos_orden_trabajo.is_deleted = false
    GROUP BY adjuntos_orden_trabajo.id_orden_trabajo
), observaciones_ot AS (
    SELECT observaciones_orden_trabajo.id_orden_trabajo,
        json_agg(json_build_object('observation_id', observaciones_orden_trabajo.id_observacion, 'text', observaciones_orden_trabajo.texto, 'created_at', observaciones_orden_trabajo.created_at)) AS observaciones
    FROM work_orders.observaciones_orden_trabajo
    WHERE observaciones_orden_trabajo.is_deleted = false
    GROUP BY observaciones_orden_trabajo.id_orden_trabajo
)
SELECT 
    insp.id_informe AS report_id,
    sol.numero_solicitud AS request_number,
    ot.codigo_orden AS order_code,
    insp.resultado AS result,
    insp.distancia_red_m AS network_distance_meters,
    insp.diametro_conexion AS connection_diameter,
    insp.condiciones_terreno AS terrain_conditions,
    insp.observaciones AS observations,
    (public.st_asgeojson(insp.geom_acometida))::jsonb AS location,
    insp.costo_materiales AS materials_cost,
    insp.costo_mano_obra AS labor_cost,
    insp.costo_total AS total_cost,
    insp.aprobado AS is_approved,
    insp.motivo_rechazo AS rejection_reason,
    insp.fecha_aprobacion AS approval_date,
    insp.created_at,
    CASE
        WHEN (insp.id_aprobador IS NOT NULL) THEN jsonb_build_object('approver_id', insp.id_aprobador, 'first_name', emp_apr.nombres, 'last_name', emp_apr.apellidos, 'email', COALESCE(emp_apr.email_interno, u_apr.email), 'role_id', emp_apr.cargo_id)
        ELSE NULL::jsonb
    END AS approver_detail,
    jsonb_build_object('request_id', sol.id_solicitud, 'request_number', sol.numero_solicitud, 'connection_type', sol.tipo_acometida, 'property_use', sol.uso_predio, 'address', sol.direccion, 'status', sol.estado, 'cadastral_code', sol.clave_catastral, 'client',
        CASE
            WHEN (ci.ciudadano_id IS NOT NULL) THEN jsonb_build_object('type', 'NATURAL', 'identification', ci.ciudadano_id, 'full_name', concat(ci.nombres, ' ', ci.apellidos))
            WHEN (em.empresa_id IS NOT NULL) THEN jsonb_build_object('type', 'EMPRESA', 'identification', em.ruc, 'full_name', COALESCE(em.razon_social, em.nombre_comercial))
            ELSE NULL::jsonb
        END, 'analyst',
        CASE
            WHEN (sol.id_analista IS NOT NULL) THEN jsonb_build_object('analyst_id', sol.id_analista, 'first_name', emp_analista.nombres, 'last_name', emp_analista.apellidos)
            ELSE NULL::jsonb
        END, 'documents', COALESCE(ds.documentos, '[]'::json)) AS request_detail,
    jsonb_build_object('work_order_id', ot.id_orden_trabajo, 'order_code', ot.codigo_orden, 'status', ot.estado, 'origin', ot.origen, 'priority_id', ot.id_prioridad, 'assignment_date', ot.fecha_asignacion, 'completed_date', ot.fecha_completada, 'workers', COALESCE(t.trabajadores, '[]'::json), 'materials', COALESCE(m.materiales, '[]'::json), 'attachments', COALESCE(ao.adjuntos, '[]'::json), 'observations', COALESCE(oo.observaciones, '[]'::json)) AS work_order_detail
FROM acometidas.informe_inspeccion insp
JOIN tramites.solicitud sol ON sol.id_solicitud = insp.id_solicitud
JOIN work_orders.orden_trabajo ot ON ot.id_orden_trabajo = insp.id_orden_trabajo
LEFT JOIN trabajadores_ot t ON t.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN materiales_ot m ON m.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN adjuntos_ot ao ON ao.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN observaciones_ot oo ON oo.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN documentos_sol ds ON ds.id_solicitud = sol.id_solicitud
LEFT JOIN public.usuarios u_apr ON u_apr.usuario_id = insp.id_aprobador
LEFT JOIN public.empleados emp_apr ON emp_apr.usuario_id = u_apr.usuario_id
LEFT JOIN public.usuarios u_analista ON u_analista.usuario_id = sol.id_analista
LEFT JOIN public.empleados emp_analista ON emp_analista.usuario_id = u_analista.usuario_id
LEFT JOIN public.cliente cl ON cl.cliente_id = sol.id_cliente
LEFT JOIN public.ciudadano ci ON ci.ciudadano_id = sol.id_cliente
LEFT JOIN public.empresa em ON em.cliente_id = sol.id_cliente
WHERE insp.is_deleted = false
ORDER BY insp.created_at DESC;

-- 11.4 Informe de Instalación (work_orders.view_informe_instalacion)
CREATE OR REPLACE VIEW work_orders.view_informe_instalacion AS
WITH trabajadores_ot AS (
    SELECT ato.id_orden_trabajo,
        json_agg(json_build_object('assignment_id', ato.id_asignacion, 'worker_id', ato.id_trabajador, 'is_responsible', ato.es_responsable, 'assignment_date', ato.fecha_asignacion, 'first_name', emp.nombres, 'last_name', emp.apellidos, 'email', COALESCE(emp.email_interno, u.email), 'phone', emp.telefono_interno, 'role_id', emp.cargo_id)) AS trabajadores
    FROM work_orders.asignacion_trabajador_orden ato
    LEFT JOIN public.usuarios u ON u.usuario_id = ato.id_trabajador
    LEFT JOIN public.empleados emp ON emp.usuario_id = u.usuario_id
    WHERE ato.is_deleted = false
    GROUP BY ato.id_orden_trabajo
), materiales_ot AS (
    SELECT m_1.id_orden_trabajo,
        json_agg(json_build_object('material_id', m_1.material_id, 'code', m_1.code, 'name', m_1.name, 'quantity', m_1.quantity, 'unit_cost', m_1.unit_cost, 'subtotal', m_1.subtotal, 'type', m_1.tipo)) AS materiales
    FROM (
        SELECT detalle_orden_trabajo_material.id_orden_trabajo,
            (detalle_orden_trabajo_material.id_material)::text AS material_id,
            detalle_orden_trabajo_material.codigo AS code,
            detalle_orden_trabajo_material.nombre AS name,
            detalle_orden_trabajo_material.cantidad AS quantity,
            detalle_orden_trabajo_material.costo_unitario AS unit_cost,
            detalle_orden_trabajo_material.subtotal,
            'MATERIAL'::text AS tipo
        FROM work_orders.detalle_orden_trabajo_material
        WHERE detalle_orden_trabajo_material.is_deleted = false
        UNION ALL
        SELECT costo_adicional_orden.id_orden_trabajo,
            (costo_adicional_orden.id_costo_adicional)::text AS material_id,
            'COSTO_ADICIONAL'::character varying AS code,
            costo_adicional_orden.concepto AS name,
            costo_adicional_orden.cantidad AS quantity,
            costo_adicional_orden.costo_unitario AS unit_cost,
            costo_adicional_orden.total AS subtotal,
            'COSTO_ADICIONAL'::text AS tipo
        FROM work_orders.costo_adicional_orden
        WHERE costo_adicional_orden.is_deleted = false
    ) m_1
    GROUP BY m_1.id_orden_trabajo
), documentos_sol AS (
    SELECT documento_adjunto.id_solicitud,
        json_agg(json_build_object('document_id', documento_adjunto.id_documento, 'file_url', documento_adjunto.url_archivo, 'original_name', documento_adjunto.nombre_original, 'validation_status', documento_adjunto.estado_validacion)) AS documentos
    FROM acometidas.documento_adjunto
    GROUP BY documento_adjunto.id_solicitud
), adjuntos_ot AS (
    SELECT adjuntos_orden_trabajo.id_orden_trabajo,
        json_agg(json_build_object('attachment_id', adjuntos_orden_trabajo.id_adjunto, 'type', adjuntos_orden_trabajo.tipo_adjunto, 'file_url', adjuntos_orden_trabajo.url_archivo, 'created_at', adjuntos_orden_trabajo.created_at)) AS adjuntos
    FROM work_orders.adjuntos_orden_trabajo
    WHERE adjuntos_orden_trabajo.is_deleted = false
    GROUP BY adjuntos_orden_trabajo.id_orden_trabajo
), observaciones_ot AS (
    SELECT observaciones_orden_trabajo.id_orden_trabajo,
        json_agg(json_build_object('observation_id', observaciones_orden_trabajo.id_observacion, 'text', observaciones_orden_trabajo.texto, 'created_at', observaciones_orden_trabajo.created_at)) AS observaciones
    FROM work_orders.observaciones_orden_trabajo
    WHERE observaciones_orden_trabajo.is_deleted = false
    GROUP BY observaciones_orden_trabajo.id_orden_trabajo
)
SELECT 
    inst.id_informe AS report_id,
    sol.numero_solicitud AS request_number,
    ot.codigo_orden AS order_code,
    inst.resultado AS result,
    inst.fecha_instalacion AS installation_date,
    inst.numero_medidor AS meter_number,
    inst.lectura_inicial AS initial_reading,
    inst.sello_seguridad AS security_seal,
    inst.diametro_conexion AS connection_diameter,
    (public.st_asgeojson(inst.geom_medidor))::jsonb AS location,
    inst.condiciones_finales AS final_conditions,
    inst.observaciones AS observations,
    inst.firma_cliente AS client_signature_url,
    inst.aprobado AS is_approved,
    inst.fecha_aprobacion AS approval_date,
    inst.created_at,
    CASE
        WHEN (inst.id_aprobador IS NOT NULL) THEN jsonb_build_object('approver_id', inst.id_aprobador, 'first_name', emp_apr.nombres, 'last_name', emp_apr.apellidos, 'email', COALESCE(emp_apr.email_interno, u_apr.email), 'role_id', emp_apr.cargo_id)
        ELSE NULL::jsonb
    END AS approver_detail,
    jsonb_build_object('request_id', sol.id_solicitud, 'request_number', sol.numero_solicitud, 'connection_type', sol.tipo_acometida, 'property_use', sol.uso_predio, 'address', sol.direccion, 'status', sol.estado, 'cadastral_code', sol.clave_catastral, 'client',
        CASE
            WHEN (ci.ciudadano_id IS NOT NULL) THEN jsonb_build_object('type', 'NATURAL', 'identification', ci.ciudadano_id, 'full_name', concat(ci.nombres, ' ', ci.apellidos))
            WHEN (em.empresa_id IS NOT NULL) THEN jsonb_build_object('type', 'EMPRESA', 'identification', em.ruc, 'full_name', COALESCE(em.razon_social, em.nombre_comercial))
            ELSE NULL::jsonb
        END, 'analyst',
        CASE
            WHEN (sol.id_analista IS NOT NULL) THEN jsonb_build_object('analyst_id', sol.id_analista, 'first_name', emp_analista.nombres, 'last_name', emp_analista.apellidos)
            ELSE NULL::jsonb
        END, 'documents', COALESCE(ds.documentos, '[]'::json)) AS request_detail,
    jsonb_build_object('work_order_id', ot.id_orden_trabajo, 'order_code', ot.codigo_orden, 'status', ot.estado, 'origin', ot.origen, 'priority_id', ot.id_prioridad, 'assignment_date', ot.fecha_asignacion, 'completed_date', ot.fecha_completada, 'workers', COALESCE(t.trabajadores, '[]'::json), 'materials', COALESCE(m.materiales, '[]'::json), 'attachments', COALESCE(ao.adjuntos, '[]'::json), 'observations', COALESCE(oo.observaciones, '[]'::json)) AS work_order_detail
FROM acometidas.informe_instalacion inst
JOIN tramites.solicitud sol ON sol.id_solicitud = inst.id_solicitud
JOIN work_orders.orden_trabajo ot ON ot.id_orden_trabajo = inst.id_orden_trabajo
LEFT JOIN trabajadores_ot t ON t.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN materiales_ot m ON m.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN adjuntos_ot ao ON ao.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN observaciones_ot oo ON oo.id_orden_trabajo = ot.id_orden_trabajo
LEFT JOIN documentos_sol ds ON ds.id_solicitud = sol.id_solicitud
LEFT JOIN public.usuarios u_apr ON u_apr.usuario_id = inst.id_aprobador
LEFT JOIN public.empleados emp_apr ON emp_apr.usuario_id = u_apr.usuario_id
LEFT JOIN public.usuarios u_analista ON u_analista.usuario_id = sol.id_analista
LEFT JOIN public.empleados emp_analista ON emp_analista.usuario_id = u_analista.usuario_id
LEFT JOIN public.cliente cl ON cl.cliente_id = sol.id_cliente
LEFT JOIN public.ciudadano ci ON ci.ciudadano_id = sol.id_cliente
LEFT JOIN public.empresa em ON em.cliente_id = sol.id_cliente
ORDER BY inst.created_at DESC;


-- -----------------------------------------------------------------------------
-- 12. SINCRONIZACIÓN DE SECUENCIAS ANTES DE LIMPIEZA DE acometidas.*
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    v_legacy_seq BIGINT := 0;
    v_current_seq BIGINT := 0;
    v_max_num BIGINT := 0;
    v_target_seq BIGINT := 1;
BEGIN
    -- 1. Sincronizar secuencia de tipo de solicitud
    PERFORM setval(
        'tramites.tipo_solicitud_id_tipo_solicitud_seq',
        GREATEST(COALESCE((SELECT MAX(id_tipo_solicitud) FROM tramites.tipo_solicitud), 1), 1)
    );

    -- 2. Leer secuencia legada acometidas.seq_solicitud dinámicamente (sin fallar si ya no existe)
    IF EXISTS (SELECT 1 FROM pg_sequences WHERE schemaname = 'acometidas' AND sequencename = 'seq_solicitud') THEN
        EXECUTE 'SELECT COALESCE(last_value, 0) FROM acometidas.seq_solicitud' INTO v_legacy_seq;
    END IF;

    -- 3. Leer valor actual de tramites.seq_solicitud y máximo correlativo existente en tramites.solicitud
    SELECT COALESCE(last_value, 0) INTO v_current_seq FROM tramites.seq_solicitud;

    SELECT COALESCE(
        MAX(NULLIF(regexp_replace(split_part(numero_solicitud, '-', 4), '[^0-9]', '', 'g'), '')::BIGINT),
        0
    ) INTO v_max_num
    FROM tramites.solicitud;

    v_target_seq := GREATEST(v_legacy_seq, v_current_seq, v_max_num, 1);
    PERFORM setval('tramites.seq_solicitud', v_target_seq, (v_legacy_seq > 0 OR v_max_num > 0));
END $$;


-- -----------------------------------------------------------------------------
-- 13. ELIMINACIÓN TOTAL Y LIMPIA DE RASTROS MIGRADOS EN acometidas.*
-- -----------------------------------------------------------------------------
-- Las 7 FKs, 5 Funciones/Triggers y 4 Vistas ya apuntan a tramites.*.
-- Elimina sin dejar rastro tablas/vistas de compatibilidad, secuencias y
-- funciones obsoletas que pertenecían a lo migrado hacia tramites.*.
-- Funciona de forma idempotente tanto si los objetos son BASE TABLE como VIEW.
-- -----------------------------------------------------------------------------
DO $$
DECLARE
    v_obj TEXT;
    v_relkind "char";
    v_fn RECORD;
BEGIN
    -- 13.1 Eliminar las 6 tablas o vistas de compatibilidad en acometidas.*
    FOREACH v_obj IN ARRAY ARRAY[
        'solicitud_orden_trabajo',
        'historial_estado',
        'solicitud',
        'tipo_solicitud',
        'cat_estado_solicitud',
        'cat_tipo_persona'
    ] LOOP
        v_relkind := NULL;
        SELECT c.relkind INTO v_relkind
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'acometidas'
          AND c.relname = v_obj;

        IF v_relkind IN ('r', 'p') THEN
            EXECUTE format('DROP TABLE acometidas.%I CASCADE', v_obj);
        ELSIF v_relkind = 'v' THEN
            EXECUTE format('DROP VIEW acometidas.%I CASCADE', v_obj);
        ELSIF v_relkind = 'm' THEN
            EXECUTE format('DROP MATERIALIZED VIEW acometidas.%I CASCADE', v_obj);
        END IF;
    END LOOP;

    -- 13.2 Eliminar vista v_panel_solicitudes del schema acometidas (ahora en tramites.v_panel_solicitudes)
    DROP VIEW IF EXISTS acometidas.v_panel_solicitudes CASCADE;

    -- 13.3 Eliminar secuencias huérfanas de lo migrado
    DROP SEQUENCE IF EXISTS acometidas.seq_solicitud CASCADE;
    DROP SEQUENCE IF EXISTS acometidas.tipo_solicitud_id_tipo_solicitud_seq CASCADE;

    -- 13.4 Eliminar todas las sobrecargas de las 5 funciones migradas a tramites.*
    FOR v_fn IN
        SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'acometidas'
          AND p.proname IN (
              'fn_cambiar_estado_solicitud',
              'fn_enforce_state_machine',
              'fn_validar_transicion',
              'fn_generar_numero_solicitud',
              'fn_validar_usuario_accion'
          )
    LOOP
        EXECUTE format('DROP FUNCTION IF EXISTS acometidas.%I(%s) CASCADE', v_fn.proname, v_fn.args);
    END LOOP;
END $$;


-- -----------------------------------------------------------------------------
-- 14. ÍNDICES DE RENDIMIENTO Y ESCALABILIDAD
-- -----------------------------------------------------------------------------
-- Corregir índice mal ubicado en versión previa (antes apuntaba a tramites.tipo_solicitud)
DROP INDEX IF EXISTS tramites.idx_tramites_solicitud_tipo;
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_tipo ON tramites.solicitud (id_tipo_solicitud);

CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_cliente ON tramites.solicitud (id_cliente);
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_estado ON tramites.solicitud (estado);
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_acometida ON tramites.solicitud (acometida_id) WHERE acometida_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_clave_catastral ON tramites.solicitud (clave_catastral) WHERE is_deleted = false;
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_created_at ON tramites.solicitud (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_geom ON tramites.solicitud USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_datos_jsonb ON tramites.solicitud USING GIN (datos_adicionales);

CREATE INDEX IF NOT EXISTS idx_tramites_historial_solicitud ON tramites.solicitud_historial (id_solicitud);
CREATE INDEX IF NOT EXISTS idx_tramites_historial_fecha ON tramites.solicitud_historial (fecha_cambio DESC);
CREATE INDEX IF NOT EXISTS idx_tramites_solicitud_ot_orden ON tramites.solicitud_orden_trabajo (id_orden_trabajo);
CREATE INDEX IF NOT EXISTS idx_tramites_requisito_tipo ON tramites.tramite_requisito (id_tipo_solicitud);

COMMIT;

