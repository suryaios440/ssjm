import { StyleSheet, Text, View, type ViewProps } from 'react-native';

import { Colors, Spacing, Typography } from '@/theme';

type BalanceDisplayProps = ViewProps & {
  label: string;
  value: string;
  tone?: 'neutral' | 'positive' | 'negative';
};

export function BalanceDisplay({ label, value, tone = 'neutral', style, ...props }: BalanceDisplayProps) {
  const valueColor = tone === 'positive' ? Colors.positive : tone === 'negative' ? Colors.negative : Colors.text;
  return (
    <View style={[styles.container, style]} {...props}>
      <Text style={styles.label}>{label}</Text>
      <Text accessibilityLabel={`${label}: ${value}`} style={[styles.value, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  label: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
  value: { fontSize: Typography.sizeXl, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
