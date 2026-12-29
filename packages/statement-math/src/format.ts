import { KOBO_PER_NAIRA, type Kobo } from './kobo';

/** Splits at the decimal point with integer maths only, e.g. 123456789 -> "1,234,567.89". */
export function formatKobo(amount: Kobo): string {
  const sign = amount < 0 ? '-' : '';
  const absolute = Math.abs(amount);
  const wholeNaira = Math.floor(absolute / KOBO_PER_NAIRA);
  const fraction = String(absolute % KOBO_PER_NAIRA).padStart(2, '0');
  const grouped = String(wholeNaira).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}${grouped}.${fraction}`;
}
