import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function EmptyState() {
  return (
    <View style={styles.centerState}>
      <View style={styles.emptyMark}>
        <Ionicons name="library-outline" size={34} color="#1F6F8B" />
      </View>
      <Text style={styles.emptyTitle}>Ready for a word</Text>
      <Text style={styles.stateText}>Search an English word to reveal definitions, examples, and audio.</Text>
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
  emptyMark: {
    alignItems: 'center',
    backgroundColor: '#DDEBE7',
    borderRadius: 8,
    height: 62,
    justifyContent: 'center',
    width: 62,
  },
  emptyTitle: {
    color: '#173B3F',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 10,
  },
  stateText: {
    color: '#64756F',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },
});
