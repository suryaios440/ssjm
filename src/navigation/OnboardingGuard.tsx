import { usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-provider';
import { ROUTES } from '@/constants/routes';
import { Colors, Spacing } from '@/theme';

const publicPaths = [ROUTES.login, ROUTES.emailLogin, ROUTES.forgotPassword, ROUTES.otp];

export function OnboardingGuard() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, onboardingLoading, destination, onboardingError, refreshOnboarding } = useAuth();
  const isPublic = publicPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const isCustomerDetails = pathname.includes('/customer/');
  const isCustomerLedger = pathname.includes('/ledger/');
  const isNewTransaction = pathname === ROUTES.newTransaction;

  useEffect(() => {
    if (!user || loading || onboardingLoading || onboardingError || !destination) return;
    if (pathname === ROUTES.placeholder) return;
    if (destination === 'home' && (pathname === ROUTES.addCustomer || isCustomerLedger || isNewTransaction)) return;
    if (destination === 'customer-details' && (isCustomerDetails || isCustomerLedger || isNewTransaction)) return;
    const route = destination === 'add-customer'
      ? ROUTES.addCustomer
      : destination === 'business-setup'
        ? ROUTES.businessSetup
        : ROUTES.home;
    if (isPublic || pathname === '/' || pathname !== route) router.replace(route);
  }, [destination, isCustomerDetails, isCustomerLedger, isNewTransaction, isPublic, loading, onboardingError, onboardingLoading, pathname, router, user]);

  if (user && onboardingError) {
    return <View style={styles.errorContainer}>
      <Text style={styles.title}>Unable to load your business</Text>
      <Text style={styles.message}>{onboardingError}</Text>
      <Pressable accessibilityRole="button" onPress={() => void refreshOnboarding()} style={styles.retry}>
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
    </View>;
  }
  if (user && (onboardingLoading || (isPublic && !loading))) {
    return <View style={styles.container}><ActivityIndicator color={Colors.accent} /></View>;
  }
  return null;
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  errorContainer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, backgroundColor: Colors.background },
  title: { color: Colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  message: { maxWidth: 440, marginTop: Spacing.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  retry: { marginTop: Spacing.lg, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 22, backgroundColor: Colors.accent },
  retryText: { color: Colors.surface, fontWeight: '600' },
});
