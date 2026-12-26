import { StyleSheet, View } from 'react-native';

import { AppText } from './AppText';

export function EmptyState({ emoji, title, message }: { emoji: string; title: string; message?: string }) {
  return (
    <View style={styles.wrap}>
      <AppText style={styles.emoji}>{emoji}</AppText>
      <AppText variant="heading" center>
        {title}
      </AppText>
      {message ? (
        <AppText muted center>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 6 },
  emoji: { fontSize: 56, lineHeight: 66 },
});
