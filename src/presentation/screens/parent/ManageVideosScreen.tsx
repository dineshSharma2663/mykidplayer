import { Image } from 'expo-image';
import { memo, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import type { Video } from '@/domain/entities/Video';
import { thumbnailUrl } from '@/domain/logic/youtubeUrl';
import { AppText } from '../../components/AppText';
import { TopicChip } from '../../components/TopicChip';
import { AppButton } from '../../components/AppButton';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { ParentPage } from './ParentPage';

type Filter = 'all' | 'shown' | 'hidden' | 'video' | 'short' | 'added';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'shown', label: 'Shown' },
  { id: 'hidden', label: 'Hidden' },
  { id: 'video', label: 'Videos' },
  { id: 'short', label: 'Shorts' },
  { id: 'added', label: 'Added by you' },
];

export function ManageVideosScreen() {
  const t = useTheme();
  const { library } = useServices();
  const { all } = useStore(library);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [topic, setTopic] = useState<string | null>(null);

  const topics = useMemo(() => Array.from(new Set(all.map((v) => v.topic))).sort(), [all]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (v) =>
        (filter === 'all' ||
          (filter === 'shown' && !v.hidden) ||
          (filter === 'hidden' && v.hidden) ||
          (filter === 'video' && v.kind === 'video') ||
          (filter === 'short' && v.kind === 'short') ||
          (filter === 'added' && v.source === 'parent')) &&
        (!topic || v.topic === topic) &&
        (!q || v.title.toLowerCase().includes(q) || v.channel.toLowerCase().includes(q)),
    );
  }, [all, query, filter, topic]);

  return (
    <ParentPage title="Hide or show" scroll={false}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Find by title or channel"
        placeholderTextColor={t.colors.textMuted}
        accessibilityLabel="Find videos"
        style={[styles.input, { color: t.colors.text, borderColor: t.colors.border, backgroundColor: t.colors.surface, fontFamily: t.fonts.regular, borderRadius: t.radius.pill }]}
      />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {FILTERS.map((f) => (
            <AppButton key={f.id} label={f.label} compact kind={filter === f.id ? 'primary' : 'soft'} onPress={() => setFilter(f.id)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { marginTop: 8 }]}>
          {topics.map((name) => (
            <TopicChip key={name} topic={name} selected={topic === name} onPress={() => setTopic(topic === name ? null : name)} />
          ))}
        </ScrollView>
      </View>
      <AppText variant="caption" muted>
        {list.length} videos · switch off to hide from children
      </AppText>
      <FlatList
        data={list}
        keyExtractor={(v) => v.id}
        renderItem={({ item }) => <Row video={item} onToggle={(shown) => void library.setHidden(item.id, !shown)} />}
        contentContainerStyle={{ gap: 8, paddingBottom: 40 }}
        initialNumToRender={12}
        windowSize={7}
      />
    </ParentPage>
  );
}

const Row = memo(function Row({ video, onToggle }: { video: Video; onToggle: (shown: boolean) => void }) {
  const t = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: t.colors.surface, borderRadius: t.radius.md, opacity: video.hidden ? 0.6 : 1 }]}>
      <Image source={{ uri: thumbnailUrl(video.id, 'mq') }} style={[styles.thumb, { borderRadius: t.radius.sm }]} contentFit="cover" recyclingKey={video.id} />
      <View style={styles.flex}>
        <AppText variant="label" numberOfLines={2}>
          {video.title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {video.kind === 'short' ? 'Short' : 'Video'} · {video.channel}
          {!video.embeddable ? ' · can’t play outside YouTube' : ''}
        </AppText>
      </View>
      <Switch
        value={!video.hidden}
        onValueChange={onToggle}
        accessibilityLabel={`${video.hidden ? 'Show' : 'Hide'} ${video.title}`}
        trackColor={{ true: t.colors.success, false: t.colors.border }}
        thumbColor="#fff"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  input: { borderWidth: 2, paddingHorizontal: 18, height: 50, fontSize: 16, outlineStyle: 'none' } as object,
  chips: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 14 },
  thumb: { width: 96, aspectRatio: 16 / 9 },
  flex: { flex: 1 },
});
