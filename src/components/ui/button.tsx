import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';
import { useState } from 'react';

import { Colors, Radius, Spacing, Typography } from '@/theme';
import { componentTokens } from '@/theme/components';
import { shadows } from '@/theme/shadows';

type ButtonProps = Omit<PressableProps, 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline';
  fullWidth?: boolean;
  loading?: boolean;
};

export function Button({ title, variant = 'primary', fullWidth, loading = false, disabled, ...props }: ButtonProps) {
  const [hovered, setHovered] = useState(false);
  const primary = variant === 'primary';
  const secondary = variant === 'secondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: loading }}
      disabled={disabled || loading}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primary,
        secondary && styles.secondary,
        variant === 'outline' && styles.outline,
        fullWidth && styles.fullWidth,
        disabled && !loading && styles.disabled,
        loading && styles.loading,
        hovered && !disabled && !loading && styles.hovered,
        pressed && !disabled && !loading && styles.pressed,
      ]}
      {...props}>
      <View style={styles.content}>
        {loading ? <ActivityIndicator size="small" color={primary ? Colors.surface : Colors.accent} style={styles.spinner} /> : null}
        <Text style={[styles.label, !primary && styles.secondaryLabel]}>{title}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: componentTokens.buttonMinHeight, paddingHorizontal: Spacing.lg, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  content: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  spinner: { position: 'absolute', left: 0, width: 20, height: 20 },
  primary: { backgroundColor: Colors.accent, ...shadows.subtle },
  secondary: { backgroundColor: Colors.subtleSurface },
  outline: { backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  fullWidth: { alignSelf: 'stretch' },
  disabled: { opacity: 0.55 },
  loading: { opacity: 1 },
  pressed: { opacity: 0.82 },
  hovered: { opacity: 0.92, transform: [{ translateY: -1 }] },
  label: { color: Colors.surface, fontSize: Typography.sizeMd, fontWeight: '600' },
  secondaryLabel: { color: Colors.text },
});
