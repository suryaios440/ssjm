import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { AuthMethodTabs } from '@/features/auth/components/auth-method-tabs';
import { Button } from '@/components/ui/button';
import { authErrorMessage, createPhoneVerifier, requestPhoneCode } from '@/features/auth/services/auth-service';
import { isFirebaseConfigured } from '@/firebase/config';
import { DEFAULT_COUNTRY_CALLING_CODE } from '@/constants/app';
import { ROUTES } from '@/constants/routes';
import { validatePhoneLogin } from '@/features/auth/validation';
import { Colors, Spacing } from '@/theme';
import { keepLoadingVisible } from '@/utils/loading-feedback';

export default function PhoneLoginScreen() {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);
  const verifier = useRef<ReturnType<typeof createPhoneVerifier> | null>(null);

  async function sendCode() {
    setError('');
    const validationError = validatePhoneLogin(phone);
    if (validationError) { setError(validationError); return; }
    const digits = phone.replace(/\D/g, '');
    if (Platform.OS !== 'web') { setError('Phone OTP on mobile requires the Firebase native Authentication setup and a development build.'); return; }
    setLoading(true);
    const loadingStartedAt = Date.now();
    try {
      if (!isFirebaseConfigured) throw new Error('Firebase is not configured. Add your Firebase app values to the environment first.');
      verifier.current?.clear();
      verifier.current = createPhoneVerifier('phone-recaptcha');
      const phoneNumber = `${DEFAULT_COUNTRY_CALLING_CODE}${digits}`;
      await requestPhoneCode(phoneNumber, verifier.current);
      router.push({ pathname: ROUTES.otp, params: { phone: phoneNumber } });
    } catch (e) { verifier.current?.clear(); verifier.current = null; setError(authErrorMessage(e)); }
    finally { await keepLoadingVisible(loadingStartedAt); setLoading(false); }
  }

  return (
    <AuthScreen title="Welcome back" subtitle="Sign in to manage your ledger">
      <AuthMethodTabs active="phone" />
      <Text style={styles.inputLabel}>Mobile number</Text>
      <View style={[styles.phoneRow, phoneFocused && styles.phoneRowFocused, error && styles.phoneRowError]}>
        <View accessibilityLabel="Country code India, plus 91" style={styles.prefix}><Text style={styles.flag}>🇮🇳</Text><Text style={styles.prefixText}>{DEFAULT_COUNTRY_CALLING_CODE}</Text><Text style={styles.chevron}>⌄</Text></View>
        <TextInput value={phone} onChangeText={(value) => { setPhone(value.replace(/\D/g, '').slice(0, 10)); setError(''); }} onFocus={() => setPhoneFocused(true)} onBlur={() => setPhoneFocused(false)} keyboardType="phone-pad" placeholder="10-digit mobile number" placeholderTextColor={Colors.textSecondary} maxLength={10} accessibilityLabel="Mobile number" style={styles.phoneInput} />
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Button title={loading ? 'Sending code…' : 'Continue'} onPress={sendCode} loading={loading} fullWidth />
      <Text style={styles.helper}>We’ll send a verification code to your mobile number.</Text>
      <View nativeID="phone-recaptcha" />
      {!isFirebaseConfigured ? <Text style={styles.hint}>Firebase configuration is required before sign in.</Text> : null}
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  phoneRow: { height: 52, flexDirection: 'row', alignItems: 'center', gap: 0, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, backgroundColor: Colors.surface, overflow: 'hidden' },
  phoneRowFocused: { borderColor: Colors.inputFocus, boxShadow: '0px 0px 5px rgba(176, 141, 60, 0.14)' },
  phoneRowError: { borderColor: Colors.negative },
  prefix: { height: '100%', flexDirection: 'row', alignItems: 'center', gap: 7, borderRightWidth: 1, borderRightColor: Colors.border, paddingHorizontal: 11, backgroundColor: Colors.backgroundSecondary },
  flag: { fontSize: 16 }, chevron: { color: Colors.textSecondary, fontSize: 17, marginTop: -4 },
  phoneInput: { flex: 1, minWidth: 0, height: '100%', paddingHorizontal: 13, borderWidth: 0, backgroundColor: 'transparent', color: Colors.text, fontSize: 16, outlineWidth: 0 },
  inputLabel: { color: Colors.text, fontSize: 14, fontWeight: '600', marginBottom: -Spacing.sm },
  error: { color: Colors.negative, fontSize: 12 },
  prefixText: { color: Colors.text, fontSize: 15, fontWeight: '500' },
  helper: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: -2 },
  hint: { color: Colors.textSecondary, fontSize: 12, textAlign: 'center' },
});
