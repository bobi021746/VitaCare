import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  COMFORT_LABELS,
  PREPARATION_LABELS,
  type ComfortStatus,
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

const COMFORTS: ComfortStatus[] = ['ok', 'heavy', 'nausea', 'pain'];

interface MealPreset {
  label: string;
  category: MealCategory;
  grams: number;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  preparation: PreparationMethod;
}

const GASTRO_PRESETS: MealPreset[] = [
  {
    label: 'Овесена каша на вода',
    category: 'breakfast',
    grams: 250,
    calories: 210,
    carbs: 36,
    protein: 7,
    fat: 4,
    preparation: 'boiled',
  },
  {
    label: 'Бистър бульон',
    category: 'lunch',
    grams: 300,
    calories: 95,
    carbs: 6,
    protein: 8,
    fat: 4,
    preparation: 'liquid',
  },
  {
    label: 'Картофено пюре',
    category: 'dinner',
    grams: 220,
    calories: 190,
    carbs: 34,
    protein: 4,
    fat: 4,
    preparation: 'pureed',
  },
];

function parseNonNegativeNumber(raw: string): number | null {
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
  const [name, setName] = useState('');
  const [grams, setGrams] = useState('200');
  const [calories, setCalories] = useState('');
  const [carbs, setCarbs] = useState('');
  const [protein, setProtein] = useState('');
  const [fat, setFat] = useState('');
  const [preparation, setPreparation] = useState<PreparationMethod>('boiled');
  const [comfortAfter, setComfortAfter] = useState<ComfortStatus>('ok');
  const [symptomNote, setSymptomNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setCategory(initialCategory);
      setError(null);
    }
  }, [visible, initialCategory]);

  const canSave = useMemo(() => name.trim().length > 0, [name]);

  const applyPreset = (preset: MealPreset) => {
    setCategory(preset.category);
    setName(preset.label);
    setGrams(String(preset.grams));
    setCalories(String(preset.calories));
    setCarbs(String(preset.carbs));
    setProtein(String(preset.protein));
    setFat(String(preset.fat));
    setPreparation(preset.preparation);
    setError(null);
  };

  const resetForm = () => {
    setName('');
    setGrams('200');
    setCalories('');
    setCarbs('');
    setProtein('');
    setFat('');
    setPreparation('boiled');
    setComfortAfter('ok');
    setSymptomNote('');
    setError(null);
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Въведи име на храната.');
      return;
    }

    const parsedGrams = parseNonNegativeNumber(grams);
    const parsedCalories = parseNonNegativeNumber(calories);
    const parsedCarbs = parseNonNegativeNumber(carbs);
    const parsedProtein = parseNonNegativeNumber(protein);
    const parsedFat = parseNonNegativeNumber(fat);

    if (
      parsedGrams === null ||
      parsedCalories === null ||
      parsedCarbs === null ||
      parsedProtein === null ||
      parsedFat === null
    ) {
      setError('Грамажът, калориите и макросите трябва да са неотрицателни числа.');
      return;
    }

    const now = new Date();
    const entry: MealEntry = {
      id: `${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      category,
      grams: parsedGrams,
      calories: parsedCalories,
      carbs: parsedCarbs,
      protein: parsedProtein,
      fat: parsedFat,
      date: dateKey ?? getTodayKey(),
      createdAt: now.toISOString(),
      preparation,
      comfortAfter,
      symptomNote: symptomNote.trim() || undefined,
    };

    onSave(entry);
    resetForm();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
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
          <Text style={styles.label}>Бързи шаблони</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.rowScroll}>
            {GASTRO_PRESETS.map((preset) => (
              <Pressable
                key={preset.label}
                style={styles.presetChip}
                onPress={() => applyPreset(preset)}
              >
                <Text style={styles.presetText}>{preset.label}</Text>
              </Pressable>
            ))}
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

          <Text style={styles.label}>Име на храната</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={(v) => {
              setName(v);
              if (error) setError(null);
            }}
            placeholder="напр. Овесена каша на вода"
            placeholderTextColor="#6B7280"
          />

          <View style={styles.grid2}>
            <View style={styles.gridCol}>
              <Text style={styles.label}>Грамаж (г)</Text>
              <TextInput
                style={styles.input}
                value={grams}
                onChangeText={setGrams}
                keyboardType="numeric"
                placeholder="200"
                placeholderTextColor="#6B7280"
              />
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.label}>Калории (ккал)</Text>
              <TextInput
                style={styles.input}
                value={calories}
                onChangeText={setCalories}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#6B7280"
              />
            </View>
          </View>

          <View style={styles.grid3}>
            <View style={styles.gridCol}>
              <Text style={styles.label}>Въгл. (г)</Text>
              <TextInput
                style={styles.input}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#6B7280"
              />
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.label}>Протеин (г)</Text>
              <TextInput
                style={styles.input}
                value={protein}
                onChangeText={setProtein}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#6B7280"
              />
            </View>
            <View style={styles.gridCol}>
              <Text style={styles.label}>Мазнини (г)</Text>
              <TextInput
                style={styles.input}
                value={fat}
                onChangeText={setFat}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor="#6B7280"
              />
            </View>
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

          <Text style={styles.label}>Комфорт / реакция</Text>
          <View style={styles.chipsWrap}>
            {COMFORTS.map((item) => {
              const active = item === comfortAfter;
              return (
                <Pressable
                  key={item}
                  style={[styles.chip, active && styles.chipAccent]}
                  onPress={() => setComfortAfter(item)}
                >
                  <Text style={[styles.chipText, active && styles.chipAccentText]}>
                    {COMFORT_LABELS[item]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Симптоми / бележка (по избор)</Text>
          <TextInput
            style={[styles.input, styles.noteInput]}
            value={symptomNote}
            onChangeText={setSymptomNote}
            placeholder="Кратка бележка за порцията или усещането..."
            placeholderTextColor="#6B7280"
            multiline
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Text style={styles.disclaimer}>
            Дневникът е само с информативна цел и не замества медицинска консултация.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0F14' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1F2937',
  },
  title: { color: '#F9FAFB', fontSize: 17, fontWeight: '700' },
  cancelText: { color: '#9CA3AF', fontSize: 15 },
  saveText: { color: '#A3E635', fontSize: 15, fontWeight: '700' },
  saveTextDisabled: { opacity: 0.4 },
  content: { padding: 16, paddingBottom: 36, gap: 10 },
  label: { color: '#D1D5DB', fontSize: 13, fontWeight: '600', marginTop: 4 },
  rowScroll: { marginBottom: 4 },
  presetChip: {
    backgroundColor: '#141B24',
    borderColor: '#263241',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
  },
  presetText: { color: '#E5E7EB', fontSize: 12 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: '#141B24',
    borderColor: '#263241',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: '#1F2E1A', borderColor: '#A3E635' },
  chipText: { color: '#CBD5E1', fontSize: 13 },
  chipTextActive: { color: '#ECFCCB', fontWeight: '600' },
  chipAccent: { backgroundColor: '#2A2612', borderColor: '#FACC15' },
  chipAccentText: { color: '#FEF08A', fontWeight: '600' },
  input: {
    backgroundColor: '#141B24',
    borderColor: '#263241',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#F9FAFB',
    fontSize: 15,
  },
  noteInput: { minHeight: 72, textAlignVertical: 'top' },
  grid2: { flexDirection: 'row', gap: 10 },
  grid3: { flexDirection: 'row', gap: 8 },
  gridCol: { flex: 1, gap: 6 },
  errorText: { color: '#F87171', fontSize: 13, marginTop: 4 },
  disclaimer: { color: '#6B7280', fontSize: 12, marginTop: 10, lineHeight: 17 },
});