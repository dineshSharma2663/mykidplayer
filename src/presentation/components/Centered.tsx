import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { MAX_CONTENT_WIDTH } from '../hooks/useResponsive';

/** Keeps content readable on wide screens. */
export function Centered({ children, style, max = MAX_CONTENT_WIDTH }: { children: ReactNode; style?: StyleProp<ViewStyle>; max?: number }) {
  return <View style={[{ width: '100%', maxWidth: max, alignSelf: 'center' }, style]}>{children}</View>;
}
