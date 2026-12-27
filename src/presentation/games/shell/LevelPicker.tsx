import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { sfx } from '@/platform/sfx';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useResponsive } from '../../hooks/useResponsive';
import { useTheme } from '../../theme/ThemeProvider';

export interface PickerItem {
  key: string;
  /** Big face of the tile: a letter, number or emoji. */
  face: string;
  /** Spoken / screen-reader name. */
  label: string;
  done: boolean;
}

/** A grid of big tiles to choose a level (letter, number, shape…). Finished ones show a ⭐. */
export function LevelPicker({ items, onPick, heading }: { items: PickerItem[]; onPick: (index: number) => void; heading?: string }) {
  const t = useTheme();
  const { contentWidth, isPhone } = useResponsive();
  const cols = isPhone ? 4 : 6;
  const gap = 12;
  const pad = 16;
  const size = Math.min(120, (contentWidth - pad * 2 - gap * (cols - 1)) / cols);

  return (
    <ScrollView contentContainerStyle={{ padding: pad, gap: 14, alignItems: 'center' }}>
      {heading ? (
        <AppText variant="title" center>
          {heading}
        </AppText>
      ) : null}
      <View style={[styles.grid, { gap, width: cols * size + gap * (cols - 1) }]}>
        {items.map((it, i) => {
          const color = t.colors.accents[i % t.colors.accents.length];
          return (
            <PressableScale
              key={it.key}
              accessibilityRole="button"
              accessibilityLabel={`${it.label}${it.done ? ', done' : ''}`}
              onPress={() => {
                sfx.tap();
                onPick(i);
              }}
              style={[styles.tile, { width: size, height: size, borderRadius: t.radius.lg, backgroundColor: `${color}26`, borderColor: `${color}66` }]}
            >
              <Text style={[styles.face, { fontFamily: t.fonts.heavy, color: t.colors.text, fontSize: size * 0.48 }]}>{it.face}</Text>
              {it.done ? <Text style={styles.star}>⭐</Text> : null}
            </PressableScale>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  face: { textAlign: 'center' },
  star: { position: 'absolute', top: 4, right: 6, fontSize: 16 },
});
