import { differenceInMonths } from 'date-fns';

/**
 * Calculate baby's age in months from date of birth.
 */
export function getAgeInMonths(dateOfBirth: string): number {
  return differenceInMonths(new Date(), new Date(dateOfBirth));
}

/**
 * Format baby's age as a human-readable string.
 * e.g., "3 months", "1 year 2 months", "2 years"
 */
export function formatAge(dateOfBirth: string): string {
  const months = getAgeInMonths(dateOfBirth);
  if (months < 12) {
    return `${months} month${months !== 1 ? 's' : ''}`;
  }
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  if (remainingMonths === 0) {
    return `${years} year${years !== 1 ? 's' : ''}`;
  }
  return `${years} year${years !== 1 ? 's' : ''} ${remainingMonths} month${remainingMonths !== 1 ? 's' : ''}`;
}

// ============================================================
// Unit conversion
// ============================================================

const LB_PER_KG = 2.20462;
const OZ_PER_KG = 35.274;
const IN_PER_CM = 0.393701;

export function kgToLb(kg: number): number {
  return Math.round(kg * LB_PER_KG * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / LB_PER_KG) * 1000) / 1000;
}

export function cmToIn(cm: number): number {
  return Math.round(cm * IN_PER_CM * 10) / 10;
}

export function inToCm(inches: number): number {
  return Math.round((inches / IN_PER_CM) * 10) / 10;
}

/**
 * Convert a weight value to the display unit.
 */
export function displayWeight(kg: number, units: 'imperial' | 'metric'): string {
  if (units === 'metric') return `${kg} kg`;
  return `${kgToLb(kg)} lb`;
}

/**
 * Convert a height value to the display unit.
 */
export function displayHeight(cm: number, units: 'imperial' | 'metric'): string {
  if (units === 'metric') return `${cm} cm`;
  return `${cmToIn(cm)} in`;
}
