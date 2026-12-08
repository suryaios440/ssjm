import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Colors, Spacing, Typography } from '@/theme';

export function RecentActivity({ onViewAll }: { onViewAll: () => void }) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <Text style={styles.clock} accessibilityElementsHidden>{'\u25F7'}</Text>
          <Text style={styles.title}>Recent Activity</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="View all customer transactions" onPress={onViewAll} hitSlop={8}>
          <Text style={styles.viewAll}>View All</Text>
        </Pressable>
      </View>
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>No recent activity</Text>
        <Text style={styles.emptyText}>Customer transactions will appear here when available.</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden', flex: 1 },
  header: { minHeight: 54, paddingHorizontal: Spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.border, gap: Spacing.sm },
  titleGroup: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  clock: { color: Colors.text, fontSize: 19 },
  title: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700' },
  viewAll: { color: Colors.accentDark, fontSize: Typography.sizeSm, fontWeight: '600', paddingVertical: Spacing.sm },
  empty: { minHeight: 140, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: Spacing.xs },
  emptyTitle: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  emptyText: { color: Colors.textSecondary, fontSize: Typography.sizeXs, textAlign: 'center', lineHeight: 18 },
});
