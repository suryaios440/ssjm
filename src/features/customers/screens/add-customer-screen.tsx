import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { OnboardingField } from '@/components/forms/onboarding-field';
import { OnboardingScreen } from '@/features/onboarding/components/onboarding-screen';
import { useAuth } from '@/features/auth/auth-provider';
import { createCustomer } from '@/features/customers/services/customer-service';
import { friendlyFirestoreError } from '@/features/onboarding/services/onboarding-service';
import { Colors, Radius, Spacing, Typography } from '@/theme';
import { formatIndianRupees, normalizeCashInput, rupeesToPaise } from '@/utils/currency';
import { keepLoadingVisible } from '@/utils/loading-feedback';
import { parseWeight } from '@/utils/weight';
import { validateCustomerMobile, validateCustomerName } from '@/features/customers/validation';
import { DEFAULT_COUNTRY_CALLING_CODE } from '@/constants/app';
import { ROUTES } from '@/constants/routes';

function caretAfterEdit(previous: string, next: string, previousCaret: number) {
  let prefix = 0;
  while (prefix < previous.length && prefix < next.length && previous[prefix] === next[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < previous.length - prefix && suffix < next.length - prefix
    && previous[previous.length - suffix - 1] === next[next.length - suffix - 1]) suffix += 1;
  if (previousCaret < prefix) return previousCaret;
  return next.length - suffix;
}

function formatCaretPosition(formattedValue: string, rawPosition: number) {
  if (rawPosition <= 0) return 0;
  let rawCount = 0;
  for (let index = 0; index < formattedValue.length; index += 1) {
    if (formattedValue[index] !== ',') rawCount += 1;
    if (rawCount >= rawPosition) return index + 1;
  }
  return formattedValue.length;
}

function rawCaretPosition(formattedValue: string, visualPosition: number) {
  return formattedValue.slice(0, visualPosition).replace(/,/g, '').length;
}

export default function AddCustomerScreen() {
  const { user, finishFirstCustomer, viewCustomerDetails } = useAuth();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [weight, setWeight] = useState('');
  const [cash, setCash] = useState('');
  const [cashSelection, setCashSelection] = useState({ start: 0, end: 0 });
  const cashSelectionRef = useRef(cashSelection);
  const [errors, setErrors] = useState<{ name?: string; mobile?: string; weight?: string; cash?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);
  const [customerId, setCustomerId] = useState('');

  function resetForm() {
    setName(''); setMobile(''); setAddress(''); setWeight(''); setCash(''); setCashSelection({ start: 0, end: 0 }); setErrors({}); setCustomerId('');
  }

  function changeCash(value: string) {
    const nextCash = normalizeCashInput(value);
    const previousDisplay = formatIndianRupees(cash);
    const previousCaret = rawCaretPosition(previousDisplay, cashSelectionRef.current.start);
    const rawCaret = caretAfterEdit(cash, nextCash, previousCaret);
    const nextSelection = formatCaretPosition(formatIndianRupees(nextCash), rawCaret);
    const selection = { start: nextSelection, end: nextSelection };
    cashSelectionRef.current = selection;
    setCash(nextCash);
    setCashSelection(selection);
    setErrors((current) => ({ ...current, cash: undefined, form: undefined }));
  }

  async function submit() {
    if (loading || customerId) return;
    setLoading(true);
    const started = Date.now();
    try {
      const trimmedName = name.trim();
      const digits = mobile.replace(/\D/g, '');
      const weightAmount = parseWeight(weight);
      const cashAmount = rupeesToPaise(cash);
      const nextErrors: typeof errors = {};
      const nameError = validateCustomerName(trimmedName);
      const mobileError = validateCustomerMobile(digits);
      if (nameError) nextErrors.name = nameError;
      if (mobileError) nextErrors.mobile = mobileError;
      if (weightAmount === null) nextErrors.weight = 'Enter a valid opening weight with up to 3 decimal places.';
      if (cashAmount === null) nextErrors.cash = 'Enter a valid opening cash amount with up to 2 decimal places.';
      setErrors(nextErrors);
      if (nextErrors.name || nextErrors.mobile || nextErrors.weight || nextErrors.cash || weightAmount === null || cashAmount === null) return;
      if (!user) { setErrors({ form: 'Your session has expired. Please sign in again.' }); return; }

      const id = await createCustomer(user, {
        name: trimmedName,
        mobile: `${DEFAULT_COUNTRY_CALLING_CODE}${digits}`,
        address: address.trim() || null,
        openingWeight: weightAmount,
        openingCashPaise: cashAmount,
      });
      setCustomerId(id);
    } catch (error) {
      const message = error instanceof Error && !('code' in error) ? error.message : friendlyFirestoreError(error);
      setErrors({ form: message });
    } finally {
      await keepLoadingVisible(started);
      setLoading(false);
    }
  }

  return <OnboardingScreen title="Add Customer" subtitle="Create a customer profile for your ledger.">
    {customerId ? <View style={styles.success}>
      <View style={styles.successMark}><Text style={styles.successCheck}>✓</Text></View>
      <Text accessibilityRole="alert" style={styles.successTitle}>Customer created successfully</Text>
      <View style={styles.actions}>
        <Button title="View Customer" onPress={() => { viewCustomerDetails(); router.push({ pathname: ROUTES.customerDetails, params: { customerId } }); }} fullWidth />
        <Button title="Go to Home" variant="outline" onPress={() => { finishFirstCustomer(); router.replace(ROUTES.home); }} fullWidth />
        <Pressable accessibilityRole="button" onPress={resetForm} style={styles.addAnother}>
          <Text style={styles.link}>Add Another Customer</Text>
        </Pressable>
      </View>
    </View> : <>
      <OnboardingField label="Customer Name" required value={name} onChangeText={(value) => { setName(value); setErrors((current) => ({ ...current, name: undefined, form: undefined })); }} placeholder="Ravi Kumar" autoCapitalize="words" returnKeyType="next" error={errors.name} />
      <OnboardingField label="Mobile Number" required value={mobile} onChangeText={(value) => { setMobile(value.replace(/\D/g, '').slice(0, 10)); setErrors((current) => ({ ...current, mobile: undefined, form: undefined })); }} placeholder="Enter mobile number" keyboardType="phone-pad" maxLength={10} error={errors.mobile} leftAccessory={<View style={styles.prefix}><Text style={styles.prefixText}>+91</Text></View>} />
      <OnboardingField label="Address" value={address} onChangeText={setAddress} placeholder="Enter customer address" multiline textAlignVertical="top" style={styles.addressInput} />
      <Card style={styles.balanceCard}>
        <Text style={styles.balanceHeading}>Balance Details</Text>
        <Text style={styles.balanceSubtitle}>Set the customer&apos;s initial balance, if applicable.</Text>
        <OnboardingField label="Opening Weight (KG)" value={weight} onChangeText={(value) => { setWeight(value.replace(/[^\d.]/g, '')); setErrors((current) => ({ ...current, weight: undefined, form: undefined })); }} placeholder="0.000" keyboardType="decimal-pad" error={errors.weight} rightAccessory={<View style={styles.unit}><Text style={styles.unitText}>KG</Text></View>} />
        <OnboardingField
          label="Opening Cash"
          value={formatIndianRupees(cash)}
          onChangeText={changeCash}
          onSelectionChange={(event) => {
            const selection = event.nativeEvent.selection;
            cashSelectionRef.current = selection;
            setCashSelection(selection);
          }}
          selection={cashSelection}
          placeholder="0.00"
          keyboardType="decimal-pad"
          error={errors.cash}
          leftAccessory={<View style={styles.currency}><Text style={styles.currencyText}>₹</Text></View>}
        />
        <Text style={styles.balanceNote}>Opening balances are saved as the initial balance record.</Text>
      </Card>
      {errors.form ? <Text accessibilityRole="alert" style={styles.error}>{errors.form}</Text> : null}
      <Button title={loading ? 'Creating customer...' : 'Create Customer'} onPress={() => { void submit(); }} loading={loading} fullWidth />
    </>}
  </OnboardingScreen>;
}

const styles = StyleSheet.create({
  prefix: { paddingLeft: Spacing.md, paddingRight: Spacing.sm, borderRightWidth: 1, borderRightColor: Colors.border, height: 50, justifyContent: 'center', backgroundColor: Colors.backgroundSecondary },
  prefixText: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '500' },
  addressInput: { minHeight: 76, paddingTop: 13 },
  balanceCard: { gap: Spacing.md, padding: Spacing.md, backgroundColor: Colors.backgroundSecondary, borderColor: Colors.borderWarm },
  balanceHeading: { color: Colors.text, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  balanceSubtitle: { color: Colors.textSecondary, fontSize: Typography.sizeSm, lineHeight: 20, marginTop: -Spacing.sm },
  unit: { borderLeftWidth: 1, borderLeftColor: Colors.border, height: 50, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  unitText: { color: Colors.text, fontWeight: '600', fontSize: Typography.sizeSm },
  currency: { paddingLeft: Spacing.md, paddingRight: Spacing.sm, borderRightWidth: 1, borderRightColor: Colors.border, height: 50, justifyContent: 'center' },
  currencyText: { color: Colors.text, fontSize: Typography.sizeLg, fontWeight: '600' },
  balanceNote: { color: Colors.textSecondary, fontSize: 11, lineHeight: 16, marginTop: -Spacing.sm },
  error: { color: Colors.negative, fontSize: Typography.sizeSm },
  success: { alignItems: 'center', paddingVertical: Spacing.md },
  successMark: { width: 44, height: 44, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.positiveSubtle },
  successCheck: { color: Colors.positive, fontSize: 24, fontWeight: '700' },
  successTitle: { color: Colors.text, fontSize: Typography.sizeLg, fontWeight: '700', textAlign: 'center', marginTop: Spacing.md },
  actions: { width: '100%', gap: Spacing.md, marginTop: Spacing.lg },
  addAnother: { alignItems: 'center', paddingVertical: Spacing.sm },
  link: { color: Colors.accentDark, fontSize: Typography.sizeSm, fontWeight: '600' },
});
