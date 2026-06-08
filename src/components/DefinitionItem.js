import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function DefinitionItem({ definition, index }) {
  return (
    <View style={styles.definitionRow}>
      <Text style={styles.definitionNumber}>{index + 1}</Text>
      <View style={styles.definitionTextBlock}>
        <Text style={styles.definitionText}>
          {definition?.definition || 'Definition is unavailable.'}
        </Text>
        {definition?.example ? <Text style={styles.exampleText}>{definition.example}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  definitionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  definitionNumber: {
    alignItems: 'center',
    backgroundColor: '#173B3F',
    borderRadius: 8,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    height: 26,
    lineHeight: 26,
    textAlign: 'center',
    width: 30,
  },
  definitionTextBlock: {
    flex: 1,
  },
  definitionText: {
    color: '#263F3D',
    fontSize: 16,
    lineHeight: 23,
  },
  exampleText: {
    borderLeftColor: '#C6653B',
    borderLeftWidth: 3,
    color: '#64756F',
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
    marginTop: 7,
    paddingLeft: 10,
  },
});
