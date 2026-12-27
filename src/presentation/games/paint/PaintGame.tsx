import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { gameById } from '@/domain/games/catalog';
import type { DrawItem } from '@/domain/services/PicturesService';
import { sfx } from '@/platform/sfx';
import { voice } from '@/platform/voice';
import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { IconButton } from '../../components/IconButton';
import { PressableScale } from '../../components/PressableScale';
import { useResponsive } from '../../hooks/useResponsive';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { type Brush, DrawCanvas, DrawingSvg, type Tool } from '../engines/DrawCanvas';
import { Celebrate } from '../shell/Celebrate';
import { GameShell } from '../shell/GameShell';

export const PALETTE = [
  { name: 'Red', color: '#E53935' },
  { name: 'Orange', color: '#FB8C00' },
  { name: 'Yellow', color: '#FDD835' },
  { name: 'Green', color: '#43A047' },
  { name: 'Blue', color: '#1E88E5' },
  { name: 'Purple', color: '#8E24AA' },
  { name: 'Pink', color: '#EC407A' },
  { name: 'Brown', color: '#795548' },
  { name: 'Black', color: '#212121' },
];
const SIZES = [
  { name: 'Small', size: 6, dot: 10 },
  { name: 'Medium', size: 14, dot: 18 },
  { name: 'Big', size: 28, dot: 28 },
];
const BRUSHES: { brush: Brush | 'stamp'; emoji: string; name: string }[] = [
  { brush: 'pen', emoji: '🖍️', name: 'Crayon' },
  { brush: 'rainbow', emoji: '🌈', name: 'Rainbow' },
  { brush: 'sparkle', emoji: '✨', name: 'Sparkle' },
  { brush: 'eraser', emoji: '🧽', name: 'Eraser' },
  { brush: 'stamp', emoji: '🐶', name: 'Stickers' },
];
const STAMPS = ['🐶', '🐱', '🦁', '🐘', '🦋', '🌸', '⭐', '☀️', '🌈', '🚗', '🍎', '❤️'];

type Overlay = 'none' | 'confirmClear' | 'saved' | 'gallery';

/** Game 1: free drawing with colours, special brushes and stickers, saved to "My Pictures". */
export function PaintGame() {
  const t = useTheme();
  const { pictures, gameProgress } = useServices();
  const { pictures: saved } = useStore(pictures);
  const { isPhone } = useResponsive();
  const [items, setItems] = useState<DrawItem[]>([]);
  const [picId, setPicId] = useState<string | undefined>();
  const [canvas, setCanvas] = useState({ width: 0, height: 0 });
  const [tool, setTool] = useState<Tool>({ mode: 'brush', brush: 'pen', color: PALETTE[0].color, size: SIZES[1].size, stamp: STAMPS[0] });
  const [overlay, setOverlay] = useState<Overlay>('none');
  const [earned, setEarned] = useState(false);

  const pickColor = (name: string, color: string) => {
    sfx.tap();
    voice.say(`${name}!`);
    setTool((s) => ({ ...s, mode: 'brush', color, brush: s.brush === 'eraser' ? 'pen' : s.brush }));
  };
  const pickBrush = (b: Brush | 'stamp', name: string) => {
    sfx.tap();
    voice.say(name);
    setTool((s) => (b === 'stamp' ? { ...s, mode: 'stamp' } : { ...s, mode: 'brush', brush: b }));
  };
  const newPicture = () => {
    setItems([]);
    setPicId(undefined);
    setOverlay('none');
  };
  const save = async () => {
    if (!items.length) {
      voice.say('Draw something first!');
      return;
    }
    const id = await pictures.save({ id: picId, width: canvas.width, height: canvas.height, items });
    setPicId(id);
    const total = gameById('paint')?.totalStars ?? 10;
    setEarned(gameProgress.stars('paint') < total ? await gameProgress.complete('paint', id) : false);
    setOverlay('saved');
  };

  const swatch = 54;
  const toolBtn = 50;

  return (
    <GameShell
      title="Magic Paint"
      instruction="Pick a colour and draw with your finger!"
      right={<IconButton name="images" label="My Pictures" onPress={() => setOverlay('gallery')} size={52} color={t.colors.accents[5]} />}
      overlay={
        overlay === 'confirmClear' ? (
          <Confirm
            question="Start a new picture?"
            onYes={() => {
              sfx.pop();
              newPicture();
            }}
            onNo={() => setOverlay('none')}
          />
        ) : overlay === 'saved' ? (
          <Celebrate
            emoji="🖼️"
            title="Beautiful!"
            speak="Beautiful! Your picture is saved."
            earned={earned}
            nextLabel="Keep drawing"
            onNext={() => setOverlay('none')}
            onAgain={newPicture}
          />
        ) : overlay === 'gallery' ? (
          <Gallery
            onClose={() => setOverlay('none')}
            onOpen={(id) => {
              const p = saved.find((x) => x.id === id);
              if (!p) return;
              setItems(p.items);
              setPicId(p.id);
              setOverlay('none');
            }}
          />
        ) : null
      }
    >
      <View style={styles.wrap}>
        <View style={[styles.paper, { borderRadius: t.radius.lg, borderColor: t.colors.border }]}>
          <DrawCanvas items={items} onItems={setItems} tool={tool} onSize={setCanvas} />
        </View>

        {/* Actions + brush sizes */}
        <View style={styles.row}>
          <IconButton name="arrow-undo" label="Undo" size={toolBtn} onPress={() => (sfx.tap(), setItems((s) => s.slice(0, -1)))} />
          <IconButton name="trash" label="Clear" size={toolBtn} onPress={() => items.length && setOverlay('confirmClear')} />
          <IconButton name="save" label="Save" size={toolBtn} color={t.colors.accents[3]} onPress={() => void save()} />
          <View style={styles.spacer} />
          {SIZES.map((s) => {
            const on = tool.size === s.size;
            return (
              <PressableScale
                key={s.name}
                accessibilityRole="button"
                accessibilityLabel={`${s.name} brush`}
                accessibilityState={{ selected: on }}
                onPress={() => (sfx.tap(), voice.say(s.name), setTool((x) => ({ ...x, size: s.size })))}
                style={[styles.sizeBtn, { width: toolBtn, height: toolBtn, borderRadius: toolBtn / 2, backgroundColor: t.colors.surface }, on && { borderColor: t.colors.primary, borderWidth: 3 }]}
              >
                <View style={{ width: s.dot, height: s.dot, borderRadius: s.dot / 2, backgroundColor: tool.mode === 'brush' && tool.brush !== 'eraser' ? tool.color : t.colors.text }} />
              </PressableScale>
            );
          })}
        </View>

        {/* Brushes */}
        <View style={styles.row}>
          {BRUSHES.map((b) => {
            const on = b.brush === 'stamp' ? tool.mode === 'stamp' : tool.mode === 'brush' && tool.brush === b.brush;
            return (
              <PressableScale
                key={b.brush}
                accessibilityRole="button"
                accessibilityLabel={b.name}
                accessibilityState={{ selected: on }}
                onPress={() => pickBrush(b.brush, b.name)}
                style={[styles.brush, { borderRadius: t.radius.md, backgroundColor: on ? `${t.colors.primary}26` : t.colors.surface, borderColor: on ? t.colors.primary : 'transparent' }]}
              >
                <Text style={styles.brushEmoji}>{b.emoji}</Text>
              </PressableScale>
            );
          })}
        </View>

        {/* Colours or stickers */}
        {tool.mode === 'stamp' ? (
          <View style={[styles.wrapRow, { gap: 8 }]}>
            {STAMPS.map((e) => (
              <PressableScale
                key={e}
                accessibilityRole="button"
                accessibilityLabel={`Sticker ${e}`}
                onPress={() => (sfx.tap(), setTool((s) => ({ ...s, stamp: e })))}
                style={[styles.stamp, { borderRadius: t.radius.md, backgroundColor: tool.stamp === e ? `${t.colors.accents[2]}55` : t.colors.surface }]}
              >
                <Text style={styles.stampEmoji}>{e}</Text>
              </PressableScale>
            ))}
          </View>
        ) : (
          <View style={[styles.wrapRow, { gap: isPhone ? 10 : 12 }]}>
            {PALETTE.map((c) => {
              const on = tool.mode === 'brush' && tool.brush !== 'eraser' && tool.color === c.color;
              return (
                <PressableScale
                  key={c.name}
                  accessibilityRole="button"
                  accessibilityLabel={c.name}
                  accessibilityState={{ selected: on }}
                  onPress={() => pickColor(c.name, c.color)}
                  style={[
                    styles.swatch,
                    { width: swatch, height: swatch, borderRadius: swatch / 2, backgroundColor: c.color },
                    on && { borderColor: t.colors.text, borderWidth: 4, transform: [{ scale: 1.08 }] },
                  ]}
                >
                  {null}
                </PressableScale>
              );
            })}
          </View>
        )}
      </View>
    </GameShell>
  );
}

function Confirm({ question, onYes, onNo }: { question: string; onYes: () => void; onNo: () => void }) {
  const t = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, styles.dim]}>
      <View style={[styles.confirm, { backgroundColor: t.colors.surface, borderRadius: t.radius.xl }]}>
        <AppText variant="title" center>
          {question}
        </AppText>
        <View style={styles.confirmRow}>
          <PressableScale accessibilityRole="button" accessibilityLabel="Yes" onPress={onYes} style={[styles.bigChoice, { backgroundColor: '#43A04722', borderRadius: t.radius.lg }]}>
            <Text style={styles.bigEmoji}>✅</Text>
          </PressableScale>
          <PressableScale accessibilityRole="button" accessibilityLabel="No" onPress={onNo} style={[styles.bigChoice, { backgroundColor: '#E5393522', borderRadius: t.radius.lg }]}>
            <Text style={styles.bigEmoji}>❌</Text>
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

/** "My Pictures": saved drawings. Tap one to keep drawing on it. Deleting is for grown-ups (Parent zone, later). */
function Gallery({ onClose, onOpen }: { onClose: () => void; onOpen: (id: string) => void }) {
  const t = useTheme();
  const { pictures } = useServices();
  const { pictures: list } = useStore(pictures);
  const { contentWidth, isPhone } = useResponsive();
  const cols = isPhone ? 2 : 3;
  const gap = 12;
  const w = (Math.min(contentWidth, 900) - 32 - gap * (cols - 1)) / cols;

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.background }]}>
      <View style={styles.galleryBar}>
        <AppText variant="title">🖼️ My Pictures</AppText>
        <IconButton name="close" label="Close" onPress={onClose} size={52} />
      </View>
      {list.length ? (
        <ScrollView contentContainerStyle={[styles.wrapRow, { gap, padding: 16, justifyContent: 'flex-start' }]}>
          {list.map((p) => (
            <PressableScale
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel="Open picture"
              onPress={() => (sfx.tap(), onOpen(p.id))}
              style={[styles.thumb, { width: w, height: w * 0.8, borderRadius: t.radius.lg, borderColor: t.colors.border }]}
            >
              <DrawingSvg items={p.items} width="100%" height="100%" viewBox={`0 0 ${p.width || 1} ${p.height || 1}`} />
            </PressableScale>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.bigEmoji}>🎨</Text>
          <AppText variant="heading" center>
            No pictures yet
          </AppText>
          <AppText muted center>
            Draw something and tap 💾 to save it here.
          </AppText>
          <AppButton label="Start drawing" onPress={onClose} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: 12, gap: 10 },
  paper: { flex: 1, overflow: 'hidden', borderWidth: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  spacer: { flex: 1 },
  sizeBtn: { alignItems: 'center', justifyContent: 'center' },
  brush: { flex: 1, height: 54, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  brushEmoji: { fontSize: 26 },
  swatch: { borderWidth: 2, borderColor: 'rgba(0,0,0,0.12)' },
  stamp: { width: 50, height: 50, alignItems: 'center', justifyContent: 'center' },
  stampEmoji: { fontSize: 30 },
  dim: { backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  confirm: { padding: 24, gap: 20, alignItems: 'center', maxWidth: 400, width: '100%' },
  confirmRow: { flexDirection: 'row', gap: 20 },
  bigChoice: { width: 110, height: 96, alignItems: 'center', justifyContent: 'center' },
  bigEmoji: { fontSize: 52, lineHeight: 62 },
  galleryBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 48, paddingBottom: 8 },
  thumb: { overflow: 'hidden', backgroundColor: '#fff', borderWidth: 2 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
});
