import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useServices } from '@/di/ContainerProvider';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { Centered } from '../components/Centered';
import { PressableScale } from '../components/PressableScale';
import { ScreenBackground } from '../components/ScreenBackground';
import { SwitchRow } from '../components/SwitchRow';
import { VoiceCard } from '../components/VoiceCard';
import { useResponsive } from '../hooks/useResponsive';
import { useStore } from '../hooks/useStore';
import { useTheme } from '../theme/ThemeProvider';
import { THEMES } from '../theme/themes';

/** Open to children: look and feel only. Everything else is in the Parent Zone. */
export function SettingsScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { gutter, isPhone } = useResponsive();
  const { settings, screenTime } = useServices();
  const s = useStore(settings);
  const time = useStore(screenTime);
  const left = Math.ceil(time.remainingSec / 60);
  const total = time.limitMin + Math.round(time.bonusSec / 60);

  return (
    <ScreenBackground>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 120 }}>
        <Centered max={720} style={{ paddingHorizontal: gutter, gap: 16 }}>
          <AppText variant="title">Settings</AppText>

          <Card title="Pick a theme" emoji="🎨">
            <View style={styles.themes}>
              {THEMES.map((th) => {
                const selected = th.id === s.themeId;
                const pal = s.darkMode ? th.dark : th.light;
                return (
                  <PressableScale
                    key={th.id}
                    onPress={() => void settings.update({ themeId: th.id })}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${th.name} theme`}
                    style={[styles.theme, { width: isPhone ? '47%' : '23%', borderRadius: t.radius.lg, borderColor: selected ? t.colors.primary : 'transparent' }]}
                  >
                    <LinearGradient colors={pal.hero as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.swatch, { borderRadius: t.radius.md }]}>
                      <AppText style={styles.themeEmoji}>{th.emoji}</AppText>
                    </LinearGradient>
                    <View style={styles.themeName}>
                      <AppText variant="label">{th.name}</AppText>
                      {selected ? <Ionicons name="checkmark-circle" size={20} color={t.colors.primary} /> : null}
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          </Card>

          <Card title="Look and feel" emoji="✨">
            <SwitchRow label="Dark mode" hint="Softer colours for the evening" value={s.darkMode} onChange={(v) => void settings.update({ darkMode: v })} />
            <SwitchRow label="Calm mode" hint="Stops moving clouds, balloons and stars" value={s.calmMode} onChange={(v) => void settings.update({ calmMode: v })} />
          </Card>

          <VoiceCard />

          <Card title="Watch time today" emoji="⏰">
            <View style={[styles.meter, { backgroundColor: t.colors.surfaceAlt, borderRadius: t.radius.pill }]}>
              <View style={{ width: `${total ? Math.min(100, (left / total) * 100) : 0}%`, height: '100%', backgroundColor: t.colors.accents[3], borderRadius: t.radius.pill }} />
            </View>
            <AppText muted>
              {left} of {total} minutes left
            </AppText>
          </Card>

          <Card title="For grown-ups" emoji="🔒">
            <AppText muted>Add videos, hide videos, change watch time, download or import the video sheet.</AppText>
            <AppButton label="Open Parent Zone" icon="lock-closed" onPress={() => router.push('/parent')} />
          </Card>
        </Centered>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  themes: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  theme: { borderWidth: 3, padding: 6 },
  swatch: { height: 72, alignItems: 'center', justifyContent: 'center' },
  themeEmoji: { fontSize: 30, lineHeight: 38 },
  themeName: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 6 },
  meter: { height: 16, overflow: 'hidden' },
});
