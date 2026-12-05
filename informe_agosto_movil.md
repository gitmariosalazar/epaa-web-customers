# Informe Técnico de Desarrollo e Implementación: Módulos Móviles de Catastro y Lecturas (Agosto)

## Introducción
Durante el mes de agosto, la aplicación móvil institucional fue sometida a una profunda refactorización técnica y de flujo de usuario (UX/UI). Este informe documenta el rediseño y la implementación de dos flujos de trabajo críticos desplegados en terreno: **El Reporte Georreferenciado de Estados de Acometida en Ruta** y **La Actualización Dinámica de Medidores en Campo**.

El objetivo primario de estas actualizaciones es mitigar la discrepancia de datos entre las cuadrillas de campo y la base de datos central, dotando a la aplicación (construida con Flutter y gestionada mediante el patrón BLoC) de capacidades transaccionales robustas, tolerancia a fallos y validación de Hardware (GPS/Cámara) estricta antes de cada transmisión.

---

## 1. Reportar Estado de Acometida en la lectura

Como parte integral de la **Aplicación móvil de lecturas**, se identificó la necesidad de reportar eventualidades, daños o "novedades de ruta" (ej. fugas evidentes, medidores inaccesibles) en el preciso instante en el que el operario registra una lectura de consumo mensual.

Para ello, se modificó el componente núcleo (`form_screen.dart`), integrando un motor de creación paralela de incidentes acoplado al formulario de toma de lectura.

### 1.1. Arquitectura de UI y Consumo de Categorías
Se implementó el componente de selección de "Incidentes / Novedades de Ruta", el cual consume el estado global (`IncidentCubit`) filtrando automáticamente la categoría específica `id == 8` (Novedades de Ruta). Esto asegura que el lecturista no pierda tiempo buscando entre decenas de incidentes no relacionados con su labor, agilizando el flujo en campo.

*   **Aplicación móvil de lecturas**

![alt text](image-8.png)

### 1.2. Intercepción y Validaciones Estrictas (GPS)
No es posible registrar un incidente de ruta sin certificar el posicionamiento. A nivel del formulario, se estableció una validación estricta (`_ensureGpsEnabledForSubmission()`) que intercepta el intento de envío si los servicios de localización están deshabilitados, exigiendo exactitud `LocationAccuracy.high`.

### 1.3. Fragmento de Implementación: Multi-Transaccionalidad
Cuando el operario guarda, el sistema empaqueta simultáneamente la lectura y el incidente en un único evento hacia el bloque de estado (`SaveCompleteFormEvent`), garantizando atomicidad lógica:

```dart
// features/form/presentation/pages/form_screen.dart
    if (_selectedRouteIncidentId != null) {
      incidentReq = CreateIncidentRequest(
        connectionId: _connectionIdController.text,
        incidentTypeId: _selectedRouteIncidentId!,
        reportDescription: _descriptionController.text.trim().isNotEmpty
            ? _descriptionController.text.trim()
            : 'Incidente reportado en ruta de lectura: Actualizacion del número de medidor...',
        referenceAddress: _addressConnectionController.text,
        reportOrigin: 'LECTURISTA',
        priority: 'MEDIA',
        latitude: capture.lat, // Coordenadas forzosas
        longitude: capture.lng,
        images: validImages, // Evidencia visual forzosa
        condicionMedidor: _condicionMedidor,
        estadoFisico: _estadoFisico,
      );
    }
    
    // ...
    // Atomicidad: Se envían ambos Request (Lectura y Novedad) en una sola llamada de Red.
    context.read<form_bloc.FormBloc>().add(
        form_bloc.SaveCompleteFormEvent(
          readingRequest: readingReq,
          changeMeterRequest: changeMeterReq,
          incidentRequest: incidentReq,
        ),
    );
```

---

## 2. Actualización de Medidor en Campo

Uno de los desafíos en el levantamiento catastral (Aplicación de Predios) era la actualización in-situ de los números de medidor físico, los cuales suelen diferir del registro oficial por cambios técnicos no notificados.
Para subsanarlo, se integró a la **Aplicación móvil de catastro** un módulo de actualización profunda y auditable, estructurado bajo los principios de *Clean Architecture*.

### 2.1. Inspección Visual y Lecturas de Transición
El sistema (`UpdateMeterNumberFormScreen`) exige al encuestador catastral ingresar obligatoriamente el nuevo número de medidor físico (con validaciones de no-duplicidad frente al anterior). Adicionalmente, habilita la digitación de las lecturas de transición para sincronizar los sistemas financieros:
*   Última Lectura del Medidor Anterior.
*   Lectura Inicial del Medidor Nuevo.
*   Lectura Actual del Medidor Nuevo.

*   **Aplicación móvil de catastro**

![alt text](image-9.png)

### 2.2. Empaquetado Automático del Histórico y Evidencias Visuales
El formulario permite levantar un registro fotográfico (hasta 3 imágenes, extraídas directamente de la cámara o galería mediante `image_picker`) para sustentar legalmente el cambio frente a fiscalización. A nivel de infraestructura, el Frontend levanta automáticamente el objeto `MeterChangeDetail`, el cual anida la data de transición de medidores y las evidencias en un DTO (Data Transfer Object) estructurado:

```dart
// DTO de Transición de Medidores (UpdateMeterNumberFormScreen.dart)
      final meterDetail = cmr.MeterChangeDetail(
        numeroMedidor: numeroMedidor.isNotEmpty ? numeroMedidor : null,
        claveCatastral: currentConn.connectionCadastralKey,
        observaciones: _descriptionController.text.trim().isNotEmpty
            ? _descriptionController.text.trim()
            : null,
        medidorAnterior: cmr.OldMeterData(
          numeroMedidor: currentConn.connectionMeterNumber, // Medidor Oficial en BD
          ultimaLectura: double.tryParse(_oldMeterReadingController.text.trim()),
          fechaUltimaLectura: DateTime.now().toIso8601String(),
        ),
        medidorNuevo: cmr.NewMeterData(
          numeroMedidor: numeroMedidor.isNotEmpty ? numeroMedidor : null, // Medidor Físico Encontrado
          lecturaAnterior: double.tryParse(_newMeterInitialReadingController.text.trim()),
          lecturaActual: double.tryParse(_newMeterCurrentReadingController.text.trim()),
          fechaUltimaLectura: DateTime.now().toIso8601String(),
        ),
      );

      final changeMeterReq = cmr.ChangeMeterRequest(
        connectionId: currentConn.connectionId,
        changeDetail: meterDetail,
        images: validImages, // Binarios de las evidencias fotográficas
        imageDescriptions: [],
      );
```

### 2.3. Ejecución por Casos de Uso (Clean Architecture)
A diferencia de acoplar la lógica de red a la vista, el envío se procesa mediante el patrón de Inyección de Dependencias, disparando el caso de uso `ChangeMeterUseCase`. Esto aísla la pantalla de interfaz gráfica de los detalles del protocolo HTTP y permite un manejo robusto de los estados de carga (`_isSubmitting`), retroalimentando al usuario mediante `SnackBars` asíncronos si el servidor reporta algún conflicto.

```dart
// Inyección de Dependencias y Ejecución Asíncrona (Clean Architecture)
      final useCase = di.sl<ChangeMeterUseCase>();
      await useCase.call(changeMeterReq);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Número de medidor actualizado exitosamente'),
            backgroundColor: Colors.green,
            behavior: SnackBarBehavior.floating,
          ),
        );
        context.pop(); // Retorno seguro al menú catastral
      }
```

---

## Conclusiones Técnicas y Operativas
La consolidación de estas lógicas en el Frontend Móvil (`Flutter`), diferenciadas para las áreas de *Catastro* y *Lecturas*, ha supuesto un avance monumental en la calidad de datos (Data Governance) de la institución:
*   **Auditoría Física en Catastro:** Al forzar la recolección de fotografías transaccionales en el reemplazo de medidores, el equipo técnico recibe paquetes de información irrefutables de cada predio encuestado.
*   **Desacoplamiento Tecnológico:** El uso de arquitecturas de vanguardia como *BLoC* (para el módulo de lecturas) y *Clean Architecture con Casos de Uso Inyectados* (para el módulo de catastro) garantiza bases de código móviles escalables, tolerantes a fallos y listas para integrar nuevas reglas de negocio sin requerir refactorizaciones estructurales masivas en el futuro.
