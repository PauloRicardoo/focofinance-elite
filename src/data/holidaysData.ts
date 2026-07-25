// FocoFinance - Holidays Data (offline embedded)
import holidaysJson from './holidays-2026.json';

export interface Holiday {
  date: string;
  name: string;
}

export const holidays: Holiday[] = holidaysJson;

// Check if a date is a holiday
export function isHoliday(dateStr: string): Holiday | undefined {
  return holidays.find(h => h.date === dateStr);
}

// Check if a date is a weekend (Saturday = 6, Sunday = 0)
export function isWeekend(dateStr: string): boolean {
  const date = new Date(dateStr + 'T12:00:00');
  const day = date.getDay();
  return day === 0 || day === 6;
}

// Get holiday or weekend warning for a date
export function getDateWarning(dateStr: string): string | null {
  const holiday = isHoliday(dateStr);
  if (holiday) {
    return `⚠️ ${holiday.name} - considere pagar antes ou depois`;
  }
  if (isWeekend(dateStr)) {
    const date = new Date(dateStr + 'T12:00:00');
    const dayName = date.getDay() === 0 ? 'Domingo' : 'Sábado';
    return `⚠️ ${dayName} - considere pagar antes ou depois`;
  }
  return null;
}
