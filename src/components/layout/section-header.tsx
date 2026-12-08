import { StyleSheet, Text, View, type ViewProps } from 'react-native';
import type { ReactNode } from 'react';

import { Colors, Spacing, Typography } from '@/theme';

type SectionHeaderProps = ViewProps & { title: string; description?: string; accessory?: ReactNode };

export function SectionHeader({ title, description, accessory, style, ...props }: SectionHeaderProps) {
  return (
    <View style={[styles.container, style]} {...props}>
      <View style={styles.copy}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      {accessory}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md },
  copy: { flex: 1, gap: Spacing.xs },
  title: { color: Colors.text, fontSize: Typography.sizeLg, fontWeight: '600' },
  description: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
});
