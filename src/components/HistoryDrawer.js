import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';

export default function HistoryDrawer(props) {
  const { history, navigation, onSelectWord } = props;
  const hasHistory = Array.isArray(history) && history.length > 0;

  const handleSelect = (word) => {
    if (!word) {
      return;
    }

    onSelectWord(word);
    navigation.closeDrawer();
  };

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerMark}>
          <Ionicons name="bookmark-outline" size={24} color="#FCF8F0" />
        </View>
        <Text style={styles.title}>Word shelf</Text>
        <Text style={styles.subtitle}>Your successful searches stay here.</Text>
      </View>

      {!hasHistory ? (
        <View style={styles.emptyState}>
          <Ionicons name="file-tray-outline" size={30} color="#8DB7AD" />
          <Text style={styles.emptyText}>No words saved yet.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {history.map((word) => (
            <Pressable
              key={word}
              onPress={() => handleSelect(word)}
              style={({ pressed }) => [
                styles.item,
                pressed ? styles.itemPressed : null,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Search ${word}`}
            >
              <View style={styles.itemIcon}>
                <Ionicons name="text-outline" size={18} color="#173B3F" />
              </View>
              <Text style={styles.itemText}>{word}</Text>
              <Ionicons name="chevron-forward" size={18} color="#8DB7AD" />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EEF4F2',
  },
  header: {
    backgroundColor: '#173B3F',
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 18,
  },
  headerMark: {
    alignItems: 'center',
    backgroundColor: '#C6653B',
    borderRadius: 8,
    height: 46,
    justifyContent: 'center',
    marginBottom: 14,
    width: 46,
  },
  title: {
    color: '#FCF8F0',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: '#CDE7E2',
    fontSize: 14,
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 24,
    paddingTop: 42,
  },
  emptyText: {
    color: '#64756F',
    fontSize: 15,
    textAlign: 'center',
  },
  list: {
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  item: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#CADBD6',
    borderWidth: 1,
    borderRadius: 8,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
    minHeight: 54,
    paddingHorizontal: 12,
  },
  itemPressed: {
    backgroundColor: '#FCF8F0',
  },
  itemIcon: {
    alignItems: 'center',
    backgroundColor: '#DDEBE7',
    borderRadius: 8,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  itemText: {
    color: '#173B3F',
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    textTransform: 'capitalize',
  },
});
