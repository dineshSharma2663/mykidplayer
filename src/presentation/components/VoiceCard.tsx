import { Ionicons } from '@expo/vector-icons';
import { useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { type Accent, voice } from '@/platform/voice';
import { useStore } from '../hooks/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { AppButton } from './AppButton';
import { AppText } from './AppText';
import { Card } from './Card';
import { PressableScale } from './PressableScale';

const OPTIONS: { id: Accent; flag: string; label: string; hello: string }[] = [
  { id: 'us', flag: '🇺🇸', label: 'American English', hello: "Hi friend! I'm your Rainbow Play helper. Let's play and learn together!" },
  { id: 'in', flag: '🇮🇳', label: 'Indian English', hello: "Hello friend! I'm your Rainbow Play helper. Let's play and learn together!" },
];

/** Pick the accent of the voice that talks in the games, and hear it. */
export function VoiceCard() {
  const t = useTheme();
  const { settings } = useServices();
  const { voiceAccent } = useStore(settings);
  const current = useSyncExternalStore(voice.subscribe, voice.current, voice.current);
  const opt = OPTIONS.find((o) => o.id === voiceAccent) ?? OPTIONS[0];

  const pick = async (o: (typeof OPTIONS)[number]) => {
    await settings.update({ voiceAccent: o.id });
    voice.setAccent(o.id);
    voice.say(o.hello);
  };

  return (
    <Card title="Game voice" emoji="🗣️">
      <View style={styles.row}>
        {OPTIONS.map((o) => {
          const on = o.id === voiceAccent;
          return (
            <PressableScale
              key={o.id}
              onPress={() => void pick(o)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={o.label}
              style={[styles.option, { borderRadius: t.radius.lg, borderColor: on ? t.colors.primary : t.colors.border, backgroundColor: on ? `${t.colors.primary}14` : t.colors.surface }]}
            >
              <AppText style={styles.flag}>{o.flag}</AppText>
              <AppText variant="label" center>
                {o.label}
              </AppText>
              {on ? <Ionicons name="checkmark-circle" size={20} color={t.colors.primary} /> : null}
            </PressableScale>
          );
        })}
      </View>
      <AppText muted>
        {current
          ? current.exact
            ? `Voice: ${current.name}`
            : `This device has no Indian English voice yet, so ${current.name} is used. You can add one in the device's speech settings.`
          : 'Looking for the nicest voice on this device…'}
      </AppText>
      <AppButton label="Hear it" icon="volume-high" kind="soft" onPress={() => voice.say(opt.hello)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  option: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 8, borderWidth: 3 },
  flag: { fontSize: 32, lineHeight: 40 },
});
