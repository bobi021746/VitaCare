import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import {
  PREPARATION_LABELS,
  type MealCategory,
  type MealEntry,
  type PreparationMethod,
} from '../types/nutrition';
import { getTodayKey } from '../storage/vitaStorage';

interface AddMealModalProps {
  visible: boolean;
  initialCategory?: MealCategory;
  dateKey?: string;
  onClose: () => void;
  onSave: (entry: MealEntry) => void;
}

interface FoodCatalogItem {
  id: string;
  name: string;
  category: MealCategory;
  preparation: PreparationMethod;
  defaultGrams: number;
  per100g: {
    calories: number;
    carbs: number;
    protein: number;
    fat: number;
  };
}

const FOOD_CATALOG: FoodCatalogItem[] = [
  {
    id: 'oats',
    name: 'Овесена каша на вода',
    category: 'breakfast',
    preparation: 'boiled',
    defaultGrams: 220,
    per100g: { calories: 118, carbs: 19, protein: 4.1, fat: 2.3 },
  },
  {
    id: 'broth-veg',
    name: 'Пилешки бульон с морков',
    category: 'lunch',
    preparation: 'liquid',
    defaultGrams: 300,
    per100g: { calories: 95, carbs: 7.5, protein: 9.5, fat: 2.8 },
  },
  {
    id: 'puree-potato',
    name: 'Картофено пюре',
    category: 'dinner',
    preparation: 'pureed',
    defaultGrams: 220,
    per100g: { calories: 86, carbs: 15.5, protein: 1.8, fat: 1.8 },
  },
  {
    id: 'apple-baked',
    name: 'Печена ябълка (пюре)',
    category: 'snack',
    preparation: 'pureed',
    defaultGrams: 150,
    per100g: { calories: 86, carbs: 20.6, protein: 0.7, fat: 0.7 },
  },
  {
    id: 'rice-boiled',
    name: 'Варен бял ориз',
    category: 'lunch',
    preparation: 'boiled',
    defaultGrams: 180,
    per100g: { calories: 130, carbs: 28, protein: 2.7, fat: 0.3 },
  },
  {
    id: 'chicken-steam',
    name: 'Пилешко филе на пара',
    category: 'dinner',
    preparation: 'steamed',
    defaultGrams: 160,
    per100g: { calories: 145, carbs: 0, protein: 29, fat: 3 },
  },
  {
    id: 'rusk',
    name: 'Сухар',
    category: 'snack',
    preparation: 'baked',
    defaultGrams: 40,
    per100g: { calories: 380, carbs: 74, protein: 11, fat: 4 },
  },
];

const CATEGORIES: { key: MealCategory; label: string }[] = [
  { key: 'breakfast', label: 'Закуска' },
  { key: 'lunch', label: 'Обяд' },
  { key: 'snack', label: 'Междинно' },
  { key: 'dinner', label: 'Вечеря' },
];

const PREPARATIONS: PreparationMethod[] = [
  'boiled',
  'steamed',
  'pureed',
  'liquid',
  'baked',
  'other',
];

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function parseNonNegative(raw: string): number | null {
  const normalized = raw.replace(',', '.').trim();
  if (!normalized) return 0;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export const AddMealModal: React.FC<AddMealModalProps> = ({
  visible,
  initialCategory = 'lunch',
  dateKey,
  onClose,
  onSave,
}) => {
  const [category, setCategory] = useState<MealCategory>(initialCategory);
  const [selectedFoodId, setSelectedFoodId] = useState<string>(FOOD_CATALOG[0].id);
  const [customName, setCustomName] = useState('');
  const [gramsText, setGramsText] = useState(String(FOOD_CATALOG[0].defaultGrams));
  const [preparation, setPreparation] = useState<PreparationMethod>(
    FOOD_CATALOG[0].preparation
  );

  const [manualMacros, setManualMacros] = useState(false);
  const [caloriesText, setCaloriesText] = useState('');
  const [carbsText, setCarbsText] = useState('');
  const [proteinText, setProteinText] = useState('');
  const [fatText, setFatText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedFood = useMemo(
    () => FOOD_CATALOG.find((item) => item.id === selectedFoodId) ?? null,
    [selectedFoodId]
  );

  useEffect(() => {
    if (!visible) return;
    setCategory(initialCategory);
    setError(null);
    const matching = FOOD_CATALOG.find((f) => f.category === initialCategory);
    if (matching) {
      setSelectedFoodId(matching.id);
      setGramsText(String(matching.defaultGrams));
      setPreparation(matching.preparation);
      setCustomName('');
      setManualMacros(false);
    }
  }, [visible, initialCategory]);

  const computedMacros = useMemo(() => {
    const grams = parseNonNegative(gramsText) ?? 0;
    if (manualMacros) {
      return {
        grams,
        calories: parseNonNegative(caloriesText) ?? 0,
        carbs: parseNonNegative(carbsText) ?? 0,
        protein: parseNonNegative(proteinText) ?? 0,
        fat: parseNonNegative(fatText) ?? 0,
      };
    }

    if (!selectedFood) {
      return { grams, calories: 0, carbs: 0, protein: 0, fat: 0 };
    }

    const factor = grams / 100;
    return {
      grams,
      calories: Math.round(selectedFood.per100g.calories * factor),
      carbs: round1(selectedFood.per100g.carbs * factor),
      protein: round1(selectedFood.per100g.protein * factor),
      fat: round1(selectedFood.per100g.fat * factor),
    };
  }, [
    gramsText,
    manualMacros,
    selectedFood,
    caloriesText,
    carbsText,
    proteinText,
    fatText,
  ]);

  const selectFood = (food: FoodCatalogItem) => {
    setSelectedFoodId(food.id);
    setCategory(food.category);
    setPreparation(food.preparation);
    setGramsText(String(food.defaultGrams));
    setCustomName('');
    setManualMacros(false);
    setError(null);
  };

  const enableManualMode = () => {
    setCaloriesText(String(computedMacros.calories));
    setCarbsText(String(computedMacros.carbs));
    setProteinText(String(computedMacros.protein));
    setFatText(String(computedMacros.fat));
    setManualMacros(true);
  };

  const finalName = (customName.trim() || selectedFood?.name || '').trim();
  const canSave = finalName.length > 0 && computedMacros.grams > 0;

  const handleSave = () => {
    if (!finalName) {
      setError('Избери храна от списъка или въведи име.');
      return;
    }

    const parsedGrams = parseNonNegative(gramsText);
    if (parsedGrams === null || parsedGrams <= 0) {
      setError('Въведи валиден грамаж (по-голям от 0 г).');
      return;
    }

    if (manualMacros) {
      const c = parseNonNegative(caloriesText);
      const cb = parseNonNegative(carbsText);
      const p = parseNonNegative(proteinText);
      const f = parseNonNegative(fatText);
      if (c === null || cb === null || p === null || f === null) {
        setError('Стойностите за калории и макроси трябва да са неотрицателни числа.');
        return;
      }
    }

    const now = new Date();
    const entry: MealEntry = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      name: finalName,
      category,
      grams: computedMacros.grams,
      calories: computedMacros.calories,
      carbs: computedMacros.carbs,
      protein: computedMacros.protein,
      fat: computedMacros.fat,
      date: dateKey ?? getTodayKey(),
      createdAt: now.toISOString(),
      preparation,
    };

    onSave(entry);
    setError(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.container}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={10}>
              <Text style={styles.cancelText}>Отказ</Text>
            </Pressable>
            <Text style={styles.title}>Ново хранене</Text>
            <Pressable onPress={handleSave} hitSlop={10} disabled={!canSave}>
              <Text style={[styles.saveText, !canSave && styles.saveTextDisabled]}>
                Запази
              </Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Избери храна (автоматичен разчет)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
              {FOOD_CATALOG.map((food) => {
                const active = !manualMacros && selectedFoodId === food.id;
                return (
                  <Pressable
                    key={food.id}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                    onPress={() => selectFood(food)}
                  >
                    <Text style={[styles.presetText, active && styles.presetTextActive]}>
                      {food.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Категория</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((item) => {
                const active = item.key === category;
                return (
                  <Pressable
                    key={item.key}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCategory(item.key)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Име (ако е по избор)</Text>
            <TextInput
              style={styles.input}
              value={customName}
              onChangeText={(v) => {
                setCustomName(v);
                if (error) setError(null);
              }}
              placeholder={selectedFood?.name ?? 'напр. Крем супа от тиква'}
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.label}>Грамаж (г)</Text>
            <TextInput
              style={styles.input}
              value={gramsText}
              onChangeText={(v) => {
                setGramsText(v);
                if (error) setError(null);
              }}
              keyboardType="numeric"
              placeholder="200"
              placeholderTextColor={colors.textMuted}
            />

            <View style={styles.autoCard}>
              <View style={styles.autoHeader}>
                <View style={styles.autoTitleRow}>
                  <Ionicons name="calculator-outline" size={16} color={colors.primary} />
                  <Text style={styles.autoTitle}>
                    {manualMacros ? 'Ръчни стойности' : 'Изчислено автоматично'}
                  </Text>
                </View>
                {!manualMacros ? (
                  <Pressable onPress={enableManualMode}>
                    <Text style={styles.manualLink}>Коригирай ръчно</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => setManualMacros(false)}>
                    <Text style={styles.manualLink}>Автоматично</Text>
                  </Pressable>
                )}
              </View>

              {!manualMacros ? (
                <View style={styles.macroGrid}>
                  <MacroPill label="Калории" value={`${computedMacros.calories} ккал`} />
                  <MacroPill label="Въглехидрати" value={`${computedMacros.carbs} г`} />
                  <MacroPill label="Протеини" value={`${computedMacros.protein} г`} />
                  <MacroPill label="Мазнини" value={`${computedMacros.fat} г`} />
                </View>
              ) : (
                <View style={styles.grid2}>
                  <View style={styles.gridCol}>
                    <Text style={styles.miniLabel}>Ккал</Text>
                    <TextInput
                      style={styles.input}
                      value={caloriesText}
                      onChangeText={setCaloriesText}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.gridCol}>
                    <Text style={styles.miniLabel}>Въгл. (г)</Text>
                    <TextInput
                      style={styles.input}
                      value={carbsText}
                      onChangeText={setCarbsText}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.gridCol}>
                    <Text style={styles.miniLabel}>Протеин (г)</Text>
                    <TextInput
                      style={styles.input}
                      value={proteinText}
                      onChangeText={setProteinText}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.gridCol}>
                    <Text style={styles.miniLabel}>Мазнини (г)</Text>
                    <TextInput
                      style={styles.input}
                      value={fatText}
                      onChangeText={setFatText}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
              )}
            </View>

            <Text style={styles.label}>Начин на приготвяне</Text>
            <View style={styles.chipsWrap}>
              {PREPARATIONS.map((item) => {
                const active = item === preparation;
                return (
                  <Pressable
                    key={item}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setPreparation(item)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {PREPARATION_LABELS[item]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Text style={styles.disclaimer}>
              Дневникът е само с информативна цел и не замества медицинска консултация.
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

function MacroPill({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.macroPill}>
      <Text style={styles.macroPillLabel}>{label}</Text>
      <Text style={styles.macroPillValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.surface },
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 16 : 12,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { color: colors.primary, fontSize: 17, fontWeight: '700' },
  cancelText: { color: colors.textMuted, fontSize: 15, fontWeight: '500' },
  saveText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  saveTextDisabled: { opacity: 0.4 },
  content: { padding: 16, paddingBottom: 40, gap: 10 },
  label: { color: colors.text, fontSize: 13, fontWeight: '600', marginTop: 4 },
  miniLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  rowScroll: { marginBottom: 2 },
  presetChip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  presetChipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  presetText: { color: colors.text, fontSize: 12, fontWeight: '500' },
  presetTextActive: { color: colors.primary, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipText: { color: colors.text, fontSize: 13 },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 15,
  },
  autoCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
    marginTop: 4,
  },
  autoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  autoTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  autoTitle: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  manualLink: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  macroGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  macroPill: {
    width: '48%',
    backgroundColor: colors.primaryLight,
    borderRadius: 12,
    padding: 10,
    gap: 2,
  },
  macroPillLabel: { color: colors.textMuted, fontSize: 11 },
  macroPillValue: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridCol: { width: '48%', gap: 4 },
  errorText: { color: '#DC2626', fontSize: 13, marginTop: 4, fontWeight: '600' },
  disclaimer: { color: colors.textMuted, fontSize: 12, marginTop: 8, lineHeight: 17 },
});