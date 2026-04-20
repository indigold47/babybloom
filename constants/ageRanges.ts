export interface AgeBracket {
  id: string;
  label: string;
  min: number;
  max: number;
}

export const AGE_BRACKETS: AgeBracket[] = [
  { id: '0-3m',   label: '0–3 months',   min: 0,  max: 3  },
  { id: '3-6m',   label: '3–6 months',   min: 3,  max: 6  },
  { id: '6-9m',   label: '6–9 months',   min: 6,  max: 9  },
  { id: '9-12m',  label: '9–12 months',  min: 9,  max: 12 },
  { id: '12-18m', label: '12–18 months', min: 12, max: 18 },
  { id: '18-24m', label: '18–24 months', min: 18, max: 24 },
  { id: '2-3y',   label: '2–3 years',    min: 24, max: 36 },
];

export const OVERLAP_MONTHS = 1;

export function getEligibleBrackets(ageInMonths: number): AgeBracket[] {
  return AGE_BRACKETS.filter(
    (b) => ageInMonths >= b.min - OVERLAP_MONTHS && ageInMonths <= b.max
  );
}

export function isAgeEligible(
  ageInMonths: number,
  minMonths: number,
  maxMonths: number
): boolean {
  return ageInMonths >= minMonths - OVERLAP_MONTHS && ageInMonths <= maxMonths;
}
