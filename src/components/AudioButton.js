import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function AudioButton({
  audioState,
  label,
  onStop,
  onToggle,
}) {
  const isActive = audioState === 'playing' || audioState === 'paused' || audioState === 'loading';
  const icon = getAudioIcon(audioState);
  const actionLabel = audioState === 'playing' ? `Pause ${label}` : `Play ${label}`;

  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={onToggle}
        style={({ pressed }) => [
          styles.audioButton,
          audioState === 'playing' ? styles.audioButtonPlaying : null,
          audioState === 'paused' ? styles.audioButtonPaused : null,
          pressed ? styles.audioButtonPressed : null,
        ]}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
      >
        <Ionicons name={icon} size={20} color="#FFFFFF" />
      </Pressable>
      <Text style={styles.label}>{label}</Text>
      {isActive ? (
        <Pressable
          onPress={onStop}
          style={({ pressed }) => [
            styles.stopButton,
            pressed ? styles.audioButtonPressed : null,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Stop ${label}`}
        >
          <Ionicons name="stop" size={16} color="#FFFFFF" />
        </Pressable>
      ) : null}
    </View>
  );
}

function getAudioIcon(audioState) {
  if (audioState === 'playing') {
    return 'pause';
  }

  if (audioState === 'loading') {
    return 'hourglass-outline';
  }

  return 'volume-medium-outline';
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    backgroundColor: '#F8FBFA',
    borderColor: '#D7C8AA',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  audioButton: {
    alignItems: 'center',
    backgroundColor: '#173B3F',
    borderRadius: 8,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  audioButtonPlaying: {
    backgroundColor: '#2B7A5B',
  },
  audioButtonPaused: {
    backgroundColor: '#7D5A3A',
  },
  audioButtonPressed: {
    opacity: 0.82,
  },
  label: {
    color: '#476B63',
    fontSize: 13,
    fontWeight: '800',
  },
  stopButton: {
    alignItems: 'center',
    backgroundColor: '#C6653B',
    borderRadius: 8,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
});
