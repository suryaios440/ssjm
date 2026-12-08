import { StyleSheet, Text, View, type TextInputProps } from 'react-native';
import type { ReactNode } from 'react';

import { Input } from '@/components/ui/input';
import { Colors, Spacing, Typography } from '@/theme';

export function OnboardingField({ label, required, error, rightAccessory, leftAccessory, ...inputProps }: TextInputProps & {
  label: string;
  required?: boolean;
  error?: string;
  leftAccessory?: ReactNode;
  rightAccessory?: ReactNode;
}) {
  return <View style={styles.container}>
    <View style={styles.labelRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.requirement, !required && styles.optional]}>{required ? 'REQUIRED' : 'OPTIONAL'}</Text>
    </View>
    <Input {...inputProps} error={error} leftAccessory={leftAccessory} rightAccessory={rightAccessory} />
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 7 },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  label: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  requirement: { color: Colors.warning, fontSize: 10, fontWeight: '600', letterSpacing: 0.35 },
  optional: { color: Colors.textSecondary },
});
