import React, { useCallback, useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

import DrawerNavigator from './src/navigation/DrawerNavigator';
import { ThemeProvider } from './src/theme/ThemeContext';

const HISTORY_STORAGE_KEY = '@dictionary_history';

export default function App() {
  const [history, setHistory] = useState([]);
  const [selectedHistoryWord, setSelectedHistoryWord] = useState(null);

  // ── Load persisted history on first mount ────────────────────────────────
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const stored = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            setHistory(parsed);
          }
        }
      } catch (_) {
        // Silently ignore read errors — app still works without history
      }
    };

    loadHistory();
  }, []);

  // ── Add a word to history and persist immediately ────────────────────────
  const addToHistory = useCallback((word) => {
    const normalized = String(word || '').trim().toLowerCase();
    if (!normalized) {
      return;
    }

    setHistory((current) => {
      const updated = [
        normalized,
        ...current.filter((item) => item.toLowerCase() !== normalized),
      ];

      // Persist asynchronously — do not block UI
      AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated)).catch(
        () => {},
      );

      return updated;
    });
  }, []);

  // ── Handle word selection from history drawer ────────────────────────────
  const handleHistorySelect = useCallback((word) => {
    setSelectedHistoryWord({ word, timestamp: Date.now() });
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <NavigationContainer>
          <StatusBar style="auto" />
          <DrawerNavigator
            addToHistory={addToHistory}
            history={history}
            onSelectWord={handleHistorySelect}
            selectedHistoryWord={selectedHistoryWord}
          />
        </NavigationContainer>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
