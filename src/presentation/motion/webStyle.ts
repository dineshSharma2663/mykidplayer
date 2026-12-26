import { Platform } from 'react-native';

/** Web-only CSS properties (animations etc.) that React Native's types don't include. */
export const webStyle = (style: Record<string, unknown>): any => (Platform.OS === 'web' ? style : {});
