import { StyleSheet, View } from 'react-native';

import type { Video } from '@/domain/entities/Video';
import { useResponsive } from '../hooks/useResponsive';
import { ShortCard } from './ShortCard';
import { VideoCard } from './VideoCard';

/** Responsive grid: 2 columns on phones, more on bigger screens. Shorts get narrower tiles. */
export function VideoGrid({ videos, onPress }: { videos: Video[]; onPress: (v: Video) => void }) {
  const { contentWidth, columns, gutter } = useResponsive();
  const gap = 14;
  const regular = videos.filter((v) => v.kind === 'video');
  const shorts = videos.filter((v) => v.kind === 'short');
  const cardW = (contentWidth - gutter * 2 - gap * (columns - 1)) / columns;
  const shortCols = columns + 1;
  const shortW = (contentWidth - gutter * 2 - gap * (shortCols - 1)) / shortCols;

  return (
    <View style={{ paddingHorizontal: gutter, gap: 20 }}>
      {regular.length ? (
        <View style={[styles.wrap, { gap }]}>
          {regular.map((v) => (
            <VideoCard key={v.id} video={v} width={cardW} onPress={onPress} />
          ))}
        </View>
      ) : null}
      {shorts.length ? (
        <View style={[styles.wrap, { gap }]}>
          {shorts.map((v) => (
            <ShortCard key={v.id} video={v} width={shortW} onPress={onPress} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { flexDirection: 'row', flexWrap: 'wrap' } });
