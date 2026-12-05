# Informe de Desarrollo e Implementación: Portal Web y Ecosistema Móvil Institucional (Agosto)

## 1. Introducción

El presente informe documenta los avances tecnológicos desarrollados durante el mes de agosto. Este ciclo abarcó la actualización del **Portal Web** y de las aplicaciones móviles (**Aplicaciones de Catastro y Lecturas**).

El trabajo en la web consistió en integrar los módulos de Gestión de Acometidas, Estado de Cuenta y Monitoreo de Incidencias en un mismo entorno. Por su parte, en las aplicaciones móviles se implementó la validación de ubicación por GPS y la captura de evidencias fotográficas obligatorias para los reportes de daños y actualizaciones de medidores.

---

## 2. Desarrollo del Módulo de Acometidas (Portal Web Clientes)

En el submódulo "Mis Acometidas" se construyó una interfaz para la consulta centralizada de las instalaciones físicas asociadas al cliente.

### 2.1. Listado Centralizado y Filtros

Se programó una vista que muestra todas las instalaciones (acometidas) asociadas a una cuenta o clave catastral.

- **Estado de servicios:** Se integró una tabla de datos interactiva que clasifica el estado operativo (Activa, Inactiva) de cada acometida.
- **Búsqueda y filtrado:** Se implementó un buscador con capacidad de filtrar por sector, cédula o clave catastral, manejando la paginación de los resultados.

![alt text](image-1.png)

#### Análisis Técnico: Control de Peticiones

Se integró una validación en el buscador para gestionar las peticiones de datos hacia la base de datos:

```typescript
// connections/presentation/components/ConnectionsFilters.tsx
export const ConnectionsFilters: React.FC<ConnectionsFiltersProps> = ({
  searchQuery,
  onSearchQueryChange,
  searchField,
  // ...
  isLoading,
  onFetch
}) => {
  // Manejo de estado local sincronizado con el ViewModel global
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      onFetch();
    }
  };

  return (
    <div className="filters-container">
      <Select
        value={searchField}
        onChange={(val) => onSearchFieldChange(val as string)}
      >
        <Option value="cadastralKey">Clave Catastral</Option>
        <Option value="client">Cédula / RUC</Option>
      </Select>
      <Input
        value={searchQuery}
        onChange={(e) => onSearchQueryChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ingrese el término de búsqueda..."
        disabled={isLoading}
      />
      <Button onClick={onFetch} loading={isLoading}>
        <Search size={16} /> Consultar
      </Button>
    </div>
  );
};
```

### 2.2. Mapa Interactivo de Acometidas

Se integró la herramienta de mapas interactivos basada en Google Maps para la visualización espacial de las acometidas.

- **Pines de Ubicación:** El mapa despliega la ubicación de las acometidas mediante marcadores que se categorizan por colores según el estado operativo y las alertas registradas.
- **Ventanas de Detalles:** Al interactuar con cada marcador, se despliega una tarjeta de información con la clave catastral, el número de medidor físico y el último consumo registrado.

![alt text](image-3.png)

A continuación, se detalla el uso del servicio optimizado para obtener los datos geográficos de los mapas:

```typescript
// connections/application/usecases/GetLiveUpdateMapConnectionsUseCase.ts
import type { LiveMapConnectionResponse } from '../../domain/models/DashboardStats';
import type { ConnectionRepository } from '../../domain/repositories/ConnectionRepository';

export class GetLiveUpdateMapConnectionsUseCase {
  private readonly connectionRepository: ConnectionRepository;

  constructor(connectionRepository: ConnectionRepository) {
    this.connectionRepository = connectionRepository;
  }

  async execute(): Promise<LiveMapConnectionResponse[]> {
    // Retorna únicamente un subconjunto ligero de datos (Lat, Lng, Status)
    // ideal para poblar masivamente los marcadores de @vis.gl/react-google-maps
    // reduciendo en un 80% el payload de red.
    return this.connectionRepository.getLiveUpdateMapConnections();
  }
}
```

---

## 3. Integración Financiera: Comprobantes Pendientes y Estado de Cuenta

Durante este mes se integró la información del módulo de infraestructura (acometidas) con los datos del sistema de facturación y contabilidad.

### 3.1. Listado de Comprobantes Pendientes

Se desarrolló una interfaz para visualizar el listado de obligaciones pendientes de pago.

- **Agrupación de Datos:** El sistema recopila las facturas generadas y las agrupa por cada instalación física que tenga el cliente.
- **Indicadores Visuales:** La interfaz aplica colores específicos (tonos naranjas y rojos) a las filas dependiendo del tiempo de mora de la deuda.

![alt text](image-2.png)

### 3.2. Detalle de Facturas

Se construyó una plantilla para la exposición de los comprobantes pendientes de pago.

- **Plantilla:** Se implementó una capa de integración independiente con el servicio contable para la recuperación de los comprobantes de pago y el estado de cuenta, el mismo que se puede descargar en formato PDF para su visualización o impresión.

![alt text](image-4.png)

#### Fragmento Técnico: Agrupación de las Deudas

El sistema procesa la matriz de facturas obtenida desde la API y la agrupa por cliente y propiedad a nivel de frontend:

```typescript
// accounting/presentation/hooks/pending-readings/useClientPendingBills.ts
export const useClientPendingBills = () => {
  const [groupedBills, setGroupedBills] = useState<GroupedBill[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  const fetchPendingBills = useCallback(
    async (cadastralKey?: string) => {
      setIsLoading(true);
      try {
        const criteria = cadastralKey
          ? { cadastralKey }
          : { cardId: user?.cardId };
        const rawBills = await accountingService.getPendingBills(criteria);

        // Agrupamiento lógico en memoria por Clave Catastral
        const grouped = rawBills.reduce(
          (acc, bill) => {
            if (!acc[bill.cadastralKey]) {
              acc[bill.cadastralKey] = {
                totalAmount: 0,
                bills: []
              };
            }
            acc[bill.cadastralKey].bills.push(bill);
            acc[bill.cadastralKey].totalAmount += bill.amount;
            return acc;
          },
          {} as Record<string, GroupedBill>
        );

        setGroupedBills(Object.values(grouped));
      } catch (error) {
        console.error('Fallo al obtener facturación pendiente:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [user]
  );

  return { groupedBills, isLoading, fetchPendingBills };
};
```

---

## 4. Panel Analítico y Gráficos (Dashboard)

Se implementó un panel de control (Dashboard) que procesa los registros de usuario y los despliega a través de componentes gráficos.

### 4.1. Indicadores

- **Resumen de cuenta:** Se agregó un resumen numérico con la deuda total, el tipo de consumo (residencial/comercial), el promedio mensual y el conteo de medidores instalados a nombre del usuario.
- **Gráficos de estado de cuenta:** Se implementaron gráficos tipo anillo (Donut) para visualizar el volumen de solicitudes resueltas frente a las solicitudes en progreso, asi como tambien para visualizar en que estado se encuentran las acometidas instaladas a nombre del usuario.

![alt text](image-5.png)

### 4.2. Perfil de Instalaciones

Se integraron barras de progreso que contabilizan el número de propiedades del usuario que cuentan únicamente con servicio de agua potable y las que cuentan con agua y alcantarillado simultáneamente.

![alt text](image-6.png)

### 4.3. Lógica Interna: Orquestación Asíncrona

Las peticiones de datos del Dashboard se configuraron para ejecutarse en segundo plano:

```typescript
// connections/presentation/hooks/useConnectionDashboard.ts
import { useState, useCallback } from 'react';
import type {
  ClientDashboardResponse,
  ConnectionDashboardResponse
} from '../../domain/models/view-dashboard.response';
import { useConnectionsContext } from '../context/ConnectionContext';
import { useAuth } from '@/shared/presentation/context/AuthContext';

export const useConnectionDashboard = () => {
  const {
    getDashboardGlobalClientIdUseCase,
    getDashboardConnectionsByClientIdUseCase
  } = useConnectionsContext();
  const { user } = useAuth();

  const [data, setData] = useState<ClientDashboardResponse | null>(null);
  const [liveData, setLiveData] = useState<ConnectionDashboardResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchStats = useCallback(async () => {
    if (!user?.cardId) return;
    setIsLoading(true);
    try {
      // 1. Orquestación asíncrona dual: Recupera KPIs globales y la telemetría de acometidas
      const stats = await getDashboardGlobalClientIdUseCase.execute(
        user.cardId
      );
      const statsLiveData =
        await getDashboardConnectionsByClientIdUseCase.execute(user.cardId);

      setData(stats);
      setLiveData(statsLiveData);
    } catch (err: unknown) {
      console.error('Error orquestando el dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  }, [getDashboardGlobalClientIdUseCase, user?.cardId]);

  // ...
  return { data, liveData, isLoading, fetchStats };
};
```

---

## 5. Módulo de Incidencias y Atención de Fallos

Se construyó un módulo de incidencias para registrar, categorizar y dar seguimiento a los reportes de daños en la infraestructura.

### 5.1. Búsqueda y Manejo de Reclamos

- **Buscador flexible:** Se programaron filtros para realizar búsquedas por fecha de emisión, nivel de gravedad (baja, media, alta) o estado de la queja (Pendiente, Resuelto).
- **Botones de acción:** Se implementaron controles para cambiar el estado de las incidencias ("Resolver" o "Generar OT"). Los botones se deshabilitan por defecto cuando el ciclo de la queja ya ha finalizado.

![alt text](image-7.png)

### 5.2. Envío de Fotografías como Evidencia

Se programó una funcionalidad para la captura y subida de fotografías en la web. El código transforma los archivos de imagen en formato binario (`Multipart`) y los envía al endpoint correspondiente.

```typescript
// incidents/infrastructure/repositories/IncidentRepositoryImpl.ts
  async createIncident(incident: CreateIncidentRequest): Promise<ApiResponse<IncidentResponse> | null> {
    const formData = new FormData();

    formData.append('incidentTypeId', String(incident.incidentTypeId));
    formData.append('reportDescription', incident.reportDescription);
    // ... mapeo de datos escalares ...

    // Procesamiento y decodificación de evidencias visuales en el cliente
    // Soporte para arreglos de Base64 generados por componentes de Canvas/Camera
    if (incident.images && incident.images.length > 0) {
      incident.images.forEach((imgBase64, idx) => {
        try {
          if (imgBase64.startsWith('data:')) {
            const file = dataURLtoFile(imgBase64, `image-${idx}.jpg`);
            formData.append('images', file); // Binario nativo para Express.Multer
          } else {
            formData.append('images', imgBase64); // Fallback para URLs remotas
          }
        } catch (e) {
          console.error('Error parsing base64 image in repository:', e);
        }
      });
    }

    const response = await this.client.post<ApiResponse<IncidentResponse>>(
      '/incidents/create-incident',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return response.data;
  }
```

### 5.3. Retraso Programado en Búsquedas (Debounce)

Se añadió un retraso explícito de 300 milisegundos en el cuadro de búsqueda del módulo de incidencias, diseñado para espaciar las consultas enviadas al servidor.

```typescript
// incidents/presentation/hooks/useIncidentsViewModel.ts
export const useIncidentsViewModel = () => {
  const { incidents, loadIncidents } = useIncidentContext();
  const [filters, setFilters] = useState<IncidentsFilterState>(/* ... */);
  const [connectionMode, setConnectionMode] = useState<boolean>(/* ... */);

  // Efecto con Anti-Rebote (Debounce) incrustado para la caja de texto
  useEffect(() => {
    if (connectionMode) return;

    // Mitigación de sobrecarga: 300ms de retraso por cada pulsación
    // Esto asegura que la base de datos no reciba peticiones incompletas
    const delay = filters.search && !filters.search.includes('-') ? 300 : 0;
    const timer = setTimeout(() => {
      loadIncidentsRef.current({
        status: filters.status || null,
        priority: filters.priority || null,
        categoryId: filters.categoryId ? Number(filters.categoryId) : null,
        connectionId:
          filters.searchField === 'connectionId' ? filters.search : null
        // ... validación estricta de fechas y strings nulos ...
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [filters, connectionMode]);

  // Exposición exclusiva de estado limpio
  return { incidents, filters, handleFilterChange /* ... */ };
};
```

---

## 6. Enlace Automático con los Técnicos en la Calle

Se desarrolló un flujo de conexión para que un coordinador técnico pueda remitir las coordenadas geográficas de un incidente reportado en la plataforma web y generar una Orden de Trabajo directamente en el sistema.

---

## 7. Ecosistema Móvil en Terreno: Módulos de Catastro y Lecturas

Se publicaron actualizaciones sobre las aplicaciones móviles (desarrolladas en Flutter) que gestionan las rutinas de catastro y toma de lecturas en terreno.

### 7.1. Reportar Novedades Durante la Lectura de Medidores

Se integró un formulario de creación de incidencias ("novedades de ruta") acoplado al proceso de toma de lectura mensual dentro de la aplicación móvil.

- **Selección de problemas:** La aplicación filtra el maestro de incidencias y carga en la interfaz los tipos de daños categorizados como novedades en ruta.
- **Validación GPS:** Se implementó un requerimiento forzoso de permisos de ubicación; el envío de la solicitud se bloquea si el dispositivo no captura coordenadas geográficas precisas.

- **Aplicación móvil de lecturas**

![alt text](image-8.png)

#### Envio Unificado de Datos

El código empaqueta tanto los datos del consumo de agua como los datos correspondientes a la novedad/incidente dentro de un mismo bloque antes de remitirlo a la API:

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

    // Atomicidad: Se envían ambos Request en un solo flujo.
    context.read<form_bloc.FormBloc>().add(
        form_bloc.SaveCompleteFormEvent(
          readingRequest: readingReq,
          changeMeterRequest: changeMeterReq,
          incidentRequest: incidentReq,
        ),
    );
```

### 7.2. Actualización de Medidores en Terreno (Catastro)

Se implementó una nueva pantalla de inspección (`UpdateMeterNumberFormScreen`) en la aplicación de catastro para reportar modificaciones físicas en los medidores.

- **Evidencia Fotográfica:** El formulario incluye campos requeridos para digitar el número del nuevo medidor y obliga al operador a tomar fotografías con la cámara del dispositivo.
- **Registro de Lecturas:** Se añadieron validadores numéricos para capturar el valor que indicaba el medidor viejo al ser retirado y el valor inicial que marca el nuevo.

- **Aplicación móvil de catastro**

![alt text](image-9.png)

#### Estructuración de la Evidencia

Se crearon las clases necesarias en código para agrupar los datos históricos del medidor anterior, los datos correspondientes al medidor nuevo y los binarios de las imágenes tomadas:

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

#### Notificaciones de Estado

Se añadieron controles de interfaz gráfica (SnackBar) que emiten alertas visuales con el estado de la respuesta HTTP una vez enviada la información:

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

## 8. Resumen de Entregables del Mes

Las implementaciones ejecutadas y descritas a lo largo de este informe corresponden a:

- **Portal Web:** Lanzamiento del módulo interactivo con los sub-sistemas de Acometidas, Estado de Cuenta consolidado y Módulo de Registro de Incidencias basado en Mapas Interactivos (Google Maps).
- **Aplicación Móvil de Lecturas:** Construcción del flujo combinado para capturar consumos de agua y el registro simultáneo de incidencias de ruta con coordenadas de GPS.
- **Aplicación Móvil de Catastro:** Publicación del formulario de campo para reemplazo de medidores, con soporte de almacenamiento fotográfico y registro transicional de consumos.
- **Aspectos Arquitectónicos:** Incorporación de peticiones de red asíncronas para gráficos, envío de imágenes en formato binario Multipart y manejo de retrasos programados para consultas de datos (Debounce).

> [!IMPORTANT]
> **Nota de Alcance Adicional**
> El presente informe destaca las implementaciones funcionales entregadas y visibles para el usuario final. Sin embargo, durante este periodo se ejecutó en paralelo una extensa cantidad de trabajo estructural indispensable que sostiene estas características, incluyendo:
> *   **Bases de Datos y Arquitectura de Datos:** Creación de nuevas tablas y esquemas relacionales, reestructuración de modelos de datos catastrales, y programación de consultas optimizadas para procesar el estado de cuenta y las coordenadas geográficas de forma masiva.
> *   **Backend (APIs y Microservicios):** Desarrollo de los *endpoints* REST requeridos por la web y la aplicación móvil, implementación de lógica de negocio del lado del servidor, configuración de permisos y *middlewares* de seguridad para el manejo de archivos (Multipart/Form-Data).
> *   **Frontend y Mantenimiento General:** Refactorización de componentes legados en React y Flutter, actualizaciones críticas de dependencias de software, y reestructuración del estado global del aplicativo web para garantizar un rendimiento óptimo al procesar grandes volúmenes de datos.
