import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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

// ─────────────────────────────────────────────────────────────────────────────
// Main Screen
// ─────────────────────────────────────────────────────────────────────────────

export default function DictionaryScreen({ addToHistory, selectedHistoryWord }) {
  // Form state
  const [searchTerm, setSearchTerm] = useState('');
  const [validationMessage, setValidationMessage] = useState('');

  // Result state
  const [entries, setEntries] = useState([]);
  const [lastSearchedWord, setLastSearchedWord] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Audio state — keyed by pronunciation id
  const [audioStates, setAudioStates] = useState({});
  const soundRefs = useRef({});

  // All pronunciation entries (text + optional audio URL)
  const pronunciations = useMemo(() => extractPronunciations(entries), [entries]);
  const primaryEntry = Array.isArray(entries) && entries.length > 0 ? entries[0] : null;
  const hasResults = Boolean(primaryEntry);
  const definitionCount = useMemo(() => countDefinitions(entries), [entries]);

  // ── Audio helpers ──────────────────────────────────────────────────────────

  const stopSingleAudio = useCallback(async (id, resetState = true) => {
    const sound = soundRefs.current[id];
    if (sound) {
      try {
        await sound.unloadAsync();
      } catch (_) {}
      delete soundRefs.current[id];
    }
    if (resetState) {
      setAudioStates((prev) => ({ ...prev, [id]: 'idle' }));
    }
  }, []);

  const stopAllAudio = useCallback(
    async (resetState = true) => {
      const ids = Object.keys(soundRefs.current);
      for (const id of ids) {
        await stopSingleAudio(id, resetState);
      }
      if (resetState) {
        setAudioStates({});
      }
    },
    [stopSingleAudio],
  );

  useEffect(() => {
    return () => {
      stopAllAudio(false);
    };
  }, [stopAllAudio]);

  const handleToggleAudio = useCallback(
    async (id, audioUrl) => {
      if (!audioUrl) return;

      const currentState = audioStates[id] || 'idle';
      if (currentState === 'loading') return;

      setErrorMessage('');

      const existingSound = soundRefs.current[id];

      if (existingSound) {
        try {
          const status = await existingSound.getStatusAsync();
          if (!status?.isLoaded) {
            await stopSingleAudio(id);
          } else if (status.isPlaying) {
            await existingSound.pauseAsync();
            setAudioStates((prev) => ({ ...prev, [id]: 'paused' }));
            return;
          } else {
            await existingSound.playAsync();
            setAudioStates((prev) => ({ ...prev, [id]: 'playing' }));
            return;
          }
        } catch (_) {
          await stopSingleAudio(id);
        }
      }

      setAudioStates((prev) => ({ ...prev, [id]: 'loading' }));

      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: audioUrl },
          { shouldPlay: true },
        );

        soundRefs.current[id] = sound;

        sound.setOnPlaybackStatusUpdate((status) => {
          if (status?.didJustFinish) {
            stopSingleAudio(id);
          }
        });

        setAudioStates((prev) => ({ ...prev, [id]: 'playing' }));
      } catch (_) {
        await stopSingleAudio(id);
        setErrorMessage('Pronunciation audio is currently unavailable. Please try again later.');
      }
    },
    [audioStates, stopSingleAudio],
  );

  const handleStopAudio = useCallback(
    (id) => stopSingleAudio(id),
    [stopSingleAudio],
  );

  // ── Search logic ───────────────────────────────────────────────────────────

  const runSearch = useCallback(
    async (rawWord) => {
      const inputError = validateSearchTerm(rawWord);
      setValidationMessage(inputError);

      if (inputError) {
        setErrorMessage('');
        return;
      }

      Keyboard.dismiss();
      await stopAllAudio();
      setLoading(true);
      setErrorMessage('');

      const normalizedWord = normalizeSearchTerm(rawWord);

      try {
        const result = await fetchDictionaryEntry(normalizedWord);
        setEntries(result);
        setLastSearchedWord(normalizedWord);
        // Do NOT auto-clear — user uses the ✕ button when ready for a new word
        addToHistory(normalizedWord);
      } catch (error) {
        setEntries([]);
        setLastSearchedWord(normalizedWord);
        setErrorMessage(
          error?.message || 'Unable to search this word. Please try again.',
        );
      } finally {
        setLoading(false);
      }
    },
    [addToHistory, stopAllAudio],
  );

  // Trigger search when user taps a history word
  useEffect(() => {
    if (selectedHistoryWord?.word) {
      const selected = normalizeSearchTerm(selectedHistoryWord.word);
      if (selected) {
        runSearch(selected);
      }
    }
    // We explicitly only want to run this when the selectedHistoryWord object changes
    // (which happens when a user taps an item in the drawer).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedHistoryWord]);

  // ── Input handlers ─────────────────────────────────────────────────────────

  const handleInputChange = (value) => {
    setSearchTerm(value);
    // Clear the API error message the moment user starts typing a new word
    if (errorMessage) {
      setErrorMessage('');
    }
    // Re-run input validation live only if a message was already shown
    if (validationMessage) {
      setValidationMessage(validateSearchTerm(value));
    }
  };

  const handleClearInput = () => {
    setSearchTerm('');
    setValidationMessage('');
    setErrorMessage('');   // ← clear API error too so screen is fresh
    Keyboard.dismiss();
  };

  const handleSearchPress = () => runSearch(searchTerm);
  const handleRetry = () => runSearch(lastSearchedWord || searchTerm);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <View style={styles.screen}>
      {/* ── Search Panel ── */}
      <View style={styles.searchPanel}>
        <Text style={styles.appTitle}>Dictionary App</Text>
        <Text style={styles.label}>Search word</Text>
        <View style={styles.searchRow}>
          {/* Input wrapper — contains TextInput + ✕ clear button */}
          <View style={styles.inputWrapper}>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={handleInputChange}
              onSubmitEditing={handleSearchPress}
              placeholder="Enter an English word"
              placeholderTextColor="#829AB1"
              returnKeyType="search"
              style={[
                styles.input,
                searchTerm.length > 0 ? styles.inputWithClear : null,
              ]}
              value={searchTerm}
            />
            {searchTerm.length > 0 ? (
              <Pressable
                onPress={handleClearInput}
                style={styles.clearButton}
                accessibilityRole="button"
                accessibilityLabel="Clear search input"
                hitSlop={8}
              >
                <Ionicons name="close-circle" size={18} color="#829AB1" />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={handleSearchPress}
            style={({ pressed }) => [
              styles.searchButton,
              pressed ? styles.searchButtonPressed : null,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Search dictionary"
          >
            <Ionicons name="search" size={22} color="#FFFFFF" />
          </Pressable>
        </View>
        {validationMessage ? (
          <Text style={styles.validationText}>{validationMessage}</Text>
        ) : null}
      </View>

      {/* ── Body ── */}
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#1F6F8B" />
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

function WordDetails({
  audioStates,
  definitionCount,
  entries,
  onStopAudio,
  onToggleAudio,
  pronunciations,
  word,
}) {
  return (
    <View style={styles.details}>
      {/* ── Word header card ── */}
      <View style={styles.wordHeader}>
        <Text style={styles.wordEyebrow}>Lexical entry</Text>
        <Text 
          style={styles.word}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {word}
        </Text>

        {/* Meta pills */}
        <View style={styles.metaRow}>
          <Text style={styles.metaPill}>{entries.length} result set</Text>
          <Text style={styles.metaPill}>{definitionCount} definitions</Text>
        </View>

        {/* ── All pronunciations ── */}
        {pronunciations.length > 0 ? (
          <View style={styles.pronunciationSection}>
            <Text style={styles.pronunciationTitle}>PRONUNCIATIONS</Text>
            {pronunciations.map((pron) => {
              const state = audioStates[pron.id] || 'idle';
              const hasAudio = Boolean(pron.audio);
              const isActive =
                state === 'playing' || state === 'paused' || state === 'loading';
              const audioIcon = getAudioIcon(state);

              return (
                <View key={pron.id} style={styles.pronunciationRow}>
                  {/* Left side: dialect badge + IPA text */}
                  <View style={styles.pronunciationLeft}>
                    {pron.dialect ? (
                      <View
                        style={[
                          styles.dialectBadge,
                          pron.dialect === 'UK'
                            ? styles.dialectBadgeUK
                            : styles.dialectBadgeUS,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dialectBadgeText,
                            pron.dialect === 'UK'
                              ? styles.dialectBadgeTextUK
                              : styles.dialectBadgeTextUS,
                          ]}
                        >
                          {pron.dialect}
                        </Text>
                      </View>
                    ) : null}
                    <Text style={styles.phoneticText}>
                      {pron.text || '—'}
                    </Text>
                  </View>

                  {/* Right side: audio controls or no-audio badge */}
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
                            ? `Pause ${pron.dialect ?? ''} pronunciation ${pron.text}`
                            : `Play ${pron.dialect ?? ''} pronunciation ${pron.text}`
                        }
                      >
                        <Ionicons name={audioIcon} size={20} color="#FFFFFF" />
                      </Pressable>

                      {isActive ? (
                        <Pressable
                          onPress={() => onStopAudio(pron.id)}
                          style={({ pressed }) => [
                            styles.stopButton,
                            pressed ? styles.audioButtonPressed : null,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel={`Stop pronunciation ${pron.text}`}
                        >
                          <Ionicons name="stop" size={16} color="#FFFFFF" />
                        </Pressable>
                      ) : null}
                    </View>
                  ) : (
                    <View style={styles.noAudioBadge}>
                      <Ionicons
                        name="volume-mute-outline"
                        size={14}
                        color="#8DB7AD"
                      />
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
            <Text style={styles.stateText}>
              No definitions are available for this result.
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MeaningBlock
// ─────────────────────────────────────────────────────────────────────────────

function MeaningBlock({ meaning }) {
  const definitions = Array.isArray(meaning?.definitions)
    ? meaning.definitions
    : [];

  if (!meaning?.partOfSpeech && definitions.length === 0) {
    return null;
  }

  return (
    <View style={styles.meaningBlock}>
      {meaning?.partOfSpeech ? (
        <View style={styles.partHeader}>
          <Text style={styles.partOfSpeech}>{meaning.partOfSpeech}</Text>
          <Text style={styles.partCount}>{definitions.length}</Text>
        </View>
      ) : null}

      {/* Use the standalone DefinitionItem component */}
      {definitions.map((item, index) => (
        <DefinitionItem
          key={`${item?.definition || 'def'}-${index}`}
          definition={item}
          index={index}
        />
      ))}

      {/* Part-level synonyms */}
      {Array.isArray(meaning?.synonyms) && meaning.synonyms.length > 0 ? (
        <View style={styles.synonymRow}>
          <Text style={styles.synonymLabel}>Also: </Text>
          <Text style={styles.synonymText}>
            {meaning.synonyms.slice(0, 6).join(', ')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ErrorState
// ─────────────────────────────────────────────────────────────────────────────

function ErrorState({ message, onRetry }) {
  return (
    <View style={styles.centerState}>
      <View style={styles.errorIcon}>
        <Ionicons name="alert-circle-outline" size={34} color="#C2410C" />
      </View>
      <Text style={styles.errorTitle}>Search failed</Text>
      <Text style={styles.errorText}>{message}</Text>
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [
          styles.retryButton,
          pressed ? styles.retryButtonPressed : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Retry search"
      >
        <Ionicons name="refresh" size={18} color="#FFFFFF" />
        <Text style={styles.retryText}>Retry</Text>
      </Pressable>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// EmptyState
// ─────────────────────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <View style={styles.centerState}>
      <View style={styles.emptyMark}>
        <Ionicons name="library-outline" size={34} color="#1F6F8B" />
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

function getAudioIcon(audioState) {
  if (audioState === 'playing') return 'pause';
  if (audioState === 'loading') return 'hourglass-outline';
  return 'volume-medium-outline';
}

function countDefinitions(entries) {
  if (!Array.isArray(entries)) return 0;
  return entries.reduce((total, entry) => {
    const meanings = Array.isArray(entry?.meanings) ? entry.meanings : [];
    return (
      total +
      meanings.reduce((sub, meaning) => {
        const defs = Array.isArray(meaning?.definitions) ? meaning.definitions : [];
        return sub + defs.length;
      }, 0)
    );
  }, 0);
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#EEF4F2',
    flex: 1,
  },

  // Search panel
  searchPanel: {
    backgroundColor: '#173B3F',
    paddingBottom: 18,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  appTitle: {
    color: '#FCF8F0',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 14,
  },
  label: {
    color: '#CDE7E2',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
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
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: '#F8FBFA',
    borderColor: '#8DB7AD',
    borderRadius: 8,
    borderWidth: 1,
    color: '#173B3F',
    flex: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  inputWithClear: {
    // Extra right padding so text doesn't hide behind the ✕ button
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
    backgroundColor: '#C6653B',
    borderRadius: 8,
    height: 48,
    justifyContent: 'center',
    width: 52,
  },
  searchButtonPressed: {
    backgroundColor: '#A94F2C',
  },
  validationText: {
    color: '#FFD8C7',
    fontSize: 13,
    marginTop: 8,
  },

  // Body layout
  content: {
    padding: 18,
    paddingBottom: 34,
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
    color: '#64756F',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },

  // Word header
  details: {
    gap: 16,
  },
  wordHeader: {
    backgroundColor: '#FCF8F0',
    borderColor: '#D7C8AA',
    borderRadius: 12,
    borderWidth: 1,
    padding: 18,
  },
  wordEyebrow: {
    color: '#8B5E34',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  word: {
    color: '#173B3F',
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
    backgroundColor: '#E8E0CD',
    borderRadius: 8,
    color: '#5F4A2E',
    fontSize: 11,
    fontWeight: '800',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
    textTransform: 'uppercase',
  },

  // Pronunciations section
  pronunciationSection: {
    marginTop: 16,
    borderTopColor: '#E8DFC8',
    borderTopWidth: 1,
    paddingTop: 14,
    gap: 10,
  },
  pronunciationTitle: {
    color: '#8B5E34',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  pronunciationRow: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#D7C8AA',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  pronunciationLeft: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 10,
  },
  dialectBadge: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minWidth: 36,
    alignItems: 'center',
  },
  dialectBadgeUK: {
    backgroundColor: '#173B3F',
  },
  dialectBadgeUS: {
    backgroundColor: '#C6653B',
  },
  dialectBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dialectBadgeTextUK: {
    color: '#CDE7E2',
  },
  dialectBadgeTextUS: {
    color: '#FFFFFF',
  },
  phoneticText: {
    color: '#476B63',
    fontSize: 18,
    fontWeight: '600',
    flexShrink: 1,
  },
  audioControls: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  audioButton: {
    alignItems: 'center',
    backgroundColor: '#173B3F',
    borderRadius: 8,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  audioButtonPlaying: {
    backgroundColor: '#2B7A5B',
  },
  audioButtonPaused: {
    backgroundColor: '#7D5A3A',
  },
  audioButtonPressed: {
    opacity: 0.8,
  },
  stopButton: {
    alignItems: 'center',
    backgroundColor: '#C6653B',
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
    color: '#8DB7AD',
    fontSize: 12,
  },

  // Meaning block
  meaningBlock: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CADBD6',
    borderRadius: 10,
    borderWidth: 1,
    padding: 16,
  },
  partHeader: {
    alignItems: 'center',
    borderBottomColor: '#E5ECEA',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
  },
  partOfSpeech: {
    color: '#C6653B',
    fontSize: 16,
    fontStyle: 'italic',
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  partCount: {
    backgroundColor: '#EEF4F2',
    borderRadius: 8,
    color: '#476B63',
    fontSize: 12,
    fontWeight: '800',
    minWidth: 28,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 5,
    textAlign: 'center',
  },
  definitionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  definitionNumber: {
    alignItems: 'center',
    backgroundColor: '#173B3F',
    borderRadius: 6,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    height: 26,
    lineHeight: 26,
    textAlign: 'center',
    width: 26,
  },
  definitionTextBlock: {
    flex: 1,
  },
  definitionText: {
    color: '#263F3D',
    fontSize: 15,
    lineHeight: 23,
  },
  exampleText: {
    borderLeftColor: '#C6653B',
    borderLeftWidth: 3,
    color: '#64756F',
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 21,
    marginTop: 7,
    paddingLeft: 10,
  },
  synonymRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
  },
  synonymLabel: {
    color: '#8B5E34',
    fontSize: 13,
    fontWeight: '700',
  },
  synonymText: {
    color: '#476B63',
    fontSize: 13,
  },

  // Error state
  errorIcon: {
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 50,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  errorTitle: {
    color: '#102A43',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 14,
  },
  errorText: {
    color: '#52606D',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    textAlign: 'center',
  },
  retryButton: {
    alignItems: 'center',
    backgroundColor: '#173B3F',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginTop: 18,
    minHeight: 44,
    paddingHorizontal: 20,
  },
  retryButtonPressed: {
    backgroundColor: '#0E292C',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  // Empty state
  emptyTitle: {
    color: '#173B3F',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 12,
  },
  emptyMark: {
    alignItems: 'center',
    backgroundColor: '#DDEBE7',
    borderRadius: 50,
    height: 72,
    justifyContent: 'center',
    width: 72,
  },
});
