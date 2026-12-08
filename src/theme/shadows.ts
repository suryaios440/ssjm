import type { ViewStyle } from 'react-native';

export const shadows: Record<'none' | 'subtle' | 'card', ViewStyle> = {
  none: {},
  subtle: { boxShadow: `0px 2px 5px rgba(48, 39, 25, 0.04)` },
  card: { boxShadow: `0px 9px 22px rgba(48, 39, 25, 0.05)` },
};
