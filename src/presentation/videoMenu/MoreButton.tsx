import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';

import type { Video } from '@/domain/entities/Video';
import { useTheme } from '../theme/ThemeProvider';
import { videoMenu } from './videoMenu';

/**
 * The "⋮" button. `onImage` puts it on a dark circle so it shows on any thumbnail.
 * It sits inside a card: its own press does not open the video.
 */
export function MoreButton({ video, onImage, size = 32 }: { video: Video; onImage?: boolean; size?: number }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => videoMenu.open(video)}
      accessibilityRole="button"
      accessibilityLabel={`More options for ${video.title}`}
      hitSlop={8}
      style={({ pressed }) => [
        styles.btn,
        { width: size, height: size, borderRadius: size / 2 },
        onImage ? styles.onImage : null,
        pressed ? { opacity: 0.6 } : null,
      ]}
    >
      <Ionicons name="ellipsis-vertical" size={size * 0.55} color={onImage ? '#fff' : t.colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { alignItems: 'center', justifyContent: 'center' },
  onImage: { backgroundColor: 'rgba(0,0,0,0.5)' },
});
