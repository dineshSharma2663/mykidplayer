import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useServices } from '@/di/ContainerProvider';
import { AppText } from '../components/AppText';
import { Centered } from '../components/Centered';
import { EmptyState } from '../components/EmptyState';
import { ScreenBackground } from '../components/ScreenBackground';
import { TopicChip } from '../components/TopicChip';
import { VideoGrid } from '../components/VideoGrid';
import { useResponsive } from '../hooks/useResponsive';
import { useStore } from '../hooks/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { openVideo } from './HomeScreen';

export function SearchScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();
  const { library, recentSearches } = useServices();
  const lib = useStore(library);
  const { items: recent } = useStore(recentSearches);
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);

  // Re-run on every render: cheap for a few hundred videos and always current.
  const results = library.search(deferred);

  const remember = () => void recentSearches.remember(query);

  return (
    <ScreenBackground>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 120 }}>
        <Centered style={{ gap: 16 }}>
          <View style={{ paddingHorizontal: gutter }}>
            <View style={[styles.box, { backgroundColor: t.colors.surface, borderRadius: t.radius.pill, borderColor: t.colors.primary }]}>
              <Ionicons name="search" size={22} color={t.colors.primary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={remember}
                placeholder="Search songs, stories, animals…"
                placeholderTextColor={t.colors.textMuted}
                autoFocus
                returnKeyType="search"
                accessibilityLabel="Search"
                style={[styles.input, { color: t.colors.text, fontFamily: t.fonts.semibold }]}
              />
              {query ? (
                <Pressable onPress={() => setQuery('')} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}>
                  <Ionicons name="close-circle" size={22} color={t.colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {deferred.trim().length < 2 ? (
            <View style={{ paddingHorizontal: gutter, gap: 12 }}>
              {recent.length ? (
                <>
                  <AppText variant="heading">Recent</AppText>
                  <View style={styles.wrap}>
                    {recent.map((r) => (
                      <Pressable key={r} onPress={() => setQuery(r)} style={[styles.recent, { backgroundColor: t.colors.surface, borderRadius: t.radius.pill }]}>
                        <Ionicons name="time-outline" size={16} color={t.colors.textMuted} />
                        <AppText variant="label">{r}</AppText>
                      </Pressable>
                    ))}
                  </View>
                </>
              ) : null}
              <AppText variant="heading">Explore</AppText>
              <View style={styles.wrap}>
                {lib.topics.map((tp) => (
                  <TopicChip key={tp.name} topic={tp.name} onPress={() => router.push(`/topic/${encodeURIComponent(tp.name)}`)} />
                ))}
              </View>
            </View>
          ) : results.length ? (
            <>
              <AppText muted style={{ paddingHorizontal: gutter }}>
                {results.length} found
              </AppText>
              <VideoGrid
                videos={results}
                onPress={(v) => {
                  remember();
                  openVideo(v);
                }}
              />
            </>
          ) : (
            <EmptyState emoji="🔍" title="Nothing found" message="Try another word, like “song” or “animals”." />
          )}
        </Centered>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, height: 58, borderWidth: 2 },
  input: { flex: 1, fontSize: 18, height: '100%', outlineStyle: 'none' } as object,
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8 },
});
