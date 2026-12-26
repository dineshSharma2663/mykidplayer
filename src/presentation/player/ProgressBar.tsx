import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

/** Thick, finger-friendly progress bar. Tap or drag to jump. */
export function ProgressBar({ value, max, color, onSeek }: { value: number; max: number; color: string; onSeek: (sec: number) => void }) {
  const width = useRef(1);
  const [drag, setDrag] = useState<number | null>(null);
  const ratio = max > 0 ? Math.min(1, Math.max(0, (drag ?? value) / max)) : 0;

  const at = (e: GestureResponderEvent) => Math.min(1, Math.max(0, e.nativeEvent.locationX / width.current)) * max;

  return (
    <View
      style={styles.hit}
      onLayout={(e) => (width.current = e.nativeEvent.layout.width || 1)}
      onStartShouldSetResponder={() => max > 0}
      onMoveShouldSetResponder={() => max > 0}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => setDrag(at(e))}
      onResponderMove={(e) => setDrag(at(e))}
      onResponderRelease={(e) => {
        onSeek(at(e));
        setDrag(null);
      }}
      onResponderTerminate={() => setDrag(null)}
      accessibilityRole="adjustable"
      accessibilityLabel="Video position"
    >
      <View style={styles.track} pointerEvents="none">
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: color }]} />
      </View>
      <View pointerEvents="none" style={[styles.knob, { left: `${ratio * 100}%`, borderColor: color, transform: [{ scale: drag != null ? 1.3 : 1 }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  hit: { flex: 1, height: 32, justifyContent: 'center' },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  fill: { height: 6 },
  knob: { position: 'absolute', width: 18, height: 18, marginLeft: -9, borderRadius: 9, backgroundColor: '#fff', borderWidth: 3 },
});
