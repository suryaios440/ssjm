import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { APP_NAME } from '@/constants/app';
import { Colors, Radius, Spacing, Typography } from '@/theme';

const items = [
  { label: 'Dashboard', symbol: '\u2302', key: 'dashboard' },
  { label: 'Customers', symbol: '\u2637', key: 'customers' },
  { label: 'Transactions', symbol: '\u21C4', key: 'transactions' },
  { label: 'Reports', symbol: '\u25A5', key: 'reports' },
  { label: 'Settings', symbol: '\u2699', key: 'settings' },
] as const;

export function DesktopSidebar({ onNavigate, activeKey = 'customers' }: { onNavigate: (key: string) => void; activeKey?: string }) {
  const [focusedKey, setFocusedKey] = useState<string | null>(null);
  return (
    <View style={styles.sidebar}>
      <View style={styles.brand}><Text style={styles.brandMark} accessibilityElementsHidden>{'\u25A0'}</Text><Text style={styles.brandName}>{APP_NAME}</Text></View>
      <View style={styles.navigation}>
        {items.map((item) => {
          const active = item.key === activeKey;
          return <Pressable key={item.key} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ selected: active }} focusable disabled={active} onFocus={() => setFocusedKey(item.key)} onBlur={() => setFocusedKey(null)} onPress={() => onNavigate(item.key)} style={({ pressed }) => [styles.navItem, active && styles.navActive, focusedKey === item.key && styles.focused, pressed && styles.pressed]}>
            <Text style={[styles.navSymbol, active && styles.navActiveText]} accessibilityElementsHidden>{item.symbol}</Text>
            <Text style={[styles.navLabel, active && styles.navActiveText]}>{item.label}</Text>
          </Pressable>;
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { width: 218, backgroundColor: Colors.navigationBackground, paddingTop: Spacing.lg, paddingHorizontal: Spacing.sm },
  brand: { height: 52, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.navigationBorder },
  brandMark: { color: Colors.accent, fontSize: 19 },
  brandName: { color: Colors.surface, fontSize: Typography.sizeMd, fontWeight: '700' },
  navigation: { paddingTop: Spacing.lg, gap: Spacing.xs },
  navItem: { minHeight: 46, borderRadius: Radius.sm, paddingHorizontal: Spacing.sm, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  navActive: { backgroundColor: Colors.navigationActiveSurface },
  navSymbol: { width: 22, color: Colors.navigationText, fontSize: 18, textAlign: 'center' },
  navLabel: { color: Colors.navigationText, fontSize: Typography.sizeSm },
  navActiveText: { color: Colors.navigationActive },
  pressed: { opacity: 0.8 },
  focused: { boxShadow: '0px 0px 0px 3px rgba(234, 223, 203, 0.6)' },
});
