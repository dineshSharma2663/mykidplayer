import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

import { APP_CONFIG } from '@/config/app';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export type PinOutcome = 'ok' | 'wrong' | 'locked';

/**
 * 4-digit keypad. `onSubmit` decides if the PIN is right; on "wrong" the dots shake.
 * Works with the physical keyboard on the web too.
 */
export function PinPad({
  title,
  subtitle,
  onSubmit,
  footer,
  lockedSeconds = 0,
}: {
  title: string;
  subtitle?: string;
  onSubmit: (pin: string) => Promise<PinOutcome>;
  footer?: ReactNode;
  lockedSeconds?: number;
}) {
  const t = useTheme();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [shake] = useState(() => new Animated.Value(0));
  const [lockLeft, setLockLeft] = useState(lockedSeconds);
  const [lockProp, setLockProp] = useState(lockedSeconds);
  if (lockProp !== lockedSeconds) {
    setLockProp(lockedSeconds);
    setLockLeft(lockedSeconds);
  }

  useEffect(() => {
    if (lockLeft <= 0) return;
    const id = setTimeout(() => setLockLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [lockLeft]);

  const submit = (full: string) => {
    setBusy(true);
    onSubmit(full).then((r) => {
      setBusy(false);
      if (r === 'ok') return;
      setPin('');
      if (r === 'locked') {
        setLockLeft(APP_CONFIG.pinLockoutSeconds);
        setMessage('Too many tries. Please wait.');
      } else setMessage('That PIN is not right. Try again.');
      Animated.sequence(
        [10, -10, 8, -8, 0].map((v) => Animated.timing(shake, { toValue: v, duration: 60, useNativeDriver: Platform.OS !== 'web' })),
      ).start();
    });
  };

  const press = (d: string) => {
    if (busy || lockLeft > 0 || pin.length >= APP_CONFIG.pinLength) return;
    setMessage(null);
    const next = pin + d;
    setPin(next);
    if (next.length === APP_CONFIG.pinLength) submit(next);
  };
  const back = () => !busy && setPin((p) => p.slice(0, -1));

  // Physical keyboard support on the web.
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    keyHandler.current = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
    };
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'];
  return (
    <View style={styles.wrap}>
      <View style={[styles.lock, { backgroundColor: `${t.colors.primary}22` }]}>
        <Ionicons name="lock-closed" size={30} color={t.colors.primary} />
      </View>
      <AppText variant="title" center>
        {title}
      </AppText>
      {subtitle ? (
        <AppText muted center>
          {subtitle}
        </AppText>
      ) : null}
      <Animated.View style={[styles.dots, { transform: [{ translateX: shake }] }]}>
        {Array.from({ length: APP_CONFIG.pinLength }, (_, i) => (
          <View
            key={i}
            style={[styles.dot, { borderColor: t.colors.accents[i % t.colors.accents.length], backgroundColor: i < pin.length ? t.colors.accents[i % t.colors.accents.length] : 'transparent' }]}
          />
        ))}
      </Animated.View>
      <AppText variant="caption" color={t.colors.danger} center style={styles.msg}>
        {lockLeft > 0 ? `Try again in ${lockLeft}s` : (message ?? ' ')}
      </AppText>
      <View style={styles.grid}>
        {keys.map((k, i) =>
          k === '' ? (
            <View key={i} style={styles.key} />
          ) : (
            <Pressable
              key={i}
              onPress={() => (k === '<' ? back() : press(k))}
              accessibilityRole="button"
              accessibilityLabel={k === '<' ? 'Delete' : k}
              style={({ pressed }) => [styles.key, { backgroundColor: pressed ? `${t.colors.primary}33` : t.colors.surface, borderRadius: 40 }]}
            >
              {k === '<' ? <Ionicons name="backspace-outline" size={26} color={t.colors.text} /> : <AppText variant="title">{k}</AppText>}
            </Pressable>
          ),
        )}
      </View>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6, padding: 24, width: '100%', maxWidth: 380, alignSelf: 'center' },
  lock: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  dots: { flexDirection: 'row', gap: 16, marginTop: 14 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 3 },
  msg: { minHeight: 20, marginTop: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: 276, gap: 12, justifyContent: 'center', marginTop: 4 },
  key: { width: 80, height: 64, alignItems: 'center', justifyContent: 'center' },
});
