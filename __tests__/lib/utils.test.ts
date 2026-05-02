import {
  kgToLb,
  lbToKg,
  cmToIn,
  inToCm,
  displayWeight,
  displayHeight,
  getAgeInMonths,
  formatAge,
} from '@/lib/utils';

describe('unit conversion', () => {
  test('kg → lb rounds to one decimal', () => {
    expect(kgToLb(1)).toBeCloseTo(2.2, 1);
    expect(kgToLb(5)).toBeCloseTo(11.0, 1);
    expect(kgToLb(10)).toBeCloseTo(22.0, 1);
  });

  test('lb → kg rounds to three decimals', () => {
    expect(lbToKg(2.2)).toBeCloseTo(0.998, 2);
    expect(lbToKg(10)).toBeCloseTo(4.536, 2);
  });

  test('round-trip kg → lb → kg is close', () => {
    const original = 7.5;
    const roundTripped = lbToKg(kgToLb(original));
    expect(roundTripped).toBeCloseTo(original, 1);
  });

  test('cm → in rounds to one decimal', () => {
    expect(cmToIn(10)).toBeCloseTo(3.9, 1);
    expect(cmToIn(50)).toBeCloseTo(19.7, 1);
    expect(cmToIn(100)).toBeCloseTo(39.4, 1);
  });

  test('in → cm rounds to one decimal', () => {
    expect(inToCm(10)).toBeCloseTo(25.4, 1);
    expect(inToCm(24)).toBeCloseTo(61.0, 1);
  });
});

describe('display helpers', () => {
  test('displayWeight respects unit preference', () => {
    expect(displayWeight(5, 'metric')).toBe('5 kg');
    expect(displayWeight(5, 'imperial')).toBe('11 lb');
  });

  test('displayHeight respects unit preference', () => {
    expect(displayHeight(50, 'metric')).toBe('50 cm');
    expect(displayHeight(50, 'imperial')).toBe('19.7 in');
  });
});

describe('age calculation', () => {
  test('getAgeInMonths returns 0 for a newborn', () => {
    const today = new Date();
    const dob = today.toISOString().slice(0, 10);
    expect(getAgeInMonths(dob)).toBe(0);
  });

  test('getAgeInMonths returns 12 for a 1-year-old (approx)', () => {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const dob = oneYearAgo.toISOString().slice(0, 10);
    expect(getAgeInMonths(dob)).toBe(12);
  });

  test('formatAge handles months only', () => {
    const fourMonthsAgo = new Date();
    fourMonthsAgo.setMonth(fourMonthsAgo.getMonth() - 4);
    const dob = fourMonthsAgo.toISOString().slice(0, 10);
    expect(formatAge(dob)).toBe('4 months');
  });

  test('formatAge handles year without extra months', () => {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    const dob = oneYearAgo.toISOString().slice(0, 10);
    expect(formatAge(dob)).toBe('1 year');
  });

  test('formatAge handles years and months', () => {
    const mixedAge = new Date();
    mixedAge.setFullYear(mixedAge.getFullYear() - 2);
    mixedAge.setMonth(mixedAge.getMonth() - 3);
    const dob = mixedAge.toISOString().slice(0, 10);
    expect(formatAge(dob)).toBe('2 years 3 months');
  });
});
