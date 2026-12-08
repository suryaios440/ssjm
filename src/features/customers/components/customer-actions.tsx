import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { Colors, Radius, Spacing, Typography } from '@/theme';

type ActionButtonProps = { title: string; symbol: string; primary?: boolean; onPress: () => void };

function ActionButton({ title, symbol, primary = false, onPress }: ActionButtonProps) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} focusable onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onPress={onPress} style={({ pressed }) => [styles.action, primary && styles.primary, focused && styles.focused, pressed && styles.pressed]}>
      <Text style={[styles.actionSymbol, primary && styles.primaryText]} accessibilityElementsHidden>{symbol}</Text>
      <Text numberOfLines={1} style={[styles.actionText, primary && styles.primaryText]}>{title}</Text>
    </Pressable>
  );
}

export function CustomerActions({ onViewLedger, onNewTransaction, onBalanceAdjustment, desktop = false }: { onViewLedger: () => void; onNewTransaction: () => void; onBalanceAdjustment: () => void; desktop?: boolean }) {
  const [adjustmentFocused, setAdjustmentFocused] = useState(false);
  return (
    <View style={[styles.container, desktop && styles.containerDesktop]}>
      <View style={[styles.mainActions, desktop && styles.mainActionsDesktop]}>
        <ActionButton title="View Ledger" symbol={'\u25A4'} onPress={onViewLedger} />
        <ActionButton title="New Transaction" symbol="+" primary onPress={onNewTransaction} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Balance Adjustment. Adjust opening or current balance." focusable onFocus={() => setAdjustmentFocused(true)} onBlur={() => setAdjustmentFocused(false)} onPress={onBalanceAdjustment} style={({ pressed }) => [styles.adjustment, desktop && styles.adjustmentDesktop, adjustmentFocused && styles.focused, pressed && styles.pressed]}>
        <Text style={styles.adjustmentIcon} accessibilityElementsHidden>{'\u2637'}</Text>
        <View style={styles.adjustmentCopy}>
          <Text style={styles.adjustmentTitle}>Balance Adjustment</Text>
          <Text style={styles.adjustmentSubtitle}>Adjust opening or current balance</Text>
        </View>
        <Text style={styles.arrow} accessibilityElementsHidden>{'\u203A'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  containerDesktop: { flexDirection: 'row', alignItems: 'stretch', gap: Spacing.md },
  mainActions: { flexDirection: 'row', gap: Spacing.sm },
  mainActionsDesktop: { flex: 1.25 },
  action: { flex: 1, minWidth: 0, minHeight: 52, paddingHorizontal: Spacing.sm, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.accent, backgroundColor: Colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  primary: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  actionSymbol: { color: Colors.accentDark, fontSize: 20, fontWeight: '500' },
  actionText: { color: Colors.accentDark, fontSize: Typography.sizeSm, fontWeight: '600' },
  primaryText: { color: Colors.surface },
  pressed: { opacity: 0.82 },
  focused: { boxShadow: '0px 0px 0px 3px rgba(176, 141, 60, 0.28)' },
  adjustment: { minHeight: 60, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.sm, backgroundColor: Colors.ledgerSurface, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  adjustmentDesktop: { flex: 1, minWidth: 240 },
  adjustmentIcon: { color: Colors.accentDark, width: 28, textAlign: 'center', fontSize: 22 },
  adjustmentCopy: { flex: 1, gap: 2 },
  adjustmentTitle: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '700' },
  adjustmentSubtitle: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  arrow: { color: Colors.accentDark, fontSize: 25, paddingHorizontal: 2 },
});
