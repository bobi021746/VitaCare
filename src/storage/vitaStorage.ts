import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MealEntry } from '../types/nutrition';

const MEALS_KEY_PREFIX = '@vitacare:meals:';
const WATER_KEY_PREFIX = '@vitacare:water:';

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function loadMealsForDate(dateKey = getTodayKey()): Promise<MealEntry[]> {
  const raw = await AsyncStorage.getItem(`${MEALS_KEY_PREFIX}${dateKey}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveMealsForDate(meals: MealEntry[], dateKey = getTodayKey()): Promise<void> {
  await AsyncStorage.setItem(`${MEALS_KEY_PREFIX}${dateKey}`, JSON.stringify(meals));
}

export async function loadWaterForDate(dateKey = getTodayKey()): Promise<number> {
  const raw = await AsyncStorage.getItem(`${WATER_KEY_PREFIX}${dateKey}`);
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export async function saveWaterForDate(ml: number, dateKey = getTodayKey()): Promise<void> {
  await AsyncStorage.setItem(`${WATER_KEY_PREFIX}${dateKey}`, String(Math.max(0, ml)));
}