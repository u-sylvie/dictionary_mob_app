import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import DefinitionItem from './DefinitionItem';

export default function MeaningCard({ meaning }) {
  const definitions = Array.isArray(meaning?.definitions) ? meaning.definitions : [];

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

      {definitions.map((item, index) => (
        <DefinitionItem
          key={`${item?.definition || 'definition'}-${index}`}
          definition={item}
          index={index}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  meaningBlock: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CADBD6',
    borderRadius: 8,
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
});
