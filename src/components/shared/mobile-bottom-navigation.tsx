import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/theme';

const tabs = [
  { label: 'Home', symbol: '\u2302' },
  { label: 'Customers', symbol: '\u2637' },
  { label: 'Reports', symbol: '\u25A5' },
  { label: 'More', symbol: '\u2026' },
] as const;

export function MobileBottomNavigation({ active = 'Home', onHome, onNavigate }: {
  active?: typeof tabs[number]['label'];
  onHome: () => void;
  onNavigate: (title: string) => void;
}) {
  const [focusedTab, setFocusedTab] = useState<string | null>(null);
  return <View style={styles.navigation}>
    {tabs.map((tab) => {
      const selected = tab.label === active;
      const onPress = tab.label === 'Home' ? onHome : selected ? undefined : () => onNavigate(tab.label);
      return <Pressable key={tab.label} accessibilityRole="button" accessibilityLabel={tab.label} accessibilityState={{ selected }} focusable disabled={selected} onFocus={() => setFocusedTab(tab.label)} onBlur={() => setFocusedTab(null)} onPress={onPress} style={[styles.tab, focusedTab === tab.label && styles.focused]}>
        <Text style={[styles.symbol, selected && styles.selected]} accessibilityElementsHidden>{tab.symbol}</Text>
        <Text style={[styles.label, selected && styles.selected]}>{tab.label}</Text>
      </Pressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  navigation: { minHeight: 58, flexDirection: 'row', alignItems: 'stretch', borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1, minHeight: 56 },
  symbol: { color: Colors.textSecondary, fontSize: 19, lineHeight: 24 },
  label: { color: Colors.textSecondary, fontSize: 10, lineHeight: 14 },
  selected: { color: Colors.accentDark, fontWeight: '700' },
  focused: { boxShadow: '0px 0px 0px 2px rgba(176, 141, 60, 0.3)' },
});
