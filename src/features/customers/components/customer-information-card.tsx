import { StyleSheet, Text, View } from 'react-native';

import type { Customer } from '@/features/customers/types';
import { Colors, Spacing, Typography } from '@/theme';
import { Card } from '@/components/ui/card';

export function CustomerInformationCard({ customer }: { customer: Customer }) {
  const rows = [
    ['Name', customer.name],
    ['Mobile', customer.mobile || 'Not provided'],
    ['Address', customer.address?.trim() || 'Not provided'],
  ];

  return (
    <Card style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.titleIcon} accessibilityElementsHidden>{'\u25A4'}</Text>
        <Text style={styles.title}>Customer Information</Text>
      </View>
      {rows.map(([label, value], index) => (
        <View key={label} style={[styles.row, index < rows.length - 1 && styles.rowBorder]}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  titleRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  titleIcon: { color: Colors.text, fontSize: 18 },
  title: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700' },
  row: { gap: 4, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  label: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
  value: { color: Colors.text, fontSize: Typography.sizeMd, lineHeight: 23 },
});
