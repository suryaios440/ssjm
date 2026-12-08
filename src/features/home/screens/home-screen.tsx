import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { APP_NAME } from '@/constants/app';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth/auth-provider';
import { signOutUser } from '@/features/auth/services/auth-service';
import { listCustomers } from '@/features/customers/services/customer-service';
import type { Customer } from '@/features/customers/types';
import { Colors, Layout, Radius, Spacing, Typography } from '@/theme';
import { shadows } from '@/theme/shadows';

type HomeActionProps = {
  title: string;
  description: string;
  symbol: string;
  color: string;
  onPress?: () => void;
  disabled?: boolean;
  gradient?: boolean;
  expanded?: boolean;
};

function CustomerOption({ customer, onPress }: { customer: Customer; onPress: () => void }) {
  const [hovered, setHovered] = useState(false);

  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={`View details for ${customer.name}`}
    onHoverIn={() => setHovered(true)}
    onHoverOut={() => setHovered(false)}
    onPress={onPress}
    style={({ pressed }) => [styles.customerRow, hovered && styles.customerRowHovered, pressed && styles.customerRowPressed]}>
    <View style={styles.customerAvatar}><Text style={styles.customerInitial}>{customer.name.trim().charAt(0).toUpperCase() || '?'}</Text></View>
    <View style={styles.customerCopy}>
      <Text numberOfLines={1} style={styles.customerName}>{customer.name}</Text>
      <Text style={styles.customerMeta}>{customer.mobile || 'No mobile number'}</Text>
    </View>
    <Text numberOfLines={1} style={styles.customerCode}>{customer.customerCode}</Text>
    <View style={styles.rowArrowCircle}><Text style={styles.rowArrow}>{'\u203A'}</Text></View>
  </Pressable>;
}

function HomeAction({ title, description, symbol, color, onPress, disabled = false, gradient = false, expanded = false }: HomeActionProps) {
  const [hovered, setHovered] = useState(false);
  const body = <View style={styles.actionBody}>
    <View style={styles.actionIcon}><Text style={styles.actionSymbol}>{symbol}</Text></View>
    <View style={styles.actionCopy}>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionDescription}>{description}</Text>
    </View>
    <Text accessibilityElementsHidden style={styles.actionArrow}>{gradient ? (expanded ? '\u2303' : '\u2304') : '\u203A'}</Text>
  </View>;

  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={`${title}. ${description}`}
    accessibilityState={{ disabled, expanded }}
    disabled={disabled}
    onHoverIn={() => setHovered(true)}
    onHoverOut={() => setHovered(false)}
    onPress={onPress}
    style={({ pressed }) => [styles.action, disabled && styles.actionDisabled, hovered && !disabled && styles.actionHovered, pressed && styles.actionPressed]}>
    {gradient
      ? <LinearGradient colors={['#B08D3C', '#9B6618', '#854A2C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradientBody}>{body}</LinearGradient>
      : <View style={[styles.actionBodyColored, { backgroundColor: color }]}>{body}</View>}
  </Pressable>;
}

export default function HomeScreen() {
  const router = useRouter();
  const { user, viewCustomerDetails } = useAuth();
  const [customersExpanded, setCustomersExpanded] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState('');

  async function loadCustomers() {
    if (!user || customersLoading) return;
    setCustomersLoading(true);
    setCustomersError('');
    try {
      setCustomers(await listCustomers(user.uid));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      setCustomersError(`Could not load customers. ${message}`);
    } finally {
      setCustomersLoading(false);
    }
  }

  function toggleCustomers() {
    const willExpand = !customersExpanded;
    setCustomersExpanded(willExpand);
    if (willExpand && customers.length === 0 && !customersError) void loadCustomers();
  }

  function openCustomer(customerId: string) {
    viewCustomerDetails();
    router.push({ pathname: ROUTES.customerDetails, params: { customerId } });
  }

  return <SafeAreaView style={styles.safeArea}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.brand}>{APP_NAME}</Text>
        <Text style={styles.welcome}>Welcome</Text>
        <Text style={styles.subtitle}>What would you like to do today?</Text>
      </View>

      <View style={styles.actionArea}>
        <View style={styles.actions}>
          <HomeAction
            title="Add Business"
            description="Set up your business details"
            symbol="+"
            color={Colors.accent}
            disabled
          />
          <HomeAction
            title="Add Customer"
            description="Create a customer profile"
            symbol="+"
            color={Colors.copperDark}
            onPress={() => router.push(ROUTES.addCustomer)}
          />
          <HomeAction
            title="View Customer Details"
            description={customersExpanded ? 'Hide your customer list' : 'Browse your customer profiles'}
            symbol="\u25A4"
            color={Colors.accent}
            gradient
            expanded={customersExpanded}
            onPress={toggleCustomers}
          />
        </View>

        {customersExpanded && <View style={styles.customerDropdown}>
          <LinearGradient colors={['#F4EAD3', '#FBF8F1', '#FFFFFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.8 }} style={styles.dropdownBanner}>
            <View style={styles.bannerIcon}><Text style={styles.bannerIconText}>{'\u2637'}</Text></View>
            <View style={styles.bannerCopy}>
              <Text style={styles.dropdownEyebrow}>CUSTOMER DIRECTORY</Text>
              <Text style={styles.dropdownTitle}>Choose a customer</Text>
              <Text style={styles.dropdownSubtitle}>Open a profile to see its details and balances</Text>
            </View>
            <View style={styles.customerCount}><Text style={styles.customerCountText}>{customersLoading ? '\u2026' : customers.length}</Text></View>
          </LinearGradient>
          <View style={styles.dropdownToolbar}>
            <Text style={styles.listLabel}>YOUR CUSTOMERS</Text>
            <Pressable accessibilityRole="button" onPress={toggleCustomers} hitSlop={8} style={styles.closeButton}>
              <Text style={styles.closeText}>Close list</Text>
              <Text style={styles.closeGlyph}>{'\u2303'}</Text>
            </Pressable>
          </View>

          {customersLoading
            ? <View style={styles.dropdownStatus}><ActivityIndicator color={Colors.accent} /><Text style={styles.statusText}>Loading customers...</Text></View>
            : customersError
              ? <View style={styles.dropdownStatus}>
                <Text accessibilityRole="alert" style={styles.errorText}>{customersError}</Text>
                <Pressable accessibilityRole="button" onPress={() => void loadCustomers()} style={styles.retryButton}><Text style={styles.retryText}>Try again</Text></Pressable>
              </View>
              : customers.length === 0
                ? <Text style={styles.emptyText}>No customers yet. Add a customer to see them here.</Text>
                : <View style={styles.customerList}>
                  {customers.map((customer) => <CustomerOption key={customer.id} customer={customer} onPress={() => openCustomer(customer.id)} />)}
                </View>}
        </View>}
      </View>

      <View style={styles.footer}><Button title="Sign Out" variant="outline" onPress={signOutUser} /></View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { width: '100%', maxWidth: Layout.contentMaxWidth, minHeight: '100%', alignSelf: 'center', paddingHorizontal: Spacing.pageHorizontal, paddingVertical: Spacing.xl, justifyContent: 'space-between', flexGrow: 1 },
  header: { alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.xl },
  brand: { color: Colors.text, fontSize: Typography.sizeXl, fontWeight: '700' },
  welcome: { color: Colors.textSecondary, fontSize: Typography.sizeLg },
  subtitle: { color: Colors.textSecondary, fontSize: Typography.sizeSm, marginTop: Spacing.xs, textAlign: 'center' },
  actionArea: { width: '100%', alignItems: 'center', paddingVertical: Spacing.xl, gap: Spacing.md },
  actions: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.md },
  action: { flex: 1, flexBasis: 280, minWidth: 260, maxWidth: 440, minHeight: 124, borderRadius: Radius.lg, overflow: 'hidden', ...shadows.subtle },
  actionDisabled: { opacity: 0.78 },
  actionHovered: { transform: [{ translateY: -2 }], boxShadow: '0px 4px 9px rgba(48, 39, 25, 0.18)' },
  actionPressed: { transform: [{ scale: 0.985 }], opacity: 0.94 },
  actionBodyColored: { flex: 1, minHeight: 124 },
  gradientBody: { flex: 1, minHeight: 124 },
  actionBody: { flex: 1, minHeight: 124, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, gap: Spacing.md },
  actionIcon: { width: 48, height: 48, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.overlayWhite18, borderWidth: 1, borderColor: Colors.overlayWhite26 },
  actionSymbol: { color: Colors.surface, fontSize: 29, lineHeight: 34, fontWeight: '300' },
  actionCopy: { flex: 1, gap: Spacing.xs },
  actionTitle: { color: Colors.surface, fontSize: Typography.sizeLg, fontWeight: '700' },
  actionDescription: { color: Colors.overlayWhite88, fontSize: Typography.sizeSm, lineHeight: 20 },
  actionArrow: { color: Colors.overlayWhite90, fontSize: 30, lineHeight: 34, marginLeft: Spacing.xs },
  customerDropdown: { width: '100%', maxWidth: 912, borderRadius: 22, borderWidth: 1, borderColor: Colors.borderWarm, backgroundColor: Colors.surface, padding: Spacing.md, gap: Spacing.md, ...shadows.subtle },
  dropdownBanner: { minHeight: 104, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.lg },
  bannerIcon: { width: 46, height: 46, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.borderWarm },
  bannerIconText: { color: Colors.accentDark, fontSize: 24 },
  bannerCopy: { flex: 1, gap: 3 },
  dropdownEyebrow: { color: Colors.accentDark, fontSize: 10, fontWeight: '700', letterSpacing: 1.1 },
  dropdownTitle: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700' },
  dropdownSubtitle: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  customerCount: { minWidth: 36, height: 36, paddingHorizontal: Spacing.xs, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.borderWarm },
  customerCountText: { color: Colors.accentDark, fontSize: Typography.sizeSm, fontWeight: '700' },
  dropdownToolbar: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.xs },
  listLabel: { color: Colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 1.1 },
  closeButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: Spacing.sm, paddingVertical: 6, borderRadius: Radius.pill, backgroundColor: Colors.warmSurface },
  closeText: { color: Colors.textSecondary, fontSize: Typography.sizeXs, fontWeight: '600' },
  closeGlyph: { color: Colors.accentDark, fontSize: 14 },
  dropdownStatus: { alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingVertical: Spacing.xl },
  statusText: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
  errorText: { color: Colors.negative, textAlign: 'center', fontSize: Typography.sizeSm, lineHeight: 21 },
  retryButton: { borderRadius: Radius.md, backgroundColor: Colors.accent, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg },
  retryText: { color: Colors.surface, fontWeight: '600' },
  emptyText: { color: Colors.textSecondary, textAlign: 'center', paddingVertical: Spacing.xl, fontSize: Typography.sizeSm },
  customerList: { gap: Spacing.sm },
  customerRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, backgroundColor: Colors.surface },
  customerRowHovered: { borderColor: Colors.accent, backgroundColor: Colors.selectedSurface, boxShadow: '0px 3px 8px rgba(48, 39, 25, 0.09)' },
  customerRowPressed: { borderColor: Colors.accent, backgroundColor: Colors.warmSurface, transform: [{ scale: 0.995 }] },
  customerAvatar: { width: 44, height: 44, borderRadius: Radius.pill, backgroundColor: Colors.ledgerSurface, borderWidth: 1, borderColor: Colors.bronzeLight, alignItems: 'center', justifyContent: 'center' },
  customerInitial: { color: Colors.accentDark, fontSize: Typography.sizeMd, fontWeight: '700' },
  customerCopy: { flex: 1, minWidth: 0, gap: 4 },
  customerName: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  customerMeta: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  customerCode: { maxWidth: 112, color: Colors.textSecondary, fontSize: 10, fontWeight: '600', paddingVertical: 5, paddingHorizontal: Spacing.sm, borderRadius: Radius.pill, backgroundColor: Colors.warmSurface },
  rowArrowCircle: { width: 30, height: 30, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.ledgerSurface },
  rowArrow: { color: Colors.accentDark, fontSize: 23, lineHeight: 26 },
  footer: { width: '100%', maxWidth: 360, alignSelf: 'center', marginTop: Spacing.md },
});
