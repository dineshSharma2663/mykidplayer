import { memo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { webStyle } from './webStyle';

/*
 * Decorative moving objects. On the web they use CSS animations (handled by the
 * browser's compositor, no JavaScript per frame), only transform/opacity, and they
 * pause whenever `running` is false. Native apps show them still for now.
 */

type Anim = 'bob' | 'drift' | 'sway' | 'twinkle';

interface Item {
  emoji: string;
  top: `${number}%`;
  left: `${number}%`;
  size: number;
  anim: Anim;
  seconds: number;
  delay: number;
}

const ITEMS: Item[] = [
  { emoji: '☁️', top: '8%', left: '4%', size: 42, anim: 'drift', seconds: 26, delay: 0 },
  { emoji: '⭐', top: '14%', left: '78%', size: 26, anim: 'twinkle', seconds: 4, delay: 0.6 },
  { emoji: '🎈', top: '46%', left: '86%', size: 34, anim: 'bob', seconds: 7, delay: 0.3 },
  { emoji: '🦋', top: '60%', left: '8%', size: 28, anim: 'sway', seconds: 9, delay: 1.2 },
  { emoji: '☁️', top: '30%', left: '58%', size: 30, anim: 'drift', seconds: 34, delay: 4 },
  { emoji: '✨', top: '72%', left: '64%', size: 22, anim: 'twinkle', seconds: 5, delay: 2 },
  { emoji: '🪁', top: '20%', left: '36%', size: 30, anim: 'sway', seconds: 11, delay: 0.8 },
  { emoji: '🎵', top: '78%', left: '28%', size: 22, anim: 'bob', seconds: 6, delay: 1.6 },
];

function FloatingObjectsBase({ running, enabled }: { running: boolean; enabled: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
      {ITEMS.map((it, i) => (
        <Text
          key={i}
          style={[
            styles.item,
            { top: it.top, left: it.left, fontSize: it.size },
            enabled && Platform.OS === 'web' ? styles[it.anim] : null,
            enabled &&
              webStyle({
                animationDuration: `${it.seconds}s`,
                animationDelay: `${it.delay}s`,
                animationPlayState: running ? 'running' : 'paused',
              }),
          ]}
        >
          {it.emoji}
        </Text>
      ))}
    </View>
  );
}

export const FloatingObjects = memo(FloatingObjectsBase);

const loop = { animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out', willChange: 'transform' };

// Keyframes must be declared in StyleSheet.create for react-native-web.
const styles = StyleSheet.create({
  item: { position: 'absolute', opacity: 0.9 },
  bob: webStyle({
    ...loop,
    animationDirection: 'alternate',
    animationKeyframes: [{ '0%': { transform: 'translateY(0px)' }, '100%': { transform: 'translateY(-18px)' } }],
  }),
  drift: webStyle({
    ...loop,
    animationDirection: 'alternate',
    animationTimingFunction: 'linear',
    animationKeyframes: [{ '0%': { transform: 'translateX(0px)' }, '100%': { transform: 'translateX(120px)' } }],
  }),
  sway: webStyle({
    ...loop,
    animationDirection: 'alternate',
    animationKeyframes: [
      { '0%': { transform: 'translate(0px,0px) rotate(-8deg)' }, '100%': { transform: 'translate(24px,-14px) rotate(8deg)' } },
    ],
  }),
  twinkle: webStyle({
    ...loop,
    animationDirection: 'alternate',
    animationKeyframes: [{ '0%': { transform: 'scale(0.8)', opacity: 0.4 }, '100%': { transform: 'scale(1.15)', opacity: 1 } }],
  }),
});
