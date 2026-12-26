import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useServices } from '@/di/ContainerProvider';
import type { Video } from '@/domain/entities/Video';
import { AppText } from '../components/AppText';
import { EmptyState } from '../components/EmptyState';
import { IconButton } from '../components/IconButton';
import { ScreenBackground } from '../components/ScreenBackground';
import { ShortCard } from '../components/ShortCard';
import { MAX_CONTENT_WIDTH, useResponsive } from '../hooks/useResponsive';
import { useStore } from '../hooks/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { openVideo } from './HomeScreen';

const GAP = 12;

/** Every Short as tall cards (like a product list). Tapping one opens the swipeable player on it. */
export function ShortsListScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, gutter, isPhone, isTablet } = useResponsive();
  const { library } = useServices();
  const { shorts } = useStore(library);

  const columns = isPhone ? 2 : isTablet ? 4 : 6;
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH) - gutter * 2;
  const cardWidth = Math.floor((contentWidth - GAP * (columns - 1)) / columns);

  const renderItem = useCallback(({ item }: { item: Video }) => <ShortCard video={item} width={cardWidth} onPress={openVideo} />, [cardWidth]);

  const header = (
    <View style={styles.head}>
      <IconButton name="arrow-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={[styles.badge, { backgroundColor: `${t.colors.accents[1]}26` }]}>
        <AppText variant="title">⚡</AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="title">Shorts</AppText>
        <AppText muted>{shorts.length} to watch</AppText>
      </View>
    </View>
  );

  return (
    <ScreenBackground>
      <FlatList
        key={columns} // numColumns cannot change on a live list
        data={shorts}
        keyExtractor={(v) => v.id}
        numColumns={columns}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState emoji="⚡" title="No Shorts yet" message="A grown-up can add Shorts in the Parent Zone." />}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{
          gap: GAP,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 40,
          paddingHorizontal: gutter,
          width: '100%',
          maxWidth: MAX_CONTENT_WIDTH,
          alignSelf: 'center',
        }}
        initialNumToRender={columns * 4}
        windowSize={5}
        removeClippedSubviews
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  badge: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
