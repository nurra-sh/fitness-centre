import { ClassType, GroupClass } from '../types/schedule.types';

export const CLASS_TYPES: { value: ClassType; label: string }[] = [
  { value: 'yoga', label: 'Йога' },
  { value: 'functional', label: 'Функциональный тренинг' },
  { value: 'pilates', label: 'Пилатес' },
  { value: 'stretching', label: 'Стретчинг' },
  { value: 'zumba', label: 'Зумба' },
];

export function classTypeLabel(type: ClassType): string {
  return CLASS_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function freePlaces(groupClass: GroupClass): number {
  return Math.max(groupClass.capacity - groupClass.booked, 0);
}

/** Сдвиг даты YYYY-MM-DD на нужное число дней (считаем в UTC, чтобы не мешал часовой пояс браузера) */
export function addDays(iso: string, days: number): string {
  const date = new Date(iso + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function format(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('ru-RU', { ...options, timeZone: 'UTC' });
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

/** 7 дней недели, начиная с понедельника: { date: '2026-11-23', name: 'Пн', label: '23 нояб.' } */
export function weekDays(weekStart: string) {
  return WEEKDAYS.map((name, index) => {
    const date = addDays(weekStart, index);
    return { date, name, label: format(date, { day: 'numeric', month: 'short' }) };
  });
}

/** «23 ноября – 29 ноября 2026 г.» */
export function formatWeekRange(weekStart: string): string {
  const end = addDays(weekStart, 6);
  return `${format(weekStart, { day: 'numeric', month: 'long' })} – ${format(end, { day: 'numeric', month: 'long', year: 'numeric' })}`;
}

/** «среда, 2 декабря» — для окна занятия */
export function formatLongDate(iso: string): string {
  return format(iso, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Дата из календаря PrimeNG (объект Date) → YYYY-MM-DD без сдвига часового пояса */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}