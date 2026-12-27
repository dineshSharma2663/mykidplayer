import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCanPlayGames } from '../hooks/useIsTouchDevice';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

const ICONS: Record<string, { on: keyof typeof Ionicons.glyphMap; off: keyof typeof Ionicons.glyphMap; label: string }> = {
  index: { on: 'home', off: 'home-outline', label: 'Home' },
  play: { on: 'game-controller', off: 'game-controller-outline', label: 'Play' },
  shorts: { on: 'flash', off: 'flash-outline', label: 'Shorts' },
  search: { on: 'search', off: 'search-outline', label: 'Search' },
  settings: { on: 'color-palette', off: 'color-palette-outline', label: 'Settings' },
};

/** Big, colourful tab bar: each tab has its own rainbow colour. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // No Play tab where games are not allowed (see GAMES_TOUCH_ONLY).
  const canPlay = useCanPlayGames();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8), backgroundColor: t.colors.surface, borderTopColor: t.colors.border }]}>
      <View style={styles.inner}>
        {state.routes.map((route, i) => {
          const meta = ICONS[route.name];
          if (!meta || (route.name === 'play' && !canPlay)) return null;
          const focused = state.index === i;
          const color = t.colors.accents[(i * 2) % t.colors.accents.length];
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={meta.label}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              style={styles.tab}
            >
              <View style={[styles.pill, { backgroundColor: focused ? `${color}2E` : 'transparent', borderRadius: t.radius.pill }]}>
                <Ionicons name={focused ? meta.on : meta.off} size={26} color={focused ? color : t.colors.textMuted} />
              </View>
              <AppText variant="caption" color={focused ? color : t.colors.textMuted} style={{ fontFamily: t.fonts.bold }}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: 1, paddingTop: 6 },
  inner: { flexDirection: 'row', maxWidth: 560, width: '100%', alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', gap: 2, minHeight: 56 },
  pill: { paddingHorizontal: 18, paddingVertical: 4 },
});
