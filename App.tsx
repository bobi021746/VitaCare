import React, { useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './src/theme/colors';
import { HomeScreen } from './src/screens/HomeScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { AddMealModal } from './src/components/AddMealModal';
import {
  getTodayKey,
  loadMealsForDate,
  saveMealsForDate,
} from './src/storage/vitaStorage';
import type { MealCategory, MealEntry } from './src/types/nutrition';

type ActiveScreen = 'home' | 'history';

export default function App() {
  const [screen, setScreen] = useState<ActiveScreen>('home');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalCategory, setModalCategory] = useState<MealCategory>('lunch');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleOpenAddMeal = (category: MealCategory = 'lunch') => {
    setModalCategory(category);
    setModalVisible(true);
  };

  const handleSaveMeal = async (entry: MealEntry) => {
    const dateKey = entry.date || getTodayKey();
    const existing = await loadMealsForDate(dateKey);
    await saveMealsForDate([entry, ...existing], dateKey);
    setRefreshKey((k) => k + 1);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.body}>
        {screen === 'home' ? (
          <HomeScreen
            refreshKey={refreshKey}
            onOpenHistory={() => setScreen('history')}
          />
        ) : (
          <HistoryScreen
            refreshKey={refreshKey}
            onBackToHome={() => setScreen('home')}
            onOpenAddMeal={handleOpenAddMeal}
          />
        )}
      </View>

      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tabItem, screen === 'home' && styles.tabActive]}
          onPress={() => setScreen('home')}
        >
          <Ionicons
            name={screen === 'home' ? 'home' : 'home-outline'}
            size={18}
            color={screen === 'home' ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.tabText, screen === 'home' && styles.tabTextActive]}>
            Начало
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabItem, screen === 'history' && styles.tabActive]}
          onPress={() => setScreen('history')}
        >
          <Ionicons
            name={screen === 'history' ? 'book' : 'book-outline'}
            size={18}
            color={screen === 'history' ? colors.primary : colors.textMuted}
          />
          <Text style={[styles.tabText, screen === 'history' && styles.tabTextActive]}>
            Дневник
          </Text>
        </Pressable>
      </View>

      <AddMealModal
        visible={modalVisible}
        initialCategory={modalCategory}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveMeal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabActive: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
});