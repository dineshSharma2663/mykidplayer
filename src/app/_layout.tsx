import { Baloo2_500Medium, Baloo2_600SemiBold, Baloo2_700Bold, Baloo2_800ExtraBold, useFonts } from '@expo-google-fonts/baloo-2';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ContainerProvider, useServices } from '@/di/ContainerProvider';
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
  const { screenTime } = useServices();
  const visible = usePageVisible();

  // Save watch time when the page is hidden; re-check the day when it comes back.
  useEffect(() => {
    if (visible) screenTime.refresh();
    else void screenTime.flush();
  }, [visible, screenTime]);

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
