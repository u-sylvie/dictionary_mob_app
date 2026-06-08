import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';

import {
  extractPronunciations,
  fetchDictionaryEntry,
  normalizeSearchTerm,
  validateSearchTerm,
} from '../services/dictionaryApi';
import DefinitionItem from '../components/DefinitionItem';
import { useTheme } from '../theme/ThemeContext';

// ─────────────────────────────────────────────────────────────────────────────
// Dialect badge colours — keyed by ISO country code
// New codes are handled gracefully via hash-based fallbacks.
// ─────────────────────────────────────────────────────────────────────────────

const DIALECT_COLORS = {
  UK: { light: { bg: '#173B3F', text: '#CDE7E2' }, dark: { bg: '#1A4A4F', text: '#90D5CB' } },
  US: { light: { bg: '#8B5E34', text: '#FCF8F0' }, dark: { bg: '#9B6E44', text: '#FCECD0' } },
  AU: { light: { bg: '#2B4B2B', text: '#CDEACD' }, dark: { bg: '#3B5B3B', text: '#9DD49D' } },
  CA: { light: { bg: '#6B1A1A', text: '#F0CDCD' }, dark: { bg: '#7B2A2A', text: '#F0A0A0' } },
  NZ: { light: { bg: '#1A2B6B', text: '#CDD5F0' }, dark: { bg: '#2A3B7B', text: '#A0B0F0' } },
  ZA: { light: { bg: '#5B3F1A', text: '#F0E0CD' }, dark: { bg: '#6B4F2A', text: '#E0C0A0' } },
  IN: { light: { bg: '#3F1A5B', text: '#E0CDF0' }, dark: { bg: '#4F2A6B', text: '#C0A0E0' } },
  IE: { light: { bg: '#1A4B1A', text: '#CDF0CD' }, dark: { bg: '#2A5B2A', text: '#9DD09D' } },
  PH: { light: { bg: '#4B1A1A', text: '#F0CDCD' }, dark: { bg: '#5B2A2A', text: '#E0A0A0' } },
  SG: { light: { bg: '#1A3B5B', text: '#CDE0F0' }, dark: { bg: '#2A4B6B', text: '#A0C0E0' } },
};

const FALLBACK_LIGHT = [
  { bg: '#3B173B', text: '#E7CDE7' },
  { bg: '#173B17', text: '#CDE7CD' },
  { bg: '#3B3B17', text: '#E7E7CD' },
  { bg: '#17173B', text: '#CDCDE7' },
  { bg: '#3B2917', text: '#E7D9CD' },
  { bg: '#1A3B3B', text: '#CDE7E7' },
];

const FALLBACK_DARK = [
  { bg: '#4B274B', text: '#D7BDD7' },
  { bg: '#274B27', text: '#BDD7BD' },
  { bg: '#4B4B27', text: '#D7D7BD' },
  { bg: '#27274B', text: '#BDBDD7' },
  { bg: '#4B3927', text: '#D7C9BD' },
  { bg: '#2A4B4B', text: '#BDD7D7' },
];

function getDialectColors(dialect, isDarkMode) {
  if (!dialect) return null;
  const code = dialect.toUpperCase();
  if (DIALECT_COLORS[code]) {
    return isDarkMode ? DIALECT_COLORS[code].dark : DIALECT_COLORS[code].light;
  }
  // Hash unknown codes for consistent, distinct colours
  const hash =
    (code.charCodeAt(0) || 0) +
    (code.charCodeAt(1) || 0) * 31 +
    (code.charCodeAt(2) || 0);
  const palette = isDarkMode ? FALLBACK_DARK : FALLBACK_LIGHT;
  return palette[Math.abs(hash) % palette.length];
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function DictionaryScreen({
  addToHistory,
  history = [],
  onResetSearch,
  resetSignal = 0,
  selectedHistoryWord,
  onOpenHistory, // () => void — opens the history drawer
}) {
  const { theme, isDarkMode } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  // ── Form state ─────────────────────────────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [validationMessage, setValidationMessage] = useState('');

  // ── Result state ───────────────────────────────────────────────────────────
  const [entries, setEntries] = useState([]);
  const [lastSearchedWord, setLastSearchedWord] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // ── Audio state — keyed by pronunciation id ────────────────────────────────
  const [audioStates, setAudioStates] = useState({});
  const soundRefs = useRef({});

  const pronunciations = useMemo(() => extractPronunciations(entries), [entries]);
  const primaryEntry = Array.isArray(entries) && entries.length > 0 ? entries[0] : null;
  const hasResults = Boolean(primaryEntry);
  const definitionCount = useMemo(() => countDefinitions(entries), [entries]);

  // ── Audio helpers ──────────────────────────────────────────────────────────

  const stopSingleAudio = useCallback(async (id, resetState = true) => {
    const sound = soundRefs.current[id];
    if (sound) {
      try { await sound.unloadAsync(); } catch (_) {}
      delete soundRefs.current[id];
    }
    if (resetState) setAudioStates((prev) => ({ ...prev, [id]: 'idle' }));
  }, []);

  const stopAllAudio = useCallback(async (resetState = true) => {
    for (const id of Object.keys(soundRefs.current)) {
      await stopSingleAudio(id, resetState);
    }
    if (resetState) setAudioStates({});
  }, [stopSingleAudio]);

  useEffect(() => () => { stopAllAudio(false); }, [stopAllAudio]);

  const handleToggleAudio = useCallback(async (id, audioUrl) => {
    if (!audioUrl) return;
    const state = audioStates[id] || 'idle';
    if (state === 'loading') return;
    setErrorMessage('');

    const existing = soundRefs.current[id];
    if (existing) {
      try {
        const status = await existing.getStatusAsync();
        if (!status?.isLoaded) {
          await stopSingleAudio(id);
        } else if (status.isPlaying) {
          await existing.pauseAsync();
          setAudioStates((prev) => ({ ...prev, [id]: 'paused' }));
          return;
        } else {
          await existing.playAsync();
          setAudioStates((prev) => ({ ...prev, [id]: 'playing' }));
          return;
        }
      } catch (_) { await stopSingleAudio(id); }
    }

    setAudioStates((prev) => ({ ...prev, [id]: 'loading' }));
    try {
      const { sound } = await Audio.Sound.createAsync({ uri: audioUrl }, { shouldPlay: true });
      soundRefs.current[id] = sound;
      sound.setOnPlaybackStatusUpdate((s) => { if (s?.didJustFinish) stopSingleAudio(id); });
      setAudioStates((prev) => ({ ...prev, [id]: 'playing' }));
    } catch (_) {
      await stopSingleAudio(id);
      setErrorMessage('Pronunciation audio is currently unavailable. Please try again later.');
    }
  }, [audioStates, stopSingleAudio]);

  const handleStopAudio = useCallback((id) => stopSingleAudio(id), [stopSingleAudio]);

  const resetSearchState = useCallback(async () => {
    await stopAllAudio();
    setSearchTerm('');
    setSuggestions([]);
    setValidationMessage('');
    setEntries([]);
    setLastSearchedWord('');
    setLoading(false);
    setErrorMessage('');
    Keyboard.dismiss();
  }, [stopAllAudio]);

  useEffect(() => {
    if (resetSignal > 0) {
      resetSearchState();
    }
  }, [resetSearchState, resetSignal]);

  // ── Search logic ───────────────────────────────────────────────────────────

  const runSearch = useCallback(async (rawWord) => {
    const inputError = validateSearchTerm(rawWord);
    setValidationMessage(inputError);
    if (inputError) { setErrorMessage(''); return; }

    Keyboard.dismiss();
    await stopAllAudio();
    setLoading(true);
    setErrorMessage('');

    const word = normalizeSearchTerm(rawWord);
    setSearchTerm(word);
    try {
      const result = await fetchDictionaryEntry(word);
      setEntries(result);
      setLastSearchedWord(word);
      addToHistory(word);
    } catch (error) {
      setEntries([]);
      setLastSearchedWord(word);
      setErrorMessage(error?.message || 'Unable to search this word. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [addToHistory, stopAllAudio]);

  // Trigger search when user taps a history word from the drawer
  useEffect(() => {
    if (selectedHistoryWord?.word) {
      const word = normalizeSearchTerm(selectedHistoryWord.word);
      if (word) {
        setSearchTerm(word);
        runSearch(word);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedHistoryWord]);

  // ── Input handlers ─────────────────────────────────────────────────────────

  const handleInputChange = (value) => {
    setSearchTerm(value);

    // Sorted suggestions: starts-with first, then contains, max 8
    const lowerVal = value.toLowerCase().trim();
    if (lowerVal && Array.isArray(history) && history.length > 0) {
      const startsWith = history.filter((h) => h.toLowerCase().startsWith(lowerVal));
      const contains = history.filter(
        (h) => !h.toLowerCase().startsWith(lowerVal) && h.toLowerCase().includes(lowerVal)
      );
      setSuggestions([...startsWith, ...contains].slice(0, 8));
    } else {
      setSuggestions([]);
    }

    if (errorMessage) setErrorMessage('');
    if (validationMessage) setValidationMessage(validateSearchTerm(value));
  };

  const handleClearInput = () => {
    setSearchTerm('');
    setSuggestions([]);
    setValidationMessage('');
    setErrorMessage('');
    Keyboard.dismiss();
  };

  const handleSuggestionPress = (word) => {
    setSearchTerm(word);
    setSuggestions([]);
    runSearch(word);
  };

  const handleSearchPress = () => { setSuggestions([]); runSearch(searchTerm); };
  const handleRetry = () => runSearch(lastSearchedWord || searchTerm);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <View style={styles.screen}>

      {/* ── Search Panel (custom header + search bar) ── */}
      <View style={styles.searchPanel}>

        {/* App header row: hamburger + title */}
        <View style={styles.appHeaderRow}>
          <Pressable
            onPress={onOpenHistory}
            style={styles.menuButton}
            accessibilityRole="button"
            accessibilityLabel="Open search history"
            hitSlop={8}
          >
            <Ionicons name="menu" size={26} color={theme.headerText} />
          </Pressable>
          <Text style={styles.appTitle}>Dictionary</Text>
          <Pressable
            onPress={() => {
              resetSearchState();
              onResetSearch?.();
            }}
            style={styles.headerActionButton}
            accessibilityRole="button"
            accessibilityLabel="Start a fresh search"
            hitSlop={8}
          >
            <Ionicons name="refresh-outline" size={22} color={theme.headerText} />
          </Pressable>
        </View>

        {/* Search label */}
        <Text style={styles.label}>Search word</Text>

        {/* Search row */}
        <View style={styles.searchRow}>
          <View style={styles.inputWrapper}>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={handleInputChange}
              onSubmitEditing={handleSearchPress}
              placeholder="Enter an English word…"
              placeholderTextColor={theme.inputPlaceholder}
              returnKeyType="search"
              style={[styles.input, searchTerm.length > 0 ? styles.inputWithClear : null]}
              value={searchTerm}
            />
            {searchTerm.length > 0 ? (
              <Pressable
                onPress={handleClearInput}
                style={styles.clearButton}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={8}
              >
                <Ionicons name="close-circle" size={18} color={theme.inputPlaceholder} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={handleSearchPress}
            style={({ pressed }) => [styles.searchButton, pressed ? styles.searchButtonPressed : null]}
            accessibilityRole="button"
            accessibilityLabel="Search dictionary"
          >
            <Ionicons name="search" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Auto-suggest dropdown */}
        {suggestions.length > 0 ? (
          <View style={styles.suggestionsList}>
            {suggestions.map((item, index) => (
              <Pressable
                key={`${item}-${index}`}
                style={({ pressed }) => [
                  styles.suggestionItem,
                  index < suggestions.length - 1 ? styles.suggestionItemBorder : null,
                  pressed ? styles.suggestionItemPressed : null,
                ]}
                onPress={() => handleSuggestionPress(item)}
              >
                <Ionicons name="time-outline" size={15} color={theme.textMuted} />
                <Text style={styles.suggestionText}>{item}</Text>
                <Ionicons name="arrow-forward-outline" size={13} color={theme.textMuted} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {validationMessage ? (
          <Text style={styles.validationText}>{validationMessage}</Text>
        ) : null}
      </View>

      {/* ── Body ── */}
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={styles.stateText}>Searching dictionary…</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            !hasResults && !errorMessage ? styles.centerContent : null,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {errorMessage ? (
            <ErrorState message={errorMessage} onRetry={handleRetry} />
          ) : hasResults ? (
            <WordDetails
              audioStates={audioStates}
              definitionCount={definitionCount}
              entries={entries}
              isDarkMode={isDarkMode}
              onStopAudio={handleStopAudio}
              onToggleAudio={handleToggleAudio}
              pronunciations={pronunciations}
              word={primaryEntry?.word || lastSearchedWord}
            />
          ) : (
            <EmptyState />
          )}
        </ScrollView>
      )}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// WordDetails
// ─────────────────────────────────────────────────────────────────────────────

function WordDetails({ audioStates, definitionCount, entries, isDarkMode, onStopAudio, onToggleAudio, pronunciations, word }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.details}>
      {/* ── Word header card ── */}
      <View style={styles.wordHeader}>
        <Text style={styles.wordEyebrow}>Lexical entry</Text>
        <Text style={styles.word} adjustsFontSizeToFit numberOfLines={1}>{word}</Text>

        <View style={styles.metaRow}>
          <Text style={styles.metaPill}>{entries.length} result set</Text>
          <Text style={styles.metaPill}>{definitionCount} definitions</Text>
        </View>

        {/* All pronunciations */}
        {pronunciations.length > 0 ? (
          <View style={styles.pronunciationSection}>
            <Text style={styles.pronunciationTitle}>PRONUNCIATIONS</Text>
            {pronunciations.map((pron) => {
              const state = audioStates[pron.id] || 'idle';
              const hasAudio = Boolean(pron.audio);
              const isActive = state === 'playing' || state === 'paused' || state === 'loading';
              const dialectColors = pron.dialect ? getDialectColors(pron.dialect, isDarkMode) : null;

              return (
                <View key={pron.id} style={styles.pronunciationRow}>
                  {/* Left: badge + IPA */}
                  <View style={styles.pronunciationLeft}>
                    {pron.dialect && dialectColors ? (
                      <View style={[styles.dialectBadge, { backgroundColor: dialectColors.bg }]}>
                        <Text style={[styles.dialectBadgeText, { color: dialectColors.text }]}>
                          {pron.dialect}
                        </Text>
                      </View>
                    ) : null}
                    <Text style={styles.phoneticText}>{pron.text || '—'}</Text>
                  </View>

                  {/* Right: audio controls */}
                  {hasAudio ? (
                    <View style={styles.audioControls}>
                      <Pressable
                        onPress={() => onToggleAudio(pron.id, pron.audio)}
                        style={({ pressed }) => [
                          styles.audioButton,
                          state === 'playing' ? styles.audioButtonPlaying : null,
                          state === 'paused' ? styles.audioButtonPaused : null,
                          pressed ? styles.audioButtonPressed : null,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={
                          state === 'playing'
                            ? `Pause ${pron.dialect ?? ''} pronunciation`
                            : `Play ${pron.dialect ?? ''} pronunciation`
                        }
                      >
                        <Ionicons name={getAudioIcon(state)} size={20} color="#FFFFFF" />
                      </Pressable>
                      {isActive ? (
                        <Pressable
                          onPress={() => onStopAudio(pron.id)}
                          style={({ pressed }) => [
                            styles.stopButton,
                            pressed ? styles.audioButtonPressed : null,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel="Stop pronunciation"
                        >
                          <Ionicons name="stop" size={16} color="#FFFFFF" />
                        </Pressable>
                      ) : null}
                    </View>
                  ) : (
                    <View style={styles.noAudioBadge}>
                      <Ionicons name="volume-mute-outline" size={14} color={theme.textSecondary} />
                      <Text style={styles.noAudioText}>No audio</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* ── Meanings ── */}
      {entries.map((entry, entryIndex) => (
        <View key={`${entry?.word || 'entry'}-${entryIndex}`}>
          {Array.isArray(entry?.meanings) && entry.meanings.length > 0 ? (
            entry.meanings.map((meaning, meaningIndex) => (
              <MeaningBlock
                key={`${meaning?.partOfSpeech || 'meaning'}-${meaningIndex}`}
                meaning={meaning}
              />
            ))
          ) : (
            <Text style={styles.stateText}>No definitions available for this result.</Text>
          )}
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MeaningBlock — each has its own theme access (no outer-scope dependency)
// ─────────────────────────────────────────────────────────────────────────────

function MeaningBlock({ meaning }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const definitions = Array.isArray(meaning?.definitions) ? meaning.definitions : [];
  if (!meaning?.partOfSpeech && definitions.length === 0) return null;

  return (
    <View style={styles.meaningBlock}>
      {meaning?.partOfSpeech ? (
        <View style={styles.partHeader}>
          <Text style={styles.partOfSpeech}>{meaning.partOfSpeech}</Text>
          <Text style={styles.partCount}>{definitions.length}</Text>
        </View>
      ) : null}

      {definitions.map((item, index) => (
        <DefinitionItem
          key={`${item?.definition || 'def'}-${index}`}
          definition={item}
          index={index}
        />
      ))}

      {Array.isArray(meaning?.synonyms) && meaning.synonyms.length > 0 ? (
        <View style={styles.synonymRow}>
          <Text style={styles.synonymLabel}>Also: </Text>
          <Text style={styles.synonymText}>{meaning.synonyms.slice(0, 6).join(', ')}</Text>
        </View>
      ) : null}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ErrorState — own theme access
// ─────────────────────────────────────────────────────────────────────────────

function ErrorState({ message, onRetry }) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.centerState}>
      <View style={styles.errorIcon}>
        <Ionicons name="alert-circle-outline" size={32} color={theme.errorStateText} />
      </View>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorText}>{message}</Text>
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [styles.retryButton, pressed ? styles.retryButtonPressed : null]}
        accessibilityRole="button"
        accessibilityLabel="Retry search"
      >
        <Ionicons name="refresh" size={18} color="#FFFFFF" />
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EmptyState — own theme access
// ─────────────────────────────────────────────────────────────────────────────

function EmptyState() {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  return (
    <View style={styles.centerState}>
      <View style={styles.emptyMark}>
        <Ionicons name="library-outline" size={34} color={theme.primary} />
      </View>
      <Text style={styles.emptyTitle}>Ready for a word</Text>
      <Text style={styles.stateText}>
        Search an English word to reveal definitions, examples, and audio pronunciations.
      </Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────────────────────────────────────

function getAudioIcon(state) {
  if (state === 'playing') return 'pause';
  if (state === 'loading') return 'hourglass-outline';
  return 'volume-medium-outline';
}

function countDefinitions(entries) {
  if (!Array.isArray(entries)) return 0;
  return entries.reduce((total, entry) => {
    const meanings = Array.isArray(entry?.meanings) ? entry.meanings : [];
    return total + meanings.reduce((sub, m) => sub + (Array.isArray(m?.definitions) ? m.definitions.length : 0), 0);
  }, 0);
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles — all using theme tokens (no hardcoded colours)
// ─────────────────────────────────────────────────────────────────────────────

const createStyles = (theme) => StyleSheet.create({
  screen: {
    backgroundColor: theme.background,
    flex: 1,
  },

  // ── Search panel ────────────────────────────────────────────────────────────
  searchPanel: {
    backgroundColor: theme.headerBg,
    paddingBottom: 16,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  appHeaderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  menuButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  headerActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  appTitle: {
    color: theme.headerText,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.3,
    flex: 1,
  },
  label: {
    color: theme.headerLabel,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  searchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  inputWrapper: {
    flex: 1,
    justifyContent: 'center',
    position: 'relative',
  },
  input: {
    backgroundColor: theme.inputBg,
    borderColor: theme.inputBorder,
    borderRadius: 10,
    borderWidth: 1.5,
    color: theme.inputText,
    flex: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  inputWithClear: {
    paddingRight: 40,
  },
  clearButton: {
    alignItems: 'center',
    bottom: 0,
    justifyContent: 'center',
    position: 'absolute',
    right: 10,
    top: 0,
    width: 28,
  },
  searchButton: {
    alignItems: 'center',
    backgroundColor: theme.primary,
    borderRadius: 10,
    height: 48,
    justifyContent: 'center',
    width: 52,
  },
  searchButtonPressed: {
    backgroundColor: theme.primaryPressed,
  },
  validationText: {
    color: theme.errorText,
    fontSize: 13,
    marginTop: 8,
  },

  // ── Suggestions dropdown ────────────────────────────────────────────────────
  suggestionsList: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 10,
    borderWidth: 1,
    elevation: 6,
    marginTop: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  suggestionItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestionItemBorder: {
    borderBottomColor: theme.borderLight,
    borderBottomWidth: 1,
  },
  suggestionItemPressed: {
    backgroundColor: theme.surfaceSecondary,
  },
  suggestionText: {
    color: theme.text,
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
  },

  // ── Body ────────────────────────────────────────────────────────────────────
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  centerContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  centerState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  stateText: {
    color: theme.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },

  // ── Word header card ─────────────────────────────────────────────────────────
  details: {
    gap: 14,
  },
  wordHeader: {
    backgroundColor: theme.wordHeaderBg,
    borderColor: theme.wordHeaderBorder,
    borderRadius: 14,
    borderWidth: 1,
    padding: 18,
  },
  wordEyebrow: {
    color: theme.wordEyebrow,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  word: {
    color: theme.wordText,
    fontSize: 36,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  metaPill: {
    backgroundColor: theme.metaPillBg,
    borderRadius: 8,
    color: theme.metaPillText,
    fontSize: 11,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    textTransform: 'uppercase',
  },

  // ── Pronunciations ────────────────────────────────────────────────────────
  pronunciationSection: {
    borderTopColor: theme.wordHeaderBorder,
    borderTopWidth: 1,
    gap: 8,
    marginTop: 16,
    paddingTop: 14,
  },
  pronunciationTitle: {
    color: theme.wordEyebrow,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  pronunciationRow: {
    alignItems: 'center',
    backgroundColor: theme.pronunciationRowBg,
    borderColor: theme.pronunciationRowBorder,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pronunciationLeft: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 8,
  },
  dialectBadge: {
    alignItems: 'center',
    borderRadius: 6,
    minWidth: 36,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  dialectBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  phoneticText: {
    color: theme.phoneticText,
    flexShrink: 1,
    fontSize: 17,
    fontWeight: '600',
  },
  audioControls: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  audioButton: {
    alignItems: 'center',
    backgroundColor: theme.audioButtonBg,
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  audioButtonPlaying: { backgroundColor: '#2B7A5B' },
  audioButtonPaused: { backgroundColor: '#7D5A3A' },
  audioButtonPressed: { opacity: 0.75 },
  stopButton: {
    alignItems: 'center',
    backgroundColor: theme.errorStateText,
    borderRadius: 8,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  noAudioBadge: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  noAudioText: {
    color: theme.textSecondary,
    fontSize: 12,
  },

  // ── Meaning block ────────────────────────────────────────────────────────────
  meaningBlock: {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  partHeader: {
    alignItems: 'center',
    borderBottomColor: theme.borderLight,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
  },
  partOfSpeech: {
    color: theme.primary,
    fontSize: 16,
    fontStyle: 'italic',
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  partCount: {
    backgroundColor: theme.surfaceSecondary,
    borderRadius: 8,
    color: theme.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    minWidth: 28,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 5,
    textAlign: 'center',
  },
  synonymRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  synonymLabel: {
    color: theme.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  synonymText: {
    color: theme.textSecondary,
    fontSize: 13,
  },

  // ── Error state ──────────────────────────────────────────────────────────────
  errorIcon: {
    alignItems: 'center',
    backgroundColor: theme.errorStateBg,
    borderRadius: 50,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  errorTitle: {
    color: theme.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 14,
  },
  errorText: {
    color: theme.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    alignItems: 'center',
    backgroundColor: theme.primary,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
    minHeight: 44,
    paddingHorizontal: 20,
  },
  retryButtonPressed: { backgroundColor: theme.primaryPressed },
  retryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  // ── Empty state ──────────────────────────────────────────────────────────────
  emptyMark: {
    alignItems: 'center',
    backgroundColor: theme.surfaceSecondary,
    borderRadius: 50,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
  emptyTitle: {
    color: theme.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 12,
  },
});
