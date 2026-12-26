import { Ionicons } from '@expo/vector-icons';
import type { ReactElement } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

/** A titled horizontal row of cards. */
export function Rail<T>({
  title,
  emoji,
  color,
  data,
  renderItem,
  keyOf,
  onSeeAll,
  gutter,
}: {
  title: string;
  emoji?: string;
  color?: string;
  data: T[];
  renderItem: (item: T) => ReactElement;
  keyOf: (item: T) => string;
  onSeeAll?: () => void;
  gutter: number;
}) {
  const t = useTheme();
  if (!data.length) return null;
  return (
    <View style={styles.wrap}>
      <View style={[styles.head, { paddingHorizontal: gutter }]}>
        {emoji ? (
          <View style={[styles.emoji, { backgroundColor: `${color ?? t.colors.primary}26` }]}>
            <AppText>{emoji}</AppText>
          </View>
        ) : null}
        <AppText variant="heading" style={styles.title} numberOfLines={1}>
          {title}
        </AppText>
        {onSeeAll ? (
          <Pressable onPress={onSeeAll} accessibilityRole="button" accessibilityLabel={`See all ${title}`} style={styles.more} hitSlop={10}>
            <AppText variant="label" color={color ?? t.colors.primary}>
              See all
            </AppText>
            <Ionicons name="chevron-forward" size={16} color={color ?? t.colors.primary} />
          </Pressable>
        ) : null}
      </View>
      <FlatList
        horizontal
        data={data}
        keyExtractor={keyOf}
        renderItem={({ item }) => renderItem(item)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: gutter, gap: 14, paddingBottom: 16, paddingTop: 4 }}
        initialNumToRender={4}
        windowSize={3}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  emoji: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
