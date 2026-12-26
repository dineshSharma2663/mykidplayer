import { StyleSheet, Text, View } from 'react-native';

import type { YouTubeFrameProps } from './types';

/**
 * Android/iOS version, to be built with react-native-youtube-iframe (same props,
 * same PlayerHandle), so the screens and controls stay unchanged.
 */
export function YouTubeFrame(_props: YouTubeFrameProps) {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>The player for the Android and iOS apps comes in the app phase.</Text>
    </View>
  );
}

const FILL = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

const styles = StyleSheet.create({
  box: { ...FILL, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { color: '#fff', textAlign: 'center' },
});
