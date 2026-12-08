import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { OnboardingField } from '@/components/forms/onboarding-field';
import { OnboardingScreen } from '@/features/onboarding/components/onboarding-screen';
import { useAuth } from '@/features/auth/auth-provider';
import { createBusiness } from '@/features/business/services/business-service';
import { friendlyFirestoreError } from '@/features/onboarding/services/onboarding-service';
import { Colors, Radius, Spacing, Typography } from '@/theme';
import { keepLoadingVisible } from '@/utils/loading-feedback';
import { validateBusinessMobile, validateBusinessName } from '@/features/business/validation';
import { DEFAULT_COUNTRY_CALLING_CODE } from '@/constants/app';

export default function BusinessSetupScreen() {
  const { user, continueToFirstCustomer } = useAuth();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<{ name?: string; mobile?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (loading) return;
    setLoading(true);
    const started = Date.now();
    try {
      const trimmedName = name.trim();
      const digits = mobile.replace(/\D/g, '');
      const nextErrors: typeof errors = {};
      const nameError = validateBusinessName(trimmedName);
      const mobileError = validateBusinessMobile(digits);
      if (nameError) nextErrors.name = nameError;
      if (mobileError) nextErrors.mobile = mobileError;
      setErrors(nextErrors);
      if (nextErrors.name || nextErrors.mobile) return;
      if (!user) { setErrors({ form: 'Your session has expired. Please sign in again.' }); return; }

      await createBusiness(user, { name: trimmedName, mobile: `${DEFAULT_COUNTRY_CALLING_CODE}${digits}`, address: address.trim() || null });
      continueToFirstCustomer();
    } catch (error) {
      const serviceMessage = error instanceof Error && !('code' in error) ? error.message : friendlyFirestoreError(error);
      setErrors({ form: serviceMessage });
    } finally {
      await keepLoadingVisible(started);
      setLoading(false);
    }
  }

  return <OnboardingScreen title="Set up your business" subtitle="Let's get your ledger ready.">
    <OnboardingField label="Business Name" required value={name} onChangeText={(value) => { setName(value); setErrors((current) => ({ ...current, name: undefined, form: undefined })); }} placeholder="Sri Lakshmi Jewellery" autoCapitalize="words" returnKeyType="next" error={errors.name} />
    <OnboardingField label="Business Mobile Number" required value={mobile} onChangeText={(value) => { setMobile(value.replace(/\D/g, '').slice(0, 10)); setErrors((current) => ({ ...current, mobile: undefined, form: undefined })); }} placeholder="Enter mobile number" keyboardType="phone-pad" maxLength={10} error={errors.mobile} leftAccessory={<View style={styles.prefix}><Text style={styles.prefixText}>+91</Text></View>} />
    <OnboardingField label="Business Address" value={address} onChangeText={setAddress} placeholder="Enter business address" multiline textAlignVertical="top" style={styles.addressInput} />
    <View style={styles.settingsRow}>
      <View style={styles.setting}><Text style={styles.settingLabel}>CURRENCY</Text><Text style={styles.settingValue}>₹ INR</Text></View>
      <View style={styles.divider} />
      <View style={styles.setting}><Text style={styles.settingLabel}>WEIGHT</Text><Text style={styles.settingValue}>KG</Text></View>
    </View>
    {errors.form ? <Text accessibilityRole="alert" style={styles.error}>{errors.form}</Text> : null}
    <Button title={loading ? 'Creating business...' : 'Create Business'} onPress={submit} loading={loading} fullWidth />
  </OnboardingScreen>;
}

const styles = StyleSheet.create({
  prefix: { paddingLeft: Spacing.md, paddingRight: Spacing.sm, borderRightWidth: 1, borderRightColor: Colors.border, height: 50, justifyContent: 'center', backgroundColor: Colors.backgroundSecondary },
  prefixText: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '500' },
  addressInput: { minHeight: 84, paddingTop: 14 },
  settingsRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.md, backgroundColor: Colors.backgroundSecondary, paddingHorizontal: Spacing.md, marginTop: 2 },
  setting: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  settingLabel: { color: Colors.textSecondary, fontSize: 10, letterSpacing: 0.35 },
  settingValue: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  divider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', marginVertical: 9, backgroundColor: Colors.border },
  error: { color: Colors.negative, fontSize: Typography.sizeSm },
});
