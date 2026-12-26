import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useServices } from '@/di/ContainerProvider';
import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useResponsive } from '../../hooks/useResponsive';
import { useStore } from '../../hooks/useStore';
import { useTheme } from '../../theme/ThemeProvider';
import { ParentPage } from './ParentPage';

const ACTIONS: { href: Href; icon: keyof typeof Ionicons.glyphMap; title: string; text: string }[] = [
  { href: '/parent/add', icon: 'add-circle', title: 'Add a video or Short', text: 'Paste a YouTube link' },
  { href: '/parent/videos', icon: 'eye-off', title: 'Hide or show videos', text: 'Choose what children see' },
  { href: '/parent/screen-time', icon: 'time', title: 'Screen time', text: 'Daily limit and extra time' },
  { href: '/parent/sheet', icon: 'document-text', title: 'Video sheet', text: 'Download or import the Excel file' },
  { href: '/parent/pin', icon: 'key', title: 'Change PIN', text: 'Pick a new parent PIN' },
];

export function ParentHomeScreen() {
  const t = useTheme();
  const { isPhone } = useResponsive();
  const { library, screenTime, parentAuth } = useServices();
  const { all, visible } = useStore(library);
  const time = useStore(screenTime);

  return (
    <ParentPage title="Parent Zone">
      <View style={[styles.stats, { backgroundColor: t.colors.surface, borderRadius: t.radius.lg }]}>
        <Stat label="Showing" value={String(visible.length)} color={t.colors.accents[3]} />
        <Stat label="Hidden" value={String(all.filter((v) => v.hidden).length)} color={t.colors.accents[0]} />
        <Stat label="Min left today" value={String(Math.ceil(time.remainingSec / 60))} color={t.colors.accents[4]} />
      </View>
      <View style={styles.grid}>
        {ACTIONS.map((a, i) => {
          const c = t.colors.accents[i % t.colors.accents.length];
          return (
            <PressableScale
              key={a.title}
              onPress={() => router.push(a.href)}
              accessibilityRole="button"
              accessibilityLabel={a.title}
              style={[styles.action, { width: isPhone ? '100%' : '48%', backgroundColor: t.colors.surface, borderRadius: t.radius.lg, borderColor: t.colors.border }]}
            >
              <View style={[styles.icon, { backgroundColor: `${c}26` }]}>
                <Ionicons name={a.icon} size={26} color={c} />
              </View>
              <View style={styles.flex}>
                <AppText variant="label">{a.title}</AppText>
                <AppText variant="caption" muted>
                  {a.text}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={20} color={t.colors.textMuted} />
            </PressableScale>
          );
        })}
      </View>
      <AppButton
        label="Lock and leave"
        icon="lock-closed"
        kind="soft"
        onPress={() => {
          parentAuth.lock();
          router.replace('/settings');
        }}
      />
    </ParentPage>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="title" color={color}>
        {value}
      </AppText>
      <AppText variant="caption" muted center>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', padding: 14 },
  stat: { flex: 1, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  action: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderWidth: 1 },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
