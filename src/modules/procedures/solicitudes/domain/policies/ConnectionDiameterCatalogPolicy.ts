import type { SolicitudConnectionType } from '../dto/solicitud-request.dto';

export const DiametroAguaPotable = {
  MEDIA_PULGADA: '1/2"',
  TRES_CUARTOS: '3/4"',
  UNA_PULGADA: '1"',
  UNA_Y_MEDIA: '1 1/2"',
  DOS_PULGADAS: '2"'
} as const;

export type DiametroAguaPotable =
  (typeof DiametroAguaPotable)[keyof typeof DiametroAguaPotable];

export const DiametroAlcantarillado = {
  MM_110: '110 mm (4")',
  MM_160: '160 mm (6")',
  MM_200: '200 mm (8")',
  MM_250: '250 mm (10")',
  MM_315: '315 mm (12")'
} as const;

export type DiametroAlcantarillado =
  (typeof DiametroAlcantarillado)[keyof typeof DiametroAlcantarillado];

export type SolicitudConnectionDiameter =
  | DiametroAguaPotable
  | DiametroAlcantarillado;

export interface DiameterSelectOption {
  readonly value: SolicitudConnectionDiameter;
  readonly label: string;
}

const WATER_DIAMETER_OPTIONS: readonly DiameterSelectOption[] = Object.freeze([
  { value: DiametroAguaPotable.MEDIA_PULGADA, label: '1/2" (½ pulgada)' },
  { value: DiametroAguaPotable.TRES_CUARTOS, label: '3/4" (¾ pulgada)' },
  { value: DiametroAguaPotable.UNA_PULGADA, label: '1" (1 pulgada)' },
  { value: DiametroAguaPotable.UNA_Y_MEDIA, label: '1 1/2" (1½ pulgadas)' },
  { value: DiametroAguaPotable.DOS_PULGADAS, label: '2" (2 pulgadas)' }
]);

const SEWER_DIAMETER_OPTIONS: readonly DiameterSelectOption[] = Object.freeze([
  { value: DiametroAlcantarillado.MM_110, label: '110 mm (4")' },
  { value: DiametroAlcantarillado.MM_160, label: '160 mm (6")' },
  { value: DiametroAlcantarillado.MM_200, label: '200 mm (8")' },
  { value: DiametroAlcantarillado.MM_250, label: '250 mm (10")' },
  { value: DiametroAlcantarillado.MM_315, label: '315 mm (12")' }
]);

/**
 * Registry OCP: agrega un nuevo tipo de servicio registrando una nueva entrada
 * sin modificar el componente de formulario ni los casos de uso.
 */
const DIAMETER_CATALOG_BY_SERVICE: Readonly<
  Record<SolicitudConnectionType, readonly DiameterSelectOption[]>
> = Object.freeze({
  AGUA_POTABLE: WATER_DIAMETER_OPTIONS,
  ALCANTARILLADO: SEWER_DIAMETER_OPTIONS
});

const DIAMETER_PLACEHOLDER_BY_SERVICE: Readonly<
  Record<SolicitudConnectionType, string>
> = Object.freeze({
  AGUA_POTABLE: 'Seleccione el diámetro de agua potable...',
  ALCANTARILLADO: 'Seleccione el diámetro de alcantarillado...'
});

export const isSolicitudConnectionType = (
  value: string
): value is SolicitudConnectionType =>
  value === 'AGUA_POTABLE' || value === 'ALCANTARILLADO';

export const getDiameterOptionsByServiceType = (
  serviceType?: SolicitudConnectionType | '' | null
): readonly DiameterSelectOption[] => {
  if (!serviceType || !isSolicitudConnectionType(serviceType)) {
    return [];
  }
  return DIAMETER_CATALOG_BY_SERVICE[serviceType];
};

export const getDiameterPlaceholderByServiceType = (
  serviceType?: SolicitudConnectionType | '' | null
): string => {
  if (!serviceType || !isSolicitudConnectionType(serviceType)) {
    return 'Primero seleccione el tipo de acometida...';
  }
  return DIAMETER_PLACEHOLDER_BY_SERVICE[serviceType];
};

export const isValidDiameterForServiceType = (
  serviceType: SolicitudConnectionType | '' | null | undefined,
  diameter: string | null | undefined
): boolean => {
  const normalizedDiameter = diameter?.trim() ?? '';
  if (!normalizedDiameter) return false;
  const options = getDiameterOptionsByServiceType(serviceType);
  return options.some((opt) => opt.value === normalizedDiameter);
};

export const resolveDiameterOnServiceTypeChange = (
  nextServiceType: SolicitudConnectionType | '',
  currentDiameter: string
): string =>
  isValidDiameterForServiceType(nextServiceType, currentDiameter)
    ? currentDiameter
    : '';
