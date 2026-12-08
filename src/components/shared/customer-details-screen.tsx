import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DesktopSidebar } from './desktop-sidebar';
import { DesktopTopBar } from './desktop-top-bar';
import { MobileBottomNavigation } from './mobile-bottom-navigation';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth/auth-provider';
import { CustomerActions } from '@/features/customers/components/customer-actions';
import { CustomerInformationCard } from '@/features/customers/components/customer-information-card';
import { CustomerProfile } from '@/features/customers/components/customer-profile';
import { CurrentBalanceCard } from '@/features/customers/components/current-balance-card';
import { RecentActivity } from '@/features/customers/components/recent-activity';
import { getCustomerById } from '@/features/customers/services/customer-service';
import type { Customer } from '@/features/customers/types';
import { friendlyFirestoreError } from '@/features/onboarding/services/onboarding-service';
import { Colors, Radius, Spacing, Typography } from '@/theme';
import { toLocalDateKey } from '@/utils/dates';

export default function CustomerDetailsScreen() {
  const params = useLocalSearchParams<{ customerId?: string }>();
  const customerId = typeof params.customerId === 'string' ? params.customerId : '';
  const { width } = useWindowDimensions();
  const { user, finishFirstCustomer } = useAuth();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [editFocused, setEditFocused] = useState(false);
  const desktop = width >= 1180;
  const twoColumns = width >= 780;
  const accountName = user?.displayName?.trim() || user?.email?.split('@')[0] || 'Account';

  useEffect(() => {
    let current = true;
    const loadCustomer = async () => {
      await Promise.resolve();
      if (!current) return;
      setLoading(true);
      setError('');
      if (!customerId) {
        setCustomer(null);
        setError('A customer ID was not provided. Return to Customers and open the customer again.');
        setLoading(false);
        return;
      }
      try {
        const result = await getCustomerById(customerId);
        if (!current) return;
        setCustomer(result);
        if (!result) setError('This customer could not be found or is no longer available.');
      } catch (cause) {
        if (!current) return;
        setError(cause instanceof Error && !('code' in cause) ? cause.message : friendlyFirestoreError(cause));
      } finally {
        if (current) setLoading(false);
      }
    };
    void loadCustomer();
    return () => { current = false; };
  }, [customerId, retry]);

  function openPlaceholder(title: string) {
    router.push({ pathname: ROUTES.placeholder, params: { title, customerId } });
  }

  function openLedger() {
    const today = new Date();
    const fromDate = toLocalDateKey(new Date(today.getFullYear(), today.getMonth(), 1));
    const toDate = toLocalDateKey(today);
    router.push({ pathname: ROUTES.customerLedger, params: { customerId, fromDate, toDate } });
  }

  function goHome() {
    finishFirstCustomer();
    router.replace(ROUTES.home);
  }

  function navigateDesktop(key: string) {
    if (key === 'dashboard') { goHome(); return; }
    const titles: Record<string, string> = { customers: 'Customers', transactions: 'Transactions', reports: 'Reports', settings: 'Settings' };
    openPlaceholder(titles[key] ?? 'Coming soon');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.shell, desktop && styles.shellDesktop]}>
        {desktop ? <DesktopSidebar onNavigate={navigateDesktop} /> : null}
        <View style={styles.main}>
          {desktop ? <DesktopTopBar accountName={accountName} /> : <MobileHeader onBack={() => openPlaceholder('Customers')} onEdit={() => openPlaceholder('Edit Customer')} />}
          <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, desktop && styles.scrollContentDesktop]}>
            <View style={[styles.content, desktop && styles.contentDesktop]}>
              {desktop ? <>
                <Pressable accessibilityRole="button" accessibilityLabel="Back to Customers" onPress={() => openPlaceholder('Customers')} style={styles.breadcrumb}>
                  <Text style={styles.breadcrumbText}>Customers</Text><Text style={styles.breadcrumbSlash}> / </Text><Text style={styles.breadcrumbCurrent}>{customer?.name ?? 'Customer'}</Text>
                </Pressable>
                <View style={styles.desktopPageHeading}>
                  <View style={styles.titleGroup}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Back to Customers" onPress={() => openPlaceholder('Customers')} style={styles.backButton}>
                      <Text style={styles.backGlyph} accessibilityElementsHidden>{'\u2190'}</Text>
                    </Pressable>
                    <Text style={styles.desktopTitle}>Customer Details</Text>
                  </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Edit Customer" focusable onFocus={() => setEditFocused(true)} onBlur={() => setEditFocused(false)} onPress={() => openPlaceholder('Edit Customer')} style={({ pressed }) => [styles.editButton, editFocused && styles.focused, pressed && styles.pressed]}>
                    <Text style={styles.editGlyph} accessibilityElementsHidden>{'\u270E'}</Text><Text style={styles.editText}>Edit Customer</Text>
                  </Pressable>
                </View>
              </> : null}

              {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => setRetry((value) => value + 1)} /> : customer ? <View style={styles.sections}>
                {desktop ? <Card style={styles.desktopOverview}>
                  <CustomerProfile customer={customer} desktop />
                  <View style={styles.desktopBalance}><CurrentBalanceCard customer={customer} /></View>
                </Card> : <>
                  <CustomerProfile customer={customer} />
                  <CurrentBalanceCard customer={customer} />
                </>}

                <CustomerActions
                  desktop={desktop}
                  onViewLedger={openLedger}
                  onNewTransaction={() => router.push({ pathname: ROUTES.newTransaction, params: { customerId } })}
                  onBalanceAdjustment={() => openPlaceholder('Balance Adjustment')}
                />

                <View style={[styles.lowerSections, twoColumns && styles.lowerSectionsWide]}>
                  <View style={[styles.informationColumn, twoColumns && styles.informationColumnWide]}>
                    <CustomerInformationCard customer={customer} />
                  </View>
                  <View style={[styles.activityColumn, twoColumns && styles.activityColumnWide]}>
                    <RecentActivity onViewAll={openLedger} />
                  </View>
                </View>
              </View> : null}
            </View>
          </ScrollView>
        </View>
        {!desktop ? <MobileBottomNavigation active="Customers" onHome={goHome} onNavigate={openPlaceholder} /> : null}
      </View>
    </SafeAreaView>
  );
}

function MobileHeader({ onBack, onEdit }: { onBack: () => void; onEdit: () => void }) {
  const [focusedButton, setFocusedButton] = useState<string | null>(null);
  return (
    <View style={styles.mobileHeader}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to Customers" focusable onFocus={() => setFocusedButton('back')} onBlur={() => setFocusedButton(null)} onPress={onBack} style={[styles.mobileHeaderButton, focusedButton === 'back' && styles.mobileHeaderFocused]}>
        <Text style={styles.mobileHeaderGlyph} accessibilityElementsHidden>{'\u2039'}</Text>
      </Pressable>
      <Text style={styles.mobileHeaderTitle}>Customer Details</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Edit Customer" focusable onFocus={() => setFocusedButton('edit')} onBlur={() => setFocusedButton(null)} onPress={onEdit} style={[styles.mobileHeaderButton, focusedButton === 'edit' && styles.mobileHeaderFocused]}>
        <Text style={styles.mobileHeaderGlyph} accessibilityElementsHidden>{'\u270E'}</Text>
      </Pressable>
    </View>
  );
}

function LoadingState() {
  return <View style={styles.state} accessibilityRole="progressbar"><ActivityIndicator color={Colors.accent} /><Text style={styles.stateText}>Loading customer details...</Text></View>;
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <Card style={styles.errorCard}>
    <Text style={styles.errorTitle}>Unable to load customer</Text>
    <Text style={styles.stateText}>{message}</Text>
    <Button title="Try again" onPress={onRetry} />
  </Card>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  shell: { flex: 1, minHeight: 0, backgroundColor: Colors.background },
  shellDesktop: { flexDirection: 'row' },
  main: { flex: 1, minWidth: 0, minHeight: 0 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: Spacing.md },
  scrollContentDesktop: { paddingVertical: Spacing.md },
  content: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: Spacing.sm, paddingBottom: Spacing.sm, gap: Spacing.sm },
  contentDesktop: { maxWidth: 1120, paddingHorizontal: Spacing.lg, gap: Spacing.md },
  mobileHeader: { minHeight: 56, flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.accent, paddingHorizontal: Spacing.sm },
  mobileHeaderButton: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  mobileHeaderGlyph: { color: Colors.surface, fontSize: 27, lineHeight: 32 },
  mobileHeaderTitle: { flex: 1, color: Colors.surface, fontSize: Typography.sizeMd, fontWeight: '700' },
  breadcrumb: { flexDirection: 'row', alignItems: 'center', minHeight: 24 },
  breadcrumbText: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  breadcrumbSlash: { color: Colors.textMuted, fontSize: Typography.sizeXs },
  breadcrumbCurrent: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '600' },
  desktopPageHeading: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md, marginBottom: Spacing.xs },
  titleGroup: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  backButton: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  backGlyph: { color: Colors.text, fontSize: 25 },
  desktopTitle: { color: Colors.text, fontSize: Typography.sizeXl, fontWeight: '700' },
  editButton: { minHeight: 42, paddingHorizontal: Spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.accent, backgroundColor: Colors.surface },
  editGlyph: { color: Colors.accentDark, fontSize: 17 },
  editText: { color: Colors.accentDark, fontSize: Typography.sizeSm, fontWeight: '600' },
  pressed: { opacity: 0.82 },
  focused: { boxShadow: '0px 0px 0px 3px rgba(176, 141, 60, 0.28)' },
  mobileHeaderFocused: { boxShadow: '0px 0px 0px 2px rgba(255, 255, 255, 0.75)' },
  sections: { gap: Spacing.sm },
  desktopOverview: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.sm },
  desktopBalance: { flex: 1.1, minWidth: 320 },
  lowerSections: { gap: Spacing.sm },
  lowerSectionsWide: { flexDirection: 'row', alignItems: 'stretch' },
  informationColumn: { minWidth: 0 },
  informationColumnWide: { flex: 0.9, minWidth: 240 },
  activityColumn: { minWidth: 0 },
  activityColumnWide: { flex: 1.6, minWidth: 320 },
  state: { minHeight: 300, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.lg },
  stateText: { color: Colors.textSecondary, fontSize: Typography.sizeSm, lineHeight: 21, textAlign: 'center' },
  errorCard: { alignItems: 'center', gap: Spacing.md, marginTop: Spacing.md },
  errorTitle: { color: Colors.text, fontSize: Typography.sizeLg, fontWeight: '700' },
});
