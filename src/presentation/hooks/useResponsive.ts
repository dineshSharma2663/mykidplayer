import { useWindowDimensions } from 'react-native';

export const MAX_CONTENT_WIDTH = 1200;

/** Phone-first breakpoints and grid sizing. */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const contentWidth = Math.min(width, MAX_CONTENT_WIDTH);
  const isPhone = width < 600;
  const isTablet = width >= 600 && width < 1024;
  const isDesktop = width >= 1024;
  const columns = isPhone ? 2 : isTablet ? 3 : 4;
  const gutter = isPhone ? 16 : 24;
  return { width, height, contentWidth, isPhone, isTablet, isDesktop, columns, gutter, landscape: width > height };
}
