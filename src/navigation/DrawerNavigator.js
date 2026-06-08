import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';

import DictionaryScreen from '../screens/DictionaryScreen';
import HistoryDrawer from '../components/HistoryDrawer';

const Drawer = createDrawerNavigator();

/**
 * DrawerNavigator
 *
 * Encapsulates the app's drawer-based navigation structure.
 * Props:
 *   - history          : string[]  — list of previously searched words
 *   - addToHistory     : function  — called with a word string when a search succeeds
 *   - selectedHistoryWord : string — word chosen from history drawer (triggers re-search)
 *   - onSelectWord     : function  — called when user taps a history word in the drawer
 */
export default function DrawerNavigator({
  addToHistory,
  history,
  onSelectWord,
  selectedHistoryWord,
}) {
  return (
    <Drawer.Navigator
      drawerContent={(props) => (
        <HistoryDrawer
          {...props}
          history={history}
          onSelectWord={onSelectWord}
        />
      )}
      screenOptions={{
        headerTitle: 'LexiTech Dictionary',
        headerTintColor: '#102A43',
        headerStyle: { backgroundColor: '#FFFFFF' },
        drawerType: 'front',
      }}
    >
      <Drawer.Screen name="Dictionary">
        {(props) => (
          <DictionaryScreen
            {...props}
            addToHistory={addToHistory}
            selectedHistoryWord={selectedHistoryWord}
          />
        )}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}
