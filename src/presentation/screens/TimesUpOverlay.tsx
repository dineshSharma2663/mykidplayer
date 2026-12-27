import { usePathname } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { APP_CONFIG } from '@/config/app';
import { useServices } from '@/di/ContainerProvider';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { PinPad } from '../components/PinPad';
import { useStore } from '../hooks/useStore';
import { useTheme } from '../theme/ThemeProvider';

/** Covers the app when today's screen time (videos and games) is used up. A parent can add time with the PIN. */
export function TimesUpOverlay() {
  const t = useTheme();
  const pathname = usePathname();
  const { screenTime, parentAuth } = useServices();
  const { timesUp, warning, remainingSec } = useStore(screenTime);
  const [step, setStep] = useState<'rest' | 'pin' | 'extend'>('rest');
  const verify = useCallback((pin: string) => parentAuth.verify(pin), [parentAuth]);

  if (pathname.startsWith('/parent')) return null;

  if (!timesUp) {
    const watching = pathname.startsWith('/watch') || (pathname.startsWith('/short') && pathname !== '/shorts-all');
    const playing = pathname.startsWith('/game/');
    if (!warning || !(watching || playing)) return null;
    return (
      <View pointerEvents="none" style={styles.warnWrap}>
        <View style={[styles.warn, { backgroundColor: t.colors.accents[1], borderRadius: t.radius.pill }]}>
          <AppText variant="label" color="#fff">
            ⏰ {Math.ceil(remainingSec / 60)} minutes of {pathname.startsWith('/game/') ? 'playing' : 'watching'} left today
          </AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: t.colors.background }]} accessibilityViewIsModal>
      <ScrollView contentContainerStyle={styles.center}>
        {step === 'rest' ? (
          <View style={styles.rest}>
            <AppText style={styles.emoji}>🌙🧸</AppText>
            <AppText variant="display" center>
              Time’s up for today!
            </AppText>
            <AppText muted center>
              Great job today! Now it’s time to play with toys, read a book or rest. See you tomorrow!
            </AppText>
            <AppButton label="Grown-up: add more time" icon="lock-closed" kind="soft" onPress={() => setStep('pin')} />
          </View>
        ) : step === 'pin' ? (
          <View>
            <PinPad
              title="Grown-ups only"
              subtitle="Enter the parent PIN to add time"
              onSubmit={async (pin) => {
                const r = await verify(pin);
                if (r === 'ok') setStep('extend');
                return r;
              }}
              lockedSeconds={parentAuth.secondsLocked()}
              footer={<AppButton label="Back" kind="ghost" compact onPress={() => setStep('rest')} />}
            />
          </View>
        ) : (
          <View style={styles.rest}>
            <AppText variant="title" center>
              How much extra time?
            </AppText>
            <View style={styles.row}>
              {APP_CONFIG.extendOptionsMinutes.map((m) => (
                <AppButton
                  key={m}
                  label={`+${m} min`}
                  onPress={async () => {
                    await screenTime.addBonus(m);
                    setStep('rest');
                  }}
                />
              ))}
            </View>
            <AppButton label="No, we’re done" kind="ghost" onPress={() => setStep('rest')} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  rest: { alignItems: 'center', gap: 14, maxWidth: 440, alignSelf: 'center' },
  emoji: { fontSize: 72, lineHeight: 86 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' },
  warnWrap: { position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center' },
  warn: { paddingHorizontal: 16, paddingVertical: 8 },
});
