import React, { useMemo, useState } from 'react';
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
  CareProfile,
  DailyGoal,
  MealCategory,
  MealEntry,
  MealSummary,
  PREPARATION_LABELS,
  PreparationMethod,
} from '../types/nutrition';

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

const INITIAL_MEALS: MealEntry[] = [
  {
    id: '1',
    name: 'Овесена каша на вода',
    category: 'breakfast',
    calories: 260,
    carbs: 42,
    protein: 9,
    fat: 5,
    grams: 220,
    date: '2026-12-29',
    createdAt: '2026-12-29T08:30:00.000Z',
    preparation: 'boiled',
    comfortAfter: 'ok',
  },
  {
    id: '2',
    name: 'Пилешки бульон с морков',
    category: 'lunch',
    calories: 340,
    carbs: 24,
    protein: 32,
    fat: 9,
    grams: 320,
    date: '2026-12-29',
    createdAt: '2026-12-29T13:00:00.000Z',
    preparation: 'liquid',
    comfortAfter: 'ok',
  },
  {
    id: '3',
    name: 'Печена ябълка (пюре)',
    category: 'snack',
    calories: 130,
    carbs: 31,
    protein: 1,
    fat: 1,
    grams: 150,
    date: '2026-12-29',
    createdAt: '2026-12-29T16:15:00.000Z',
    preparation: 'pureed',
    comfortAfter: 'ok',
  },
];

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

export function HomeScreen() {
  const [meals, setMeals] = useState<MealEntry[]>(INITIAL_MEALS);
  const [waterMl, setWaterMl] = useState<number>(750);
  const [selectedCategory, setSelectedCategory] =
    useState<MealCategory>('breakfast');

  const totals = useMemo(() => {
    return meals.reduce(
      (acc, m) => {
        acc.calories += Number(m.calories) || 0;
        acc.carbs += Number(m.carbs) || 0;
        acc.protein += Number(m.protein) || 0;
        acc.fat += Number(m.fat) || 0;
        return acc;
      },
      { calories: 0, carbs: 0, protein: 0, fat: 0 }
    );
  }, [meals]);

  const remainingCalories = Math.max(
    Math.round(DAILY_GOAL.calories - totals.calories),
    0
  );

  const mealSummaries: MealSummary[] = useMemo(() => {
    const categories: MealCategory[] = ['breakfast', 'lunch', 'snack', 'dinner'];
    return categories.map((category) => {
      const items = meals.filter((m) => m.category === category);
      return {
        category,
        label: CATEGORY_META[category].label,
        calories: Math.round(
          items.reduce((sum, i) => sum + (Number(i.calories) || 0), 0)
        ),
        icon: CATEGORY_META[category].icon,
        dominantPreparation: getDominantPreparation(items),
        entriesCount: items.length,
      };
    });
  }, [meals]);

  const filteredMeals = useMemo(
    () => meals.filter((m) => m.category === selectedCategory),
    [meals, selectedCategory]
  );

  const handleDeleteMeal = (id: string) => {
    setMeals((prev) => prev.filter((item) => item.id !== id));
  };

  const waterProgress = Math.min(waterMl / DAILY_GOAL.waterMl, 1);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>VitaCare</Text>
            <Text style={styles.subtitle}>{DEMO_PROFILE.planSource}</Text>
          </View>
          <View style={styles.badge}>
            <Ionicons
              name="shield-checkmark-outline"
              size={14}
              color={colors.primary}
            />
            <Text style={styles.badgeText}>{DEMO_PROFILE.label}</Text>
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
                current={Math.round(totals.carbs)}
                goal={DAILY_GOAL.carbs}
                unit="г"
                color={colors.accent}
              />
              <MacroBar
                label="Протеини"
                current={Math.round(totals.protein)}
                goal={DAILY_GOAL.protein}
                unit="г"
                color={colors.success}
              />
              <MacroBar
                label="Мазнини"
                current={Math.round(totals.fat)}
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
                onPress={() => setSelectedCategory(tile.category)}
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

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.cardTitle}>
              Записи · {CATEGORY_META[selectedCategory].label}
            </Text>
            <Text style={styles.sectionCount}>{filteredMeals.length} бр.</Text>
          </View>

          {filteredMeals.length === 0 ? (
            <Text style={styles.emptyText}>
              Няма записани хранения за {CATEGORY_META[selectedCategory].label.toLowerCase()}.
            </Text>
          ) : (
            <View style={styles.entriesList}>
              {filteredMeals.map((entry) => (
                <View key={entry.id} style={styles.entryRow}>
                  <View style={styles.entryMain}>
                    <Text style={styles.entryName}>{entry.name}</Text>
                    <Text style={styles.entrySub}>
                      {entry.grams} г · {entry.calories} ккал · В {entry.carbs}г / П {entry.protein}г / М {entry.fat}г
                    </Text>
                    <View style={styles.entryTags}>
                      {entry.preparation ? (
                        <View style={styles.prepTag}>
                          <Text style={styles.prepTagText}>
                            {PREPARATION_LABELS[entry.preparation]}
                          </Text>
                        </View>
                      ) : null}
                      {entry.comfortAfter ? (
                        <View style={styles.comfortTag}>
                          <Text style={styles.comfortTagText}>
                            {COMFORT_LABELS[entry.comfortAfter]}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteMeal(entry.id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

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
              onPress={() =>
                setWaterMl((w) => Math.min(w + 250, DAILY_GOAL.waterMl * 2))
              }
            >
              <Text style={styles.waterBtnText}>+ 250 мл</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.waterBtnSecondary}
              onPress={() => setWaterMl((w) => Math.max(w - 250, 0))}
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
        <Text style={styles.macroName} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.macroNums} numberOfLines={1}>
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
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 16 : 0,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  headerText: {
    flex: 1,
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
    gap: 14,
  },
  ring: {
    width: 102,
    height: 102,
    borderRadius: 51,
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
    alignItems: 'center',
    gap: 6,
  },
  macroName: {
    flexShrink: 1,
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
    justifyContent: 'space-between',
    rowGap: 12,
  },
  tile: {
    width: '48.5%',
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
  comfortTag: {
    backgroundColor: colors.successSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  comfortTagText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.success,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionCount: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  entriesList: {
    gap: 10,
  },
  entryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  entryMain: {
    flex: 1,
    gap: 3,
  },
  entryName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  entrySub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  entryTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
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