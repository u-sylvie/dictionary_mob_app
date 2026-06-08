import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export default function HistoryDrawer(props) {
  const { history, navigation, onSelectWord } = props;
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const hasHistory = Array.isArray(history) && history.length > 0;

  const handleSelect = (word) => {
    if (!word) return;
    onSelectWord(word);
    navigation.closeDrawer();
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.container}
      scrollEnabled={false}
    >
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerMark}>
          <Ionicons name="bookmark" size={22} color={theme.primary} />
        </View>
        <Text style={styles.title}>Word shelf</Text>
        <Text style={styles.subtitle}>Your successful searches stay here.</Text>
      </View>

      {/* ── List or empty state ── */}
      {!hasHistory ? (
        <View style={styles.emptyState}>
          <Ionicons name="file-tray-outline" size={36} color={theme.drawerTextMuted} />
          <Text style={styles.emptyTitle}>Nothing here yet</Text>
          <Text style={styles.emptyText}>
            Search a word on the Home screen and it will appear here.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.listHeader}>
            {history.length} {history.length === 1 ? 'word' : 'words'} saved
          </Text>
          {history.map((word, index) => (
            <Pressable
              key={`${word}-${index}`}
              onPress={() => handleSelect(word)}
              style={({ pressed }) => [
                styles.item,
                pressed ? styles.itemPressed : null,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Re-search ${word}`}
            >
              <View style={styles.itemIcon}>
                <Ionicons name="text-outline" size={17} color={theme.primary} />
              </View>
              <Text style={styles.itemText}>{word}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.drawerTextMuted} />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </DrawerContentScrollView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles — all theme-token based, dark mode safe
// ─────────────────────────────────────────────────────────────────────────────

const createStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.drawerBg,
    },

    // ── Header ────────────────────────────────────────────────────────────────
    header: {
      backgroundColor: theme.drawerHeader,
      borderBottomColor: theme.drawerItemBorder,
      borderBottomWidth: 1,
      paddingBottom: 20,
      paddingHorizontal: 20,
      paddingTop: 16,
    },
    headerMark: {
      alignItems: 'center',
      backgroundColor: theme.drawerItemBg,
      borderRadius: 10,
      height: 44,
      justifyContent: 'center',
      marginBottom: 12,
      width: 44,
    },
    title: {
      color: theme.drawerText,
      fontSize: 22,
      fontWeight: '800',
      letterSpacing: -0.3,
    },
    subtitle: {
      color: theme.drawerTextMuted,
      fontSize: 13,
      marginTop: 3,
    },

    // ── Empty state ───────────────────────────────────────────────────────────
    emptyState: {
      alignItems: 'center',
      flex: 1,
      gap: 10,
      justifyContent: 'center',
      padding: 28,
    },
    emptyTitle: {
      color: theme.drawerText,
      fontSize: 17,
      fontWeight: '700',
      marginTop: 4,
    },
    emptyText: {
      color: theme.drawerTextMuted,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
    },

    // ── History list ──────────────────────────────────────────────────────────
    list: {
      paddingHorizontal: 12,
      paddingTop: 12,
      paddingBottom: 24,
    },
    listHeader: {
      color: theme.drawerTextMuted,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.8,
      marginBottom: 10,
      marginLeft: 4,
      textTransform: 'uppercase',
    },
    item: {
      alignItems: 'center',
      backgroundColor: theme.drawerItemBg,
      borderColor: theme.drawerItemBorder,
      borderRadius: 10,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      marginBottom: 8,
      minHeight: 52,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    itemPressed: {
      opacity: 0.7,
    },
    itemIcon: {
      alignItems: 'center',
      backgroundColor: theme.drawerItemIcon,
      borderRadius: 8,
      height: 34,
      justifyContent: 'center',
      width: 34,
    },
    itemText: {
      color: theme.drawerItemText,
      flex: 1,
      fontSize: 16,
      fontWeight: '700',
      textTransform: 'capitalize',
    },
  });
