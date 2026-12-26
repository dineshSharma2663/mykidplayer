import { Stack } from 'expo-router';

import { ParentGate } from '@/presentation/screens/parent/ParentGate';
import { useTheme } from '@/presentation/theme/ThemeProvider';

/** Everything under /parent needs the PIN. */
export default function ParentLayout() {
  const t = useTheme();
  return (
    <ParentGate>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }} />
    </ParentGate>
  );
}
