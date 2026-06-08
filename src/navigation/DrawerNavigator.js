import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';

import MainContainer from './MainContainer';
import HistoryDrawer from '../components/HistoryDrawer';
import { useTheme } from '../theme/ThemeContext';

const Drawer = createDrawerNavigator();

/**
 * DrawerNavigator
 *
 * The drawer is used exclusively for the search History panel (swipe from left
 * or tap the hamburger in the DictionaryScreen header).
 *
 * Navigation between Home and Settings is handled by the bottom tab bar
 * inside MainContainer — no separate Settings drawer screen needed.
 *
 * Props:
 *   - history              : string[]  — previously searched words
 *   - addToHistory         : function  — called on successful search
 *   - selectedHistoryWord  : object    — { word, timestamp } set when user taps history item
 *   - onSelectWord         : function  — called when user taps a history word
 */
export default function DrawerNavigator({
  addToHistory,
  history,
  onSelectWord,
  selectedHistoryWord,
}) {
  const { theme } = useTheme();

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
        // The DictionaryScreen renders its own custom header (with hamburger +
        // app title), so we hide the default navigation header.
        headerShown: false,
        drawerType: 'front',
        // Minimal drawer style tokens — the actual styling lives in HistoryDrawer.
        drawerStyle: { backgroundColor: theme.drawerBg },
      }}
    >
      <Drawer.Screen name="Main">
        {(props) => (
          <MainContainer
            {...props}
            addToHistory={addToHistory}
            selectedHistoryWord={selectedHistoryWord}
            history={history}
          />
        )}
      </Drawer.Screen>
    </Drawer.Navigator>
  );
}
