import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export default function LoadingSpinner() {
  return (
    <View style={styles.centerState}>
      <ActivityIndicator size="large" color="#C6653B" />
      <Text style={styles.stateText}>Searching dictionary...</Text>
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
  stateText: {
    color: '#64756F',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },
});
