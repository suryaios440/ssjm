import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/theme';

function initials(name: string) {
  return name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'A';
}

export function DesktopTopBar({ accountName }: { accountName: string }) {
  return (
    <View style={styles.bar}>
      <Text style={styles.menu} accessibilityElementsHidden>{'\u2630'}</Text>
      <View accessibilityLabel="Search customers" style={styles.search}>
        <Text style={styles.searchIcon} accessibilityElementsHidden>{'\u2315'}</Text>
        <Text style={styles.searchHint}>Search customers...</Text>
      </View>
      <View style={styles.spacer} />
      <Text accessibilityLabel="Notifications" style={styles.notification}>{'\u25C9'}</Text>
      <View style={styles.user}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initials(accountName)}</Text></View>
        <Text numberOfLines={1} style={styles.accountName}>{accountName}</Text>
        <Text style={styles.chevron} accessibilityElementsHidden>{'\u2304'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 64, paddingHorizontal: Spacing.lg, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surface },
  menu: { color: Colors.text, fontSize: 22, width: 24 },
  search: { width: 280, maxWidth: '45%', height: 40, paddingHorizontal: Spacing.sm, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.backgroundSecondary },
  searchIcon: { color: Colors.textSecondary, fontSize: 19 },
  searchHint: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  spacer: { flex: 1 },
  notification: { color: Colors.text, fontSize: 20, paddingHorizontal: Spacing.sm },
  user: { maxWidth: 220, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  avatar: { width: 34, height: 34, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: '#60686C' },
  avatarText: { color: Colors.surface, fontSize: Typography.sizeXs, fontWeight: '700' },
  accountName: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600', flexShrink: 1 },
  chevron: { color: Colors.textSecondary, fontSize: 17 },
});
