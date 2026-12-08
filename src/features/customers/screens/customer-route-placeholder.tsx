import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth/auth-provider';
import { Colors, Spacing, Typography } from '@/theme';

export default function CustomerRoutePlaceholder() {
  const { title = 'This section', customerId = '' } = useLocalSearchParams<{ title?: string; customerId?: string }>();
  const { finishFirstCustomer } = useAuth();
  const heading = typeof title === 'string' ? title : 'This section';
  const id = typeof customerId === 'string' ? customerId : '';

  function goBack() {
    if (id) {
      router.replace({ pathname: ROUTES.customerDetails, params: { customerId: id } });
      return;
    }
    finishFirstCustomer();
    router.replace(ROUTES.home);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>SSJM Ledger</Text>
      <Text style={styles.title}>{heading}</Text>
      <Text style={styles.message}>This screen is a placeholder and is not implemented yet.</Text>
      <Button title={id ? 'Back to Customer Details' : 'Back to Home'} onPress={goBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, gap: Spacing.md, backgroundColor: Colors.background },
  brand: { color: Colors.accentDark, fontSize: Typography.sizeSm, fontWeight: '700' },
  title: { color: Colors.text, fontSize: Typography.sizeXl, fontWeight: '700', textAlign: 'center' },
  message: { color: Colors.textSecondary, fontSize: Typography.sizeSm, textAlign: 'center' },
});
