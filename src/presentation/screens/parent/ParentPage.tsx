import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '../../components/AppText';
import { Centered } from '../../components/Centered';
import { IconButton } from '../../components/IconButton';
import { ScreenBackground } from '../../components/ScreenBackground';
import { useResponsive } from '../../hooks/useResponsive';

/** Common frame for Parent Zone pages: back button, title, centred content. */
export function ParentPage({ title, children, scroll = true }: { title: string; children: ReactNode; scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/parent'));
  const head = (
    <View style={styles.head}>
      <IconButton name="arrow-back" label="Back" onPress={back} />
      <AppText variant="title" style={styles.flex} numberOfLines={1}>
        {title}
      </AppText>
    </View>
  );
  return (
    <ScreenBackground>
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 60 }}>
          <Centered max={760} style={{ paddingHorizontal: gutter, gap: 16 }}>
            {head}
            {children}
          </Centered>
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingTop: insets.top + 12 }}>
          <Centered max={760} style={{ paddingHorizontal: gutter, gap: 12, flex: 1 }}>
            {head}
            {children}
          </Centered>
        </View>
      )}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({ head: { flexDirection: 'row', alignItems: 'center', gap: 12 }, flex: { flex: 1 } });
