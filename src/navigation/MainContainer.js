import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useTheme } from '../theme/ThemeContext';
import DictionaryScreen from '../screens/DictionaryScreen';
import SettingsScreen from '../screens/SettingsScreen';

/**
 * MainContainer
 *
 * Owns the bottom tab bar (Home / Settings) and renders the active screen.
 * Receives navigation from the parent Drawer.Screen so it can open the history drawer.
 */
export default function MainContainer({
  navigation,
  addToHistory,
  history,
  selectedHistoryWord,
}) {
  const [activeTab, setActiveTab] = useState('home');
  const [searchResetSignal, setSearchResetSignal] = useState(0);
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme, insets), [theme, insets]);

  const resetSearch = () => {
    setActiveTab('home');
    setSearchResetSignal((current) => current + 1);
  };

  return (
    <View style={styles.root}>
      {/* ── Screen content ── */}
      <View style={styles.content}>
        {activeTab === 'home' ? (
          <DictionaryScreen
            addToHistory={addToHistory}
            history={history}
            onResetSearch={resetSearch}
            resetSignal={searchResetSignal}
            selectedHistoryWord={selectedHistoryWord}
            onOpenHistory={() => navigation.openDrawer()}
          />
        ) : (
          <SettingsScreen
            onGoHome={() => setActiveTab('home')}
            onResetSearch={resetSearch}
          />
        )}
      </View>

      {/* ── Bottom Tab Bar ── */}
      <View style={styles.tabBar}>
        <TabItem
          iconActive="home"
          iconInactive="home-outline"
          label="Home"
          active={activeTab === 'home'}
          onPress={() => setActiveTab('home')}
        />
        <TabItem
          iconActive="settings"
          iconInactive="settings-outline"
          label="Settings"
          active={activeTab === 'settings'}
          onPress={() => setActiveTab('settings')}
        />
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// TabItem
// ─────────────────────────────────────────────────────────────────────────────

function TabItem({ iconActive, iconInactive, label, active, onPress }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createTabStyles(theme), [theme]);

  return (
    <Pressable
      style={({ pressed }) => [
        styles.tabItem,
        pressed ? styles.tabItemPressed : null,
      ]}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
    >
      {/* Active indicator dot at top */}
      <View style={[styles.indicator, active ? styles.indicatorActive : null]} />

      <Ionicons
        name={active ? iconActive : iconInactive}
        size={23}
        color={active ? theme.primary : theme.textSecondary}
      />
      <Text style={[styles.tabLabel, active ? styles.tabLabelActive : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const createStyles = (theme, insets) =>
  StyleSheet.create({
    root: {
      backgroundColor: theme.background,
      flex: 1,
    },
    content: {
      flex: 1,
    },
    tabBar: {
      backgroundColor: theme.tabBarBg,
      borderTopColor: theme.tabBarBorder,
      borderTopWidth: 1,
      elevation: 12,
      flexDirection: 'row',
      paddingBottom: Math.max(insets.bottom, 8),
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: 0.08,
      shadowRadius: 6,
    },
  });

const createTabStyles = (theme) =>
  StyleSheet.create({
    tabItem: {
      alignItems: 'center',
      flex: 1,
      paddingBottom: 6,
      paddingTop: 4,
      position: 'relative',
    },
    tabItemPressed: {
      opacity: 0.65,
    },
    indicator: {
      backgroundColor: 'transparent',
      borderRadius: 2,
      height: 3,
      marginBottom: 6,
      width: 28,
    },
    indicatorActive: {
      backgroundColor: theme.primary,
    },
    tabLabel: {
      color: theme.textSecondary,
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginTop: 3,
    },
    tabLabelActive: {
      color: theme.primary,
    },
  });
