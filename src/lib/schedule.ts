export type DayType = 'push' | 'pull' | 'legs' | 'rest';
export type GymId = 'revo' | 'anytime';

export const GYMS: { id: GymId; name: string }[] = [
  { id: 'revo', name: 'Revo' },
  { id: 'anytime', name: 'Anytime' },
];

/** Index 0 = Sunday (matches Date.getDay()). Editable in Settings later. */
export const DEFAULT_SCHEDULE: DayType[] = ['rest', 'push', 'pull', 'legs', 'push', 'pull', 'legs'];

export const DAY_LABEL: Record<DayType, string> = {
  push: 'Push',
  pull: 'Pull',
  legs: 'Legs',
  rest: 'Rest day',
};

export function dayTypeFor(date: Date, schedule: DayType[] = DEFAULT_SCHEDULE): DayType {
  return schedule[date.getDay()];
}
