import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

/**
 * SettingsScreen
 *
 * Props:
 *   - onGoHome : () => void — navigates back to the Home tab (passed from MainContainer)
 */
export default function SettingsScreen({ onGoHome, onResetSearch }) {
  const { theme, isDarkMode, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.screen}>
      {/* ── Custom header ── */}
      <View style={styles.header}>
        {onGoHome ? (
          <Pressable
            onPress={onGoHome}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back to Home"
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={24} color={theme.headerText} />
          </Pressable>
        ) : null}
        <View style={styles.headerTextBlock}>
          <Text style={styles.headerEyebrow}>App</Text>
          <Text style={styles.headerTitle}>Settings</Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="settings-outline" size={22} color={theme.headerText} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>

        {/* ── Appearance section ── */}
        <Text style={styles.sectionLabel}>Appearance</Text>

        <View style={styles.card}>
          {/* Dark Mode row */}
          <View style={styles.settingRow}>
            <View style={[styles.settingIconWrap, isDarkMode ? styles.settingIconWrapDark : null]}>
              <Ionicons
                name={isDarkMode ? 'moon' : 'sunny'}
                size={20}
                color={isDarkMode ? '#C68B59' : '#C6653B'}
              />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingLabel}>Dark Mode</Text>
              <Text style={styles.settingDesc}>
                {isDarkMode ? 'Currently using dark theme' : 'Currently using light theme'}
              </Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor={isDarkMode ? '#FFFFFF' : '#F4F3F4'}
              ios_backgroundColor={theme.border}
            />
          </View>

          <View style={styles.divider} />

          {/* Theme preview */}
          <View style={styles.previewRow}>
            <Text style={styles.previewLabel}>Theme colors</Text>
            <View style={styles.previewSwatches}>
              <View style={[styles.swatchDot, { backgroundColor: theme.primary }]} />
              <View style={[styles.swatchDot, { backgroundColor: theme.surface }]} />
              <View style={[styles.swatchDot, { backgroundColor: theme.background }]} />
            </View>
          </View>
        </View>

        {/* ── About section ── */}
        <Text style={styles.sectionLabel}>Search</Text>

        <View style={styles.card}>
          <ActionRow
            icon="refresh-outline"
            label="Start fresh"
            value="Return to the empty search screen"
            onPress={onResetSearch || onGoHome}
            theme={theme}
            styles={styles}
          />
        </View>

        <Text style={styles.sectionLabel}>About</Text>

        <View style={styles.card}>
          <InfoRow
            icon="book-outline"
            label="Dictionary source"
            value="Free Dictionary API"
            theme={theme}
            styles={styles}
          />
          <View style={styles.divider} />
          <InfoRow
            icon="mic-outline"
            label="Pronunciation"
            value="Auto-detected from audio"
            theme={theme}
            styles={styles}
          />
          <View style={styles.divider} />
          <InfoRow
            icon="globe-outline"
            label="Languages"
            value="English (all dialects)"
            theme={theme}
            styles={styles}
          />
          <View style={styles.divider} />
          <InfoRow
            icon="layers-outline"
            label="Version"
            value="1.0.0"
            theme={theme}
            styles={styles}
          />
        </View>

        {/* ── Tip card ── */}
        <View style={styles.tipCard}>
          <Ionicons name="bulb-outline" size={20} color={theme.primary} />
          <Text style={styles.tipText}>
            Tap the{' '}
            <Text style={styles.tipBold}>☰ menu</Text>
            {' '}icon on the Home screen to view your search history and quickly re-search any word.
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// InfoRow
// ─────────────────────────────────────────────────────────────────────────────

function InfoRow({ icon, label, value, theme, styles }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingIconWrap}>
        <Ionicons name={icon} size={20} color={theme.primary} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingDesc}>{value}</Text>
      </View>
    </View>
  );
}

function ActionRow({ icon, label, value, onPress, theme, styles }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        pressed ? styles.actionRowPressed : null,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.settingIconWrap}>
        <Ionicons name={icon} size={20} color={theme.primary} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingLabel}>{label}</Text>
        <Text style={styles.settingDesc}>{value}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
    </Pressable>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const createStyles = (theme) =>
  StyleSheet.create({
    screen: {
      backgroundColor: theme.background,
      flex: 1,
    },

    // ── Header ────────────────────────────────────────────────────────────────
    header: {
      alignItems: 'center',
      backgroundColor: theme.headerBg,
      flexDirection: 'row',
      gap: 12,
      paddingBottom: 18,
      paddingHorizontal: 16,
      paddingTop: 14,
    },
    backButton: {
      alignItems: 'center',
      justifyContent: 'center',
      padding: 4,
    },
    headerTextBlock: {
      flex: 1,
    },
    headerEyebrow: {
      color: theme.headerLabel,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
    },
    headerTitle: {
      color: theme.headerText,
      fontSize: 22,
      fontWeight: '900',
      letterSpacing: -0.3,
    },
    headerIcon: {
      alignItems: 'center',
      backgroundColor: 'rgba(255,255,255,0.1)',
      borderRadius: 10,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },

    // ── Body ─────────────────────────────────────────────────────────────────
    body: {
      gap: 8,
      padding: 16,
      paddingBottom: 40,
    },
    sectionLabel: {
      color: theme.textMuted,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1,
      marginBottom: 4,
      marginTop: 10,
      textTransform: 'uppercase',
    },

    // ── Card ─────────────────────────────────────────────────────────────────
    card: {
      backgroundColor: theme.surface,
      borderColor: theme.border,
      borderRadius: 14,
      borderWidth: 1,
      overflow: 'hidden',
    },
    divider: {
      backgroundColor: theme.borderLight,
      height: 1,
      marginLeft: 60,
    },

    // ── Setting row ───────────────────────────────────────────────────────────
    settingRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    settingIconWrap: {
      alignItems: 'center',
      backgroundColor: theme.surfaceSecondary,
      borderRadius: 10,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    settingIconWrapDark: {
      backgroundColor: 'rgba(198,139,89,0.15)',
    },
    settingText: {
      flex: 1,
      gap: 2,
    },
    settingLabel: {
      color: theme.text,
      fontSize: 16,
      fontWeight: '600',
    },
    settingDesc: {
      color: theme.textSecondary,
      fontSize: 13,
    },

    // ── Theme preview swatches ────────────────────────────────────────────────
    previewRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: 14,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
    previewLabel: {
      color: theme.textSecondary,
      fontSize: 13,
      fontWeight: '600',
      width: 58,
    },
    previewSwatches: {
      flex: 1,
      flexDirection: 'row',
      gap: 8,
    },
    swatch: {
      alignItems: 'center',
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.border,
      flex: 1,
      justifyContent: 'center',
      paddingVertical: 10,
    },
    swatchLabel: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },

    // ── Tip card ─────────────────────────────────────────────────────────────
    tipCard: {
      alignItems: 'flex-start',
      backgroundColor: theme.surface,
      borderColor: theme.primary,
      borderLeftWidth: 4,
      borderRadius: 12,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      marginTop: 10,
      padding: 14,
    },
    tipText: {
      color: theme.textSecondary,
      flex: 1,
      fontSize: 14,
      lineHeight: 21,
    },
    tipBold: {
      color: theme.text,
      fontWeight: '700',
    },
  });
