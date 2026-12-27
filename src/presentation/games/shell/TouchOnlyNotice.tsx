import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AppButton } from '../../components/AppButton';
import { AppText } from '../../components/AppText';
import { ScreenBackground } from '../../components/ScreenBackground';

/** Shown if a game link is opened on a computer with a mouse: games are for phones and tablets. */
export function TouchOnlyNotice() {
  return (
    <ScreenBackground>
      <View style={styles.center}>
        <Text style={styles.emoji}>📱✨</Text>
        <AppText variant="title" center>
          Games are made for phones and tablets
        </AppText>
        <AppText muted center>
          Open Rainbow Play on a phone or tablet to trace, draw and play with your fingers.
        </AppText>
        <AppButton label="Back to videos" icon="home" onPress={() => router.replace('/')} />
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, maxWidth: 480, alignSelf: 'center' },
  emoji: { fontSize: 64, lineHeight: 76 },
});
