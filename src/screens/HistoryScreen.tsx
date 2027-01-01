import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import {
  PREPARATION_LABELS,
  type MealCategory,
  type MealEntry,
} from '../types/nutrition';
import {
  getTodayKey,
  loadMealsForDate,
  saveMealsForDate,
} from '../storage/vitaStorage';

interface HistoryScreenProps {
  onBackToHome: () => void;
  onOpenAddMeal: (category?: MealCategory) => void;
  refreshKey?: number;
}

const CATEGORY_LABELS: Record<MealCategory, string> = {
  breakfast: 'Закуска',
  lunch: 'Обяд',
  snack: 'Междинно',
  dinner: 'Вечеря',
};

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  onBackToHome,
  onOpenAddMeal,
  refreshKey = 0,
}) => {
  const [dateKey, setDateKey] = useState<string>(getTodayKey());
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const topOffset =
    Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) + 8 : 8;

  const loadData = useCallback(async (targetDate: string) => {
    setLoading(true);
    try {
      const items = await loadMealsForDate(targetDate);
      setMeals(items);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(dateKey);
  }, [dateKey, refreshKey, loadData]);

  const totals = useMemo(() => {
    return meals.reduce(
      (acc, item) => {
        acc.calories += item.calories || 0;
        acc.carbs += item.carbs || 0;
        acc.protein += item.protein || 0;
        acc.fat += item.fat || 0;
        acc.grams += item.grams || 0;
        return acc;
      },
      { calories: 0, carbs: 0, protein: 0, fat: 0, grams: 0 }
    );
  }, [meals]);

  const handleDelete = async (id: string) => {
    const next = meals.filter((m) => m.id !== id);
    setMeals(next);
    await saveMealsForDate(next, dateKey);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topOffset + 6 }]}>
        <Pressable onPress={onBackToHome} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={18} color={colors.primary} />
          <Text style={styles.backText}>Начало</Text>
        </Pressable>
        <Text style={styles.title}>Дневник</Text>
        <Pressable onPress={() => onOpenAddMeal('lunch')} style={styles.addBtn}>
          <Ionicons name="add" size={16} color={colors.surface} />
          <Text style={styles.addText}>Запис</Text>
        </Pressable>
      </View>

      <View style={styles.dateBar}>
        <Pressable
          style={styles.dateBtn}
          onPress={() => setDateKey((d) => shiftDateKey(d, -1))}
        >
          <Text style={styles.dateBtnText}>‹ Предишен</Text>
        </Pressable>
        <Text style={styles.dateText}>{dateKey}</Text>
        <Pressable
          style={[styles.dateBtn, dateKey >= getTodayKey() && styles.dateBtnDisabled]}
          disabled={dateKey >= getTodayKey()}
          onPress={() => setDateKey((d) => shiftDateKey(d, 1))}
        >
          <Text style={styles.dateBtnText}>Следващ ›</Text>
        </Pressable>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryText}>
          Записи: <Text style={styles.bold}>{meals.length}</Text> ·{' '}
          <Text style={styles.bold}>{Math.round(totals.grams)} г</Text>
        </Text>
        <Text style={styles.summaryText}>
          Общо: <Text style={styles.bold}>{Math.round(totals.calories)} ккал</Text>
        </Text>
        <Text style={styles.macrosLine}>
          В {Math.round(totals.carbs * 10) / 10} г · П{' '}
          {Math.round(totals.protein * 10) / 10} г · М{' '}
          {Math.round(totals.fat * 10) / 10} г
        </Text>
      </View>

      <FlatList
        data={meals}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              {loading ? 'Зареждане...' : 'Няма записани хранения за този ден.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.mealName}>{item.name}</Text>
              <Pressable onPress={() => handleDelete(item.id)} hitSlop={8}>
                <Ionicons name="trash-outline" size={18} color="#DC2626" />
              </Pressable>
            </View>
            <Text style={styles.meta}>
              {item.grams} г · {item.calories} ккал · В {item.carbs}г / П {item.protein}г / М{' '}
              {item.fat}г
            </Text>
            <View style={styles.tagsRow}>
              <Text style={styles.tag}>{CATEGORY_LABELS[item.category]}</Text>
              {item.preparation ? (
                <Text style={styles.tag}>{PREPARATION_LABELS[item.preparation]}</Text>
              ) : null}
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.primary, fontSize: 18, fontWeight: '700' },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 4 },
  backText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addText: { color: colors.surface, fontSize: 13, fontWeight: '700' },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  dateBtn: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  dateBtnDisabled: { opacity: 0.45 },
  dateBtnText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  dateText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  summaryCard: {
    marginHorizontal: 16,
    marginBottom: 4,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 3,
  },
  summaryText: { color: colors.textMuted, fontSize: 13 },
  macrosLine: { color: colors.text, fontSize: 12, fontWeight: '600' },
  bold: { color: colors.primary, fontWeight: '700' },
  listContent: { padding: 16, gap: 10, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  mealName: { color: colors.text, fontSize: 16, fontWeight: '700', flex: 1, marginRight: 8 },
  meta: { color: colors.textMuted, fontSize: 13 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  tag: {
    backgroundColor: colors.primaryLight,
    color: colors.primary,
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    fontWeight: '600',
  },
  emptyBox: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 14 },
});