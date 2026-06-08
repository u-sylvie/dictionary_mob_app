import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export default function DefinitionItem({ definition, index }) {
  const { theme } = useTheme();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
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

const createStyles = (theme) => StyleSheet.create({
  definitionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  definitionNumber: {
    alignItems: 'center',
    backgroundColor: theme.primary,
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
    color: theme.text,
    fontSize: 16,
    lineHeight: 23,
  },
  exampleText: {
    borderLeftColor: theme.primary,
    borderLeftWidth: 3,
    color: theme.textSecondary,
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 22,
    marginTop: 7,
    paddingLeft: 10,
  },
});
