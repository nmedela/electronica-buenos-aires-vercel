export interface EquipmentOption {
  id: number;
  title: string;
}

export interface StatusOption {
  id: number;
  title: string;
  icon: string;
  color: string;
}

export const EQUIPMENTS: EquipmentOption[] = [
  { id: 0, title: 'TV' },
  { id: 1, title: 'Microondas' },
  { id: 2, title: 'Equipo de audio' },
  { id: 3, title: 'Hornito electrico' },
  { id: 4, title: 'Horno microondas' },
];

export const STATUSES: StatusOption[] = [
  { id: 0, title: 'Generado', icon: 'access_time', color: 'orange' },
  { id: 2, title: 'Devuelto', icon: 'close', color: 'red' },
  { id: 3, title: 'Entregado', icon: 'check', color: 'green' },
  { id: 4, title: 'Reclamo', icon: 'error_outline', color: 'orange' },
  { id: 5, title: 'Reclamo entregado', icon: 'done_outline', color: 'green' },
  { id: 6, title: 'Reclamo devuelto', icon: 'highlight_off', color: 'brown' },
];

export const STATUS_FILTER_OPTIONS = [{ id: -1, title: 'Todos' }, ...STATUSES];

export function findEquipmentTitle(id: number): string {
  return EQUIPMENTS.find((item) => item.id === id)?.title ?? 'Desconocido';
}

export function findStatusMeta(id: number): StatusOption {
  return (
    STATUSES.find((item) => item.id === id) ?? {
      id,
      title: 'Desconocido',
      icon: 'help_outline',
      color: 'gray',
    }
  );
}

export function todayInputDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function todayDDMMYYYY(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy}`;
}

export function viewDateToInputDate(viewDate: string | null | undefined): string {
  if (!viewDate) {
    return todayInputDate();
  }
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(viewDate.trim());
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(viewDate.trim());
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  return todayInputDate();
}

export function inputDateToViewDate(inputDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inputDate.trim());
  if (!match) {
    return inputDate;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatCurrencyAR(value: number | null | undefined): string {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return Intl.NumberFormat('es-AR').format(num);
}
