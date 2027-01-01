import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import {
  COMFORT_LABELS,
  PREPARATION_LABELS,
  type CareProfile,
  type DailyGoal,
  type MealCategory,
  type MealEntry,
  type MealSummary,
  type PreparationMethod,
} from '../types/nutrition';
import {
  getTodayKey,
  loadMealsForDate,
  loadWaterForDate,
  saveMealsForDate,
  saveWaterForDate,
} from '../storage/vitaStorage';

export interface HomeScreenProps {
  refreshKey?: number;
  onOpenAddMeal?: (category?: MealCategory) => void;
  onOpenHistory?: () => void;
}

const DEMO_PROFILE: CareProfile = {
  mode: 'gastro_recovery',
  label: 'Гастро режим · Демо',
  planSource: 'План от специалист (демо)',
  waterLimitMl: 2000,
  disclaimer:
    'Информативен дневник за възстановяване. Не замества медицинска консултация.',
};

const DAILY_GOAL: DailyGoal = {
  calories: 1650,
  carbs: 180,
  protein: 95,
  fat: 45,
  waterMl: 2000,
};

const CATEGORY_META: Record<
  MealCategory,
  { label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  breakfast: { label: 'Закуска', icon: 'sunny-outline' },
  lunch: { label: 'Обяд', icon: 'restaurant-outline' },
  snack: { label: 'Междинно', icon: 'nutrition-outline' },
  dinner: { label: 'Вечеря', icon: 'moon-outline' },
};

function getDominantPreparation(
  entries: MealEntry[]
): PreparationMethod | undefined {
  if (entries.length === 0) return undefined;
  const counts: Partial<Record<PreparationMethod, number>> = {};
  for (const item of entries) {
    if (!item.preparation) continue;
    counts[item.preparation] = (counts[item.preparation] ?? 0) + 1;
  }
  let best: PreparationMethod | undefined;
  let bestCount = 0;
  (Object.keys(counts) as PreparationMethod[]).forEach((key) => {
    const c = counts[key] ?? 0;
    if (c > bestCount) {
      best = key;
      bestCount = c;
    }
  });
  return best;
}

export function HomeScreen({
  refreshKey = 0,
  onOpenAddMeal,
  onOpenHistory,
}: HomeScreenProps) {
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [waterMl, setWaterMl] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<MealCategory | null>(
    null
  );

  const topOffset =
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) + 8 : 8;

  const loadTodayData = useCallback(async () => {
    const todayKey = getTodayKey();
    const [storedMeals, storedWater] = await Promise.all([
      loadMealsForDate(todayKey),
      loadWaterForDate(todayKey),
    ]);
    setMeals(storedMeals);
    setWaterMl(storedWater);
  }, []);

  useEffect(() => {
    loadTodayData();
  }, [loadTodayData, refreshKey]);

  const handleWaterChange = async (deltaMl: number) => {
    const nextWater = Math.min(
      Math.max(waterMl + deltaMl, 0),
      DAILY_GOAL.waterMl * 2
    );
    setWaterMl(nextWater);
    await saveWaterForDate(nextWater, getTodayKey());
  };

  const handleDeleteMeal = async (mealId: string) => {
    const nextMeals = meals.filter((m) => m.id !== mealId);
    setMeals(nextMeals);
    await saveMealsForDate(nextMeals, getTodayKey());
  };

  const totals = useMemo(() => {
    return meals.reduce(
      (acc, m) => {
        acc.calories += m.calories;
        acc.carbs += m.carbs;
        acc.protein += m.protein;
        acc.fat += m.fat;
        return acc;
      },
      { calories: 0, carbs: 0, protein: 0, fat: 0 }
    );
  }, [meals]);

  const remainingCalories = Math.max(DAILY_GOAL.calories - totals.calories, 0);

  const mealSummaries: MealSummary[] = useMemo(() => {
    const categories: MealCategory[] = ['breakfast', 'lunch', 'snack', 'dinner'];
    return categories.map((category) => {
      const items = meals.filter((m) => m.category === category);
      return {
        category,
        label: CATEGORY_META[category].label,
        calories: items.reduce((sum, i) => sum + i.calories, 0),
        icon: CATEGORY_META[category].icon,
        dominantPreparation: getDominantPreparation(items),
        entriesCount: items.length,
      };
    });
  }, [meals]);

  const selectedMeals = useMemo(() => {
    if (!selectedCategory) return [];
    return meals.filter((m) => m.category === selectedCategory);
  }, [meals, selectedCategory]);

  const waterProgress = Math.min(waterMl / DAILY_GOAL.waterMl, 1);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: topOffset }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>VitaCare</Text>
            <Text style={styles.subtitle}>{DEMO_PROFILE.planSource}</Text>
          </View>
          <View style={styles.headerActions}>
            {onOpenHistory ? (
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={onOpenHistory}
                activeOpacity={0.8}
              >
                <Ionicons name="time-outline" size={18} color={colors.primary} />
              </TouchableOpacity>
            ) : null}
            <View style={styles.badge}>
              <Ionicons
                name="shield-checkmark-outline"
                size={14}
                color={colors.primary}
              />
              <Text style={styles.badgeText}>{DEMO_PROFILE.label}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.summaryRow}>
            <View style={styles.ring}>
              <Text style={styles.ringNumber}>{remainingCalories}</Text>
              <Text style={styles.ringLabel}>остават ккал</Text>
            </View>
            <View style={styles.macrosCol}>
              <MacroBar
                label="Въглехидрати"
                current={totals.carbs}
                goal={DAILY_GOAL.carbs}
                unit="г"
                color={colors.accent}
              />
              <MacroBar
                label="Протеини"
                current={totals.protein}
                goal={DAILY_GOAL.protein}
                unit="г"
                color={colors.success}
              />
              <MacroBar
                label="Мазнини"
                current={totals.fat}
                goal={DAILY_GOAL.fat}
                unit="г"
                color={colors.warning}
              />
            </View>
          </View>
        </View>

        <View style={styles.grid}>
          {mealSummaries.map((tile) => {
            const active = selectedCategory === tile.category;
            const iconName = CATEGORY_META[tile.category].icon;
            return (
              <TouchableOpacity
                key={tile.category}
                style={[styles.tile, active && styles.tileActive]}
                onPress={() =>
                  setSelectedCategory((prev) =>
                    prev === tile.category ? null : tile.category
                  )
                }
                activeOpacity={0.8}
              >
                <View style={styles.tileTop}>
                  <Ionicons name={iconName} size={20} color={colors.primary} />
                  {tile.dominantPreparation ? (
                    <View style={styles.prepTag}>
                      <Text style={styles.prepTagText}>
                        {PREPARATION_LABELS[tile.dominantPreparation]}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.tileTitle}>{tile.label}</Text>
                <Text style={styles.tileCalories}>{tile.calories} ккал</Text>
                <Text style={styles.tileMeta}>
                  {tile.entriesCount > 0
                    ? `${tile.entriesCount} записа`
                    : 'Няма записи'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {selectedCategory ? (
          <View style={styles.card}>
            <View style={styles.detailHeader}>
              <Text style={styles.cardTitle}>
                {CATEGORY_META[selectedCategory].label} — записи
              </Text>
              <View style={styles.detailActions}>
                {onOpenAddMeal ? (
                  <TouchableOpacity
                    style={styles.smallBtn}
                    onPress={() => onOpenAddMeal(selectedCategory)}
                  >
                    <Text style={styles.smallBtnText}>+ Добави</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity onPress={() => setSelectedCategory(null)}>
                  <Text style={styles.closeText}>Затвори</Text>
                </TouchableOpacity>
              </View>
            </View>

            {selectedMeals.length === 0 ? (
              <Text style={styles.emptyCategoryText}>
                Няма записани хранения за тази категория днес.
              </Text>
            ) : (
              selectedMeals.map((item) => (
                <View key={item.id} style={styles.mealRow}>
                  <View style={styles.mealMain}>
                    <Text style={styles.mealTitle}>{item.name}</Text>
                    <Text style={styles.mealSub}>
                      {item.grams} г · {item.calories} ккал · В {item.carbs}г / П{' '}
                      {item.protein}г / М {item.fat}г
                    </Text>
                    <View style={styles.mealTags}>
                      {item.preparation ? (
                        <Text style={styles.mealTag}>
                          {PREPARATION_LABELS[item.preparation]}
                        </Text>
                      ) : null}
                      {item.comfortAfter ? (
                        <Text style={styles.mealTag}>
                          {COMFORT_LABELS[item.comfortAfter]}
                        </Text>
                      ) : null}
                    </View>
                    {item.symptomNote ? (
                      <Text style={styles.mealNote}>{item.symptomNote}</Text>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteMeal(item.id)}
                    hitSlop={8}
                  >
                    <Ionicons name="trash-outline" size={18} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        ) : null}

        {onOpenAddMeal ? (
          <TouchableOpacity
            style={styles.addMealBtn}
            onPress={() => onOpenAddMeal(selectedCategory ?? 'lunch')}
            activeOpacity={0.85}
          >
            <Ionicons
              name="add-circle-outline"
              size={20}
              color={colors.surface}
            />
            <Text style={styles.addMealBtnText}>
              Добави хранене
              {selectedCategory ? ` (${CATEGORY_META[selectedCategory].label})` : ''}
            </Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.card}>
          <View style={styles.waterHeader}>
            <View style={styles.waterTitleRow}>
              <Ionicons name="water-outline" size={18} color={colors.accent} />
              <Text style={styles.cardTitle}>Течности (хидратация)</Text>
            </View>
            <Text style={styles.waterValue}>
              {waterMl} / {DAILY_GOAL.waterMl} мл
            </Text>
          </View>
          <View style={styles.track}>
            <View
              style={[
                styles.fill,
                {
                  width: `${Math.round(waterProgress * 100)}%`,
                  backgroundColor: colors.accent,
                },
              ]}
            />
          </View>
          <View style={styles.waterActions}>
            <TouchableOpacity
              style={styles.waterBtn}
              onPress={() => handleWaterChange(250)}
            >
              <Text style={styles.waterBtnText}>+ 250 мл</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.waterBtnSecondary}
              onPress={() => handleWaterChange(-250)}
            >
              <Text style={styles.waterBtnSecondaryText}>- 250 мл</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.disclaimer}>{DEMO_PROFILE.disclaimer}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function MacroBar({
  label,
  current,
  goal,
  unit,
  color,
}: {
  label: string;
  current: number;
  goal: number;
  unit: string;
  color: string;
}) {
  const pct = Math.min(Math.round((current / Math.max(goal, 1)) * 100), 100);
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroLabels}>
        <Text style={styles.macroName}>{label}</Text>
        <Text style={styles.macroNums}>
          {current}/{goal} {unit}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textMuted,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  ring: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 8,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  ringNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
  },
  ringLabel: {
    fontSize: 10,
    color: colors.textMuted,
  },
  macrosCol: {
    flex: 1,
    gap: 10,
  },
  macroRow: {
    gap: 4,
  },
  macroLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroName: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '500',
  },
  macroNums: {
    fontSize: 12,
    color: colors.textMuted,
  },
  track: {
    height: 7,
    borderRadius: 999,
    backgroundColor: colors.track,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  tileActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  prepTag: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  prepTagText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.primary,
  },
  tileTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  tileCalories: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  tileMeta: {
    fontSize: 11,
    color: colors.textMuted,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  detailActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  smallBtn: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  smallBtnText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  closeText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCategoryText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  mealRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  mealMain: {
    flex: 1,
    gap: 3,
  },
  mealTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  mealSub: {
    color: colors.textMuted,
    fontSize: 12,
  },
  mealTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  mealTag: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  mealNote: {
    color: colors.textMuted,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
  addMealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 14,
  },
  addMealBtnText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  waterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  waterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  waterValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  waterActions: {
    flexDirection: 'row',
    gap: 10,
  },
  waterBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  waterBtnText: {
    color: colors.surface,
    fontWeight: '600',
    fontSize: 13,
  },
  waterBtnSecondary: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  waterBtnSecondaryText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
  disclaimer: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
});