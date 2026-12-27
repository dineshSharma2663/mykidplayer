import { Baloo2_500Medium, Baloo2_600SemiBold, Baloo2_700Bold, Baloo2_800ExtraBold, useFonts } from '@expo-google-fonts/baloo-2';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ContainerProvider, useServices } from '@/di/ContainerProvider';
import { voice } from '@/platform/voice';
import { useStore } from '@/presentation/hooks/useStore';
import { usePageVisible } from '@/presentation/hooks/useMotion';
import { activity } from '@/presentation/motion/activity';
import { TimesUpOverlay } from '@/presentation/screens/TimesUpOverlay';
import { ThemeProvider, useTheme } from '@/presentation/theme/ThemeProvider';
import { VideoMenuHost } from '@/presentation/videoMenu/VideoMenuHost';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Baloo2_500Medium, Baloo2_600SemiBold, Baloo2_700Bold, Baloo2_800ExtraBold });
  return (
    <SafeAreaProvider>
      <ContainerProvider>
        <ThemeProvider>{fontsLoaded ? <App /> : null}</ThemeProvider>
      </ContainerProvider>
    </SafeAreaProvider>
  );
}

function App() {
  const t = useTheme();
  const { screenTime, settings, daily } = useServices();
  const { voiceAccent } = useStore(settings);
  const visible = usePageVisible();

  // The games voice follows the accent picked in Settings.
  useEffect(() => voice.setAccent(voiceAccent), [voiceAccent]);

  // Save watch time when the page is hidden; re-check the day when it comes back.
  useEffect(() => {
    if (visible) {
      screenTime.refresh();
      daily.refresh();
    }
    else void screenTime.flush();
  }, [visible, screenTime, daily]);

  return (
    // Any touch counts as activity, so resting animations wake up (the web also listens on window).
    <View style={{ flex: 1, backgroundColor: t.colors.background }} onTouchStart={activity.ping}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }} />
      <VideoMenuHost />
      <TimesUpOverlay />
    </View>
  );
}
