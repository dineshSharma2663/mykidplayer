import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { webStyle } from '../motion/webStyle';

// On the web the squish is a CSS transition: the browser animates it, no JavaScript per frame.
const transition = webStyle({ transitionProperty: 'transform', transitionDuration: '140ms', transitionTimingFunction: 'ease-out' });

/** Pressable that gently squishes while touched. */
export function PressableScale({
  children,
  style,
  scaleTo = 0.95,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        rest.onPressOut?.(e);
      }}
      style={[style, transition, pressed ? { transform: [{ scale: scaleTo }] } : null]}
    >
      {children}
    </Pressable>
  );
}
