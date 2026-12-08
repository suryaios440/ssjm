import { StyleSheet, Text, View } from 'react-native';

import type { Customer } from '@/features/customers/types';
import { Colors, Radius, Spacing, Typography } from '@/theme';

function initialsFor(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? '').join('').toUpperCase() || '?';
}

export function CustomerProfile({ customer, desktop = false }: { customer: Customer; desktop?: boolean }) {
  return (
    <View style={[styles.profile, desktop && styles.profileDesktop]}>
      <View style={[styles.avatar, desktop && styles.avatarDesktop]} accessibilityElementsHidden>
        <Text style={styles.initials}>{initialsFor(customer.name)}</Text>
      </View>
      <View style={styles.details}>
        <Text style={[styles.name, desktop && styles.nameDesktop]}>{customer.name}</Text>
        <Text style={styles.code}>{customer.customerCode}</Text>
        <Text style={styles.contact}><Text style={styles.detailIcon}>{'\u260E'}</Text>{customer.mobile || 'No mobile number'}</Text>
        <Text style={styles.contact}><Text style={styles.detailIcon}>{'\u2316'}</Text>{customer.address?.trim() || 'No address provided'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, backgroundColor: Colors.surface },
  profileDesktop: { flex: 1, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  avatar: { width: 60, height: 60, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.coinSmallSurface },
  avatarDesktop: { width: 68, height: 68 },
  initials: { color: Colors.accentDark, fontSize: 20, fontWeight: '700' },
  details: { flex: 1, minWidth: 0, gap: 3 },
  name: { color: Colors.text, fontSize: Typography.sizeLg, lineHeight: 26, fontWeight: '700' },
  nameDesktop: { fontSize: 22, lineHeight: 29 },
  code: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '500' },
  contact: { color: Colors.textSecondary, fontSize: Typography.sizeSm, lineHeight: 20 },
  detailIcon: { color: Colors.accentDark, fontSize: 12, fontWeight: '700', marginRight: 7 },
});
