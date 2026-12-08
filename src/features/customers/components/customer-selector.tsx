import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Customer } from '@/features/customers/types';
import { Colors, Radius, Spacing, Typography } from '@/theme';

export function CustomerSelector({ customers, selected, visible, onClose, onSelect }: {
  customers: Customer[];
  selected: Customer | null;
  visible: boolean;
  onClose: () => void;
  onSelect: (customer: Customer) => void;
}) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.backdrop} onPress={onClose}>
      <Pressable style={styles.modal} onPress={(event) => event.stopPropagation()}>
        <View style={styles.heading}>
          <View><Text style={styles.title}>Select customer</Text><Text style={styles.subtitle}>Choose a customer for this transaction</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close customer list" onPress={onClose} style={styles.close}><Text style={styles.closeText}>{'\u00D7'}</Text></Pressable>
        </View>
        <ScrollView style={styles.list}>
          {customers.map((customer) => <Pressable key={customer.id} accessibilityRole="button" accessibilityState={{ selected: selected?.id === customer.id }} onPress={() => onSelect(customer)} style={({ pressed }) => [styles.customer, selected?.id === customer.id && styles.customerSelected, pressed && styles.pressed]}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{customer.name.trim().charAt(0).toUpperCase() || '?'}</Text></View>
            <View style={styles.copy}><Text numberOfLines={1} style={styles.name}>{customer.name}</Text><Text style={styles.meta}>{customer.customerCode}{customer.mobile ? `  \u00B7  ${customer.mobile}` : ''}</Text></View>
            {selected?.id === customer.id ? <Text style={styles.selectedMark}>{'\u2713'}</Text> : null}
          </Pressable>)}
          {customers.length === 0 ? <Text style={styles.empty}>No customers are available for this business.</Text> : null}
        </ScrollView>
      </Pressable>
    </Pressable>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.lg, backgroundColor: 'rgba(31, 41, 55, 0.35)' },
  modal: { width: '100%', maxWidth: 520, maxHeight: '80%', padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, boxShadow: '0px 12px 32px rgba(31, 41, 55, 0.18)' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md, paddingBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border },
  title: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700' },
  subtitle: { color: Colors.textSecondary, fontSize: Typography.sizeXs, marginTop: 3 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill, backgroundColor: Colors.warmSurface },
  closeText: { color: Colors.textSecondary, fontSize: 23, lineHeight: 25 },
  list: { marginTop: Spacing.sm },
  customer: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.sm, borderRadius: Radius.sm },
  customerSelected: { backgroundColor: Colors.ledgerSurface },
  avatar: { width: 40, height: 40, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.ledgerSurface },
  avatarText: { color: Colors.copperDark, fontSize: Typography.sizeSm, fontWeight: '700' },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  name: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  meta: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  selectedMark: { color: Colors.copperDark, fontSize: 19, paddingHorizontal: Spacing.sm },
  empty: { padding: Spacing.lg, color: Colors.textSecondary, textAlign: 'center' },
  pressed: { opacity: 0.78 },
});

