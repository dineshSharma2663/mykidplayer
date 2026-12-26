import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Video } from '@/domain/entities/Video';
import { thumbnailUrl } from '@/domain/logic/youtubeUrl';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { MoreButton } from '../videoMenu/MoreButton';
import { PressableScale } from './PressableScale';

/**
 * Vertical card. Uses the standard 4:3 thumbnail cropped to 9:16: for a Short the
 * picture sits in the middle of that image, so the crop shows exactly the Short.
 */
function ShortCardBase({ video, width, onPress }: { video: Video; width: number; onPress: (v: Video) => void }) {
  const t = useTheme();
  // The ⋮ button sits beside the card, not inside it (a button inside a button is not allowed on the web).
  return (
    <View style={{ width }}>
      <PressableScale
        onPress={() => onPress(video)}
        accessibilityRole="button"
        accessibilityLabel={`Play Short ${video.title}`}
        style={[styles.card, { width, borderRadius: t.radius.lg, shadowColor: t.colors.shadow }]}
      >
        <Image
          source={{ uri: thumbnailUrl(video.id, 'hq') }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={180}
          recyclingKey={video.id}
        />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.75)']} style={styles.shade} />
        <View style={styles.play}>
          <Ionicons name="play" size={16} color="#fff" />
        </View>
        <AppText variant="label" color="#fff" numberOfLines={2} style={styles.title}>
          {video.title.replace(/#\S+/g, '').trim()}
        </AppText>
      </PressableScale>
      <View style={styles.more}>
        <MoreButton video={video} onImage />
      </View>
    </View>
  );
}

export const ShortCard = memo(ShortCardBase);

const styles = StyleSheet.create({
  card: {
    aspectRatio: 9 / 16,
    overflow: 'hidden',
    backgroundColor: '#0003',
    shadowOpacity: 1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  play: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { position: 'absolute', left: 10, right: 10, bottom: 10 },
  more: { position: 'absolute', top: 8, right: 8 },
});
