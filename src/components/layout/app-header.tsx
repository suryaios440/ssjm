import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import type { ReactNode } from 'react';

import { Colors, Spacing, Typography } from '@/theme';

type AppHeaderProps = ViewProps & { title: string; subtitle?: string; accessory?: ReactNode };

export function AppHeader({ title, subtitle, accessory, style, ...props }: AppHeaderProps) {
  return (
    <View style={[styles.container, style]} {...props}>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {accessory}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md },
  copy: { flexShrink: 1, gap: Spacing.xs },
  title: { color: Colors.text, fontSize: Typography.sizeXl, fontWeight: '700' },
  subtitle: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
});
