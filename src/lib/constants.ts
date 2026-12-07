export type SegmentKey = 'infantil' | 'fund1' | 'fund2_medio';

export interface SegmentConfig {
  key: SegmentKey;
  label: string;
  shortLabel: string;
  capacityPerSlot: number;
  grades: string[];
}

export const SEGMENTS: Record<SegmentKey, SegmentConfig> = {
  infantil: {
    key: 'infantil',
    label: 'Educação Infantil',
    shortLabel: 'Ed. Infantil',
    capacityPerSlot: 3,
    grades: ['Infantil 1', 'Infantil 2', 'Infantil 3', 'Infantil 4', 'Infantil 5'],
  },
  fund1: {
    key: 'fund1',
    label: 'Ensino Fundamental I',
    shortLabel: 'Fundamental I',
    capacityPerSlot: 2,
    grades: ['1º Ano', '2º Ano', '3º Ano', '4º Ano', '5º Ano', '6º Ano'],
  },
  fund2_medio: {
    key: 'fund2_medio',
    label: 'Fundamental II e Médio',
    shortLabel: 'Fund. II e Médio',
    capacityPerSlot: 1,
    grades: ['7º Ano', '8º Ano', '9º Ano', '1ª Série EM', '2ª Série EM', '3ª Série EM'],
  },
};

export const EVENT_DAYS_CUSTOM = [
  { date: '2026-12-15', label: 'Segunda-feira, 15/12', shortLabel: '15/12', dayName: 'Segunda-feira' },
  { date: '2026-12-16', label: 'Terça-feira, 16/12', shortLabel: '16/12', dayName: 'Terça-feira' },
] as const;

export const ALL_TIME_SLOTS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
] as const;

export const IS_LUNCH_BREAK_ENABLED = process.env.NEXT_PUBLIC_LUNCH_BREAK === 'true';

export const ACTIVE_TIME_SLOTS = ALL_TIME_SLOTS.filter(
  (slot) => !(IS_LUNCH_BREAK_ENABLED && slot === '12:00')
);

export const TOTAL_CAPACITY =
  ACTIVE_TIME_SLOTS.length *
  EVENT_DAYS_CUSTOM.length *
  (SEGMENTS.infantil.capacityPerSlot +
    SEGMENTS.fund1.capacityPerSlot +
    SEGMENTS.fund2_medio.capacityPerSlot);
