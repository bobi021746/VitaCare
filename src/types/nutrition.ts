export type MealCategory = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type PreparationMethod =
  | 'pureed'
  | 'boiled'
  | 'steamed'
  | 'baked'
  | 'liquid'
  | 'other';

export type ComfortStatus = 'ok' | 'heavy' | 'nausea' | 'pain';

export interface CareProfile {
  mode: 'gastro_recovery';
  label: string;
  planSource: string;
  waterLimitMl: number;
  disclaimer: string;
}

export interface MealEntry {
  id: string;
  name: string;
  category: MealCategory;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  grams: number;
  date: string;
  createdAt: string;
  preparation?: PreparationMethod;
  comfortAfter?: ComfortStatus;
  symptomNote?: string;
}

export interface DailyGoal {
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  waterMl: number;
}

export interface MealSummary {
  category: MealCategory;
  label: string;
  calories: number;
  icon: string;
  dominantPreparation?: PreparationMethod;
  entriesCount: number;
}

export const PREPARATION_LABELS: Record<PreparationMethod, string> = {
  pureed: 'Пасирано',
  boiled: 'Варено',
  steamed: 'На пара',
  baked: 'Печено',
  liquid: 'Течно',
  other: 'Друго',
};

export const COMFORT_LABELS: Record<ComfortStatus, string> = {
  ok: 'Добре понесено',
  heavy: 'Тежест',
  nausea: 'Гадене',
  pain: 'Дискомфорт',
};