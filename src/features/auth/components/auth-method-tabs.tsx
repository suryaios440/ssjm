import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '@/theme';

export function AuthMethodTabs({ active }: { active: 'phone' | 'email' }) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: active === 'phone' }} onPress={() => router.replace('/login')} style={[styles.tab, active === 'phone' && styles.selected]}>
        <Text style={[styles.label, active === 'phone' && styles.activeLabel]}>Phone</Text>
      </Pressable>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: active === 'email' }} onPress={() => router.replace('/email-login')} style={[styles.tab, active === 'email' && styles.selected]}>
        <Text style={[styles.label, active === 'email' && styles.activeLabel]}>Email</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 4, borderRadius: Radius.md, backgroundColor: Colors.warmSurface, gap: 4, marginBottom: 2 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.sm },
  selected: { backgroundColor: Colors.selectedSurface, borderWidth: 1, borderColor: Colors.bronzeLight, boxShadow: '0px 2px 5px rgba(48, 39, 25, 0.04)' },
  label: { color: Colors.textSecondary, fontWeight: '500', fontSize: 14 },
  activeLabel: { color: Colors.accentDark, fontWeight: '700' },
});
