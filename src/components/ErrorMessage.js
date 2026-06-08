import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ErrorMessage({ message, onRetry }) {
  return (
    <View style={styles.centerState}>
      <Ionicons name="alert-circle-outline" size={34} color="#C2410C" />
      <Text style={styles.errorTitle}>Search failed</Text>
      <Text style={styles.errorText}>{message}</Text>
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [styles.retryButton, pressed ? styles.retryButtonPressed : null]}
        accessibilityRole="button"
        accessibilityLabel="Retry search"
      >
        <Ionicons name="refresh" size={18} color="#FFFFFF" />
        <Text style={styles.retryText}>Retry</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centerState: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    color: '#173B3F',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 10,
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
    paddingHorizontal: 18,
  },
  retryButtonPressed: {
    backgroundColor: '#0E292C',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
