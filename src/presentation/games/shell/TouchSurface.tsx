import type { ReactNode } from 'react';
import { type GestureResponderEvent, type LayoutChangeEvent, StyleSheet, View, type ViewStyle } from 'react-native';

import { activity } from '../../motion/activity';
import { webStyle } from '../../motion/webStyle';

export type Point = { x: number; y: number };

/**
 * A play area that tracks one finger (or the mouse) in its own coordinates.
 * - Only the first finger counts; extra touches (a resting palm) are ignored.
 * - Children never take the touch (they are drawn inside a pointerEvents="none" layer),
 *   so positions are always relative to this surface.
 * - On the web the page never scrolls or zooms while drawing (touch-action: none).
 * Uses React Native's own responder system: works on iOS, Android and the web.
 */
export function TouchSurface({
  onStart,
  onMove,
  onEnd,
  onLayout,
  style,
  children,
}: {
  onStart?: (p: Point) => void;
  onMove?: (p: Point) => void;
  onEnd?: () => void;
  onLayout?: (size: { width: number; height: number }) => void;
  style?: ViewStyle | ViewStyle[];
  children?: ReactNode;
}) {
  const point = (e: GestureResponderEvent): Point | null => {
    const n = e.nativeEvent;
    if (n.touches && n.touches.length > 1) return null; // a second finger or a palm
    return { x: n.locationX, y: n.locationY };
  };

  return (
    <View
      style={[styles.surface, style, webStyle({ touchAction: 'none', userSelect: 'none', overscrollBehavior: 'none', cursor: 'crosshair' })]}
      onLayout={(e: LayoutChangeEvent) => onLayout?.({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        activity.ping();
        const p = point(e);
        if (p) onStart?.(p);
      }}
      onResponderMove={(e) => {
        const p = point(e);
        if (p) onMove?.(p);
      }}
      onResponderRelease={() => onEnd?.()}
      onResponderTerminate={() => onEnd?.()}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ surface: { overflow: 'hidden' } });
