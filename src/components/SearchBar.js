import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SearchBar({
  onChangeText,
  onSubmit,
  validationMessage,
  value,
}) {
  return (
    <View style={styles.searchPanel}>
      <Text style={styles.appTitle}>Dictionary App</Text>
      <Text style={styles.label}>Search word</Text>
      <View style={styles.searchRow}>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          onChangeText={onChangeText}
          onSubmitEditing={onSubmit}
          placeholder="Enter an English word"
          placeholderTextColor="#7E9B94"
          returnKeyType="search"
          style={styles.input}
          value={value}
        />
        <Pressable
          onPress={onSubmit}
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
      {validationMessage ? <Text style={styles.validationText}>{validationMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  searchPanel: {
    backgroundColor: '#173B3F',
    paddingBottom: 18,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  appTitle: {
    color: '#FCF8F0',
    fontSize: 25,
    fontWeight: '900',
    marginBottom: 14,
  },
  label: {
    color: '#CDE7E2',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  searchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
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
});
