import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { numberName } from '@/domain/games/content/traceContent';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useResponsive } from '../../hooks/useResponsive';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * Tap each thing once and the voice counts: "One… two… three!". Tapped things get a
 * number badge and can't be counted twice. Calls onDone when all are counted.
 */
export function TapToCount({ count, emoji, word, onDone }: { count: number; emoji: string; word: string; onDone: () => void }) {
  const t = useTheme();
  const { contentWidth, isPhone } = useResponsive();
  const [order, setOrder] = useState<number[]>([]);
  const cols = count <= 4 ? count : count <= 6 ? 3 : isPhone ? 4 : 5;
  const gap = 14;
  const size = Math.min(110, (Math.min(contentWidth, 700) - 32 - gap * (cols - 1)) / cols);

  const tap = (i: number) => {
    if (order.includes(i)) return;
    const next = [...order, i];
    setOrder(next);
    sfx.pop();
    if (next.length === count) {
      voice.say(`${numberName(count)}! ${numberName(count)} ${word}!`);
      setTimeout(onDone, 900);
    } else {
      voice.say(numberName(next.length));
    }
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="title" center>
        Tap and count the {word}!
      </AppText>
      <View style={[styles.grid, { gap, width: cols * size + gap * (cols - 1) }]}>
        {Array.from({ length: count }, (_, i) => {
          const n = order.indexOf(i);
          const counted = n >= 0;
          return (
            <PressableScale
              key={i}
              accessibilityRole="button"
              accessibilityLabel={counted ? `Counted ${n + 1}` : `Count ${word}`}
              onPress={() => tap(i)}
              style={[
                styles.item,
                { width: size, height: size, borderRadius: t.radius.lg, backgroundColor: counted ? `${t.colors.accents[3]}33` : t.colors.surface },
                counted && { borderColor: t.colors.accents[3], borderWidth: 3 },
              ]}
            >
              <Text style={{ fontSize: size * 0.55, opacity: counted ? 0.55 : 1 }}>{emoji}</Text>
              {counted ? (
                <View style={[styles.badge, { backgroundColor: t.colors.accents[3] }]}>
                  <Text style={[styles.badgeText, { fontFamily: t.fonts.heavy }]}>{n + 1}</Text>
                </View>
              ) : null}
            </PressableScale>
          );
        })}
      </View>
      <AppText variant="display" center color={t.colors.primary}>
        {order.length}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  item: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -6, right: -6, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 16 },
});
