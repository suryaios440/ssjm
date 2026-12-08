import { StyleSheet, Text, View } from 'react-native';

import type { Customer } from '@/features/customers/types';
import { Colors, Radius, Spacing, Typography } from '@/theme';

function signed(value: number, formatted: string) {
  return `${value > 0 ? '+' : value < 0 ? '\u2212' : ''}${formatted}`;
}

function formatRupees(paise: number) {
  return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(paise) / 100);
}

export function CurrentBalanceCard({ customer }: { customer: Customer }) {
  const weightColor = customer.currentWeightBalance < 0 ? Colors.negative : Colors.positive;
  const cashColor = customer.currentCashBalance < 0 ? Colors.negative : Colors.positive;
  const weightText = signed(customer.currentWeightBalance, `${Math.abs(customer.currentWeightBalance).toFixed(3)} KG`);
  const cashText = signed(customer.currentCashBalance, `\u20B9${formatRupees(customer.currentCashBalance)}`);

  return (
    <View style={styles.card} accessibilityLabel={`Current balance. Weight ${weightText}. Cash ${cashText}.`}>
      <View style={styles.headingRow}>
        <Text style={styles.headingIcon} accessibilityElementsHidden>{'\u2696'}</Text>
        <Text style={styles.heading}>Current Balance</Text>
      </View>
      <View style={styles.values}>
        <View style={styles.valueCell}>
          <Text style={styles.label}>Weight</Text>
          <Text style={[styles.value, { color: weightColor }]}>{weightText}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.valueCell}>
          <Text style={styles.label}>Cash</Text>
          <Text style={[styles.value, { color: cashColor }]}>{cashText}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.md, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.backgroundSecondary },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingBottom: Spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border },
  headingIcon: { color: Colors.accentDark, fontSize: 19, width: 24, textAlign: 'center' },
  heading: { color: Colors.accentDark, fontSize: Typography.sizeMd, fontWeight: '700' },
  values: { flexDirection: 'row', alignItems: 'stretch', paddingTop: Spacing.sm },
  valueCell: { flex: 1, minWidth: 0, gap: 3, paddingHorizontal: Spacing.xs },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: Colors.border, marginVertical: 2 },
  label: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
  value: { fontSize: Typography.sizeLg, lineHeight: 27, fontWeight: '700', flexShrink: 1 },
});
