import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { Button } from '@/components/ui/button';
import { authErrorMessage, confirmPhoneCode, createPhoneVerifier, requestPhoneCode } from '@/features/auth/services/auth-service';
import { auth, isFirebaseConfigured } from '@/firebase/config';
import { ROUTES } from '@/constants/routes';
import { Colors, Radius, Spacing } from '@/theme';
import { keepLoadingVisible } from '@/utils/loading-feedback';
import { validateOtp } from '@/features/auth/validation';

const RESEND_SECONDS = 30;

export default function OtpScreen() {
  const { phone = '' } = useLocalSearchParams<{ phone: string }>();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const refs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(timer);
  }, []);

  function changeDigit(index: number, value: string) {
    const onlyDigits = value.replace(/\D/g, '');
    if (onlyDigits.length > 1) {
      const next = onlyDigits.slice(0, 6).split('');
      setDigits(Array.from({ length: 6 }, (_, i) => next[i] ?? ''));
      refs.current[Math.min(next.length, 5)]?.focus();
      setError('');
      return;
    }
    const next = [...digits]; next[index] = onlyDigits;
    setDigits(next); setError('');
    if (onlyDigits && index < 5) refs.current[index + 1]?.focus();
  }

  async function verify() {
    const code = digits.join('');
    const validationError = validateOtp(code);
    if (validationError) { setError(validationError); return; }
    setBusy(true); setError('');
    const loadingStartedAt = Date.now();
    try { await confirmPhoneCode(code); router.replace(ROUTES.root); }
    catch (e) { setError(authErrorMessage(e)); }
    finally { await keepLoadingVisible(loadingStartedAt); setBusy(false); }
  }

  async function resend() {
    if (seconds > 0 || !auth || !isFirebaseConfigured) return;
    if (Platform.OS !== 'web') { setError('Phone OTP on mobile requires the Firebase native Authentication setup and a development build.'); return; }
    setBusy(true); setError('');
    try {
      const verifier = createPhoneVerifier('otp-recaptcha');
      await requestPhoneCode(phone, verifier);
      setSeconds(RESEND_SECONDS); setDigits(['', '', '', '', '', '']); refs.current[0]?.focus();
    } catch (e) { setError(authErrorMessage(e)); }
    finally { setBusy(false); }
  }

  const maskedPhone = phone.length > 4 ? `${phone.slice(0, 3)} ••• ••${phone.slice(-2)}` : phone;
  return (
    <AuthScreen title="Verify your mobile number" subtitle={`We sent a 6-digit verification code to ${maskedPhone}.`} footer={<Pressable accessibilityRole="button" onPress={() => router.replace(ROUTES.login)}><Text style={styles.link}>Change mobile number</Text></Pressable>}>
      <Link href={ROUTES.login} style={styles.backLink}>← Back to login</Link>
      <View style={styles.boxes}>
        {digits.map((digit, index) => (
          <View key={index} style={[styles.boxFrame, focusedIndex === index && styles.boxFrameFocused]}>
            <TextInput
              ref={(ref) => { refs.current[index] = ref; }}
              value={digit}
              onChangeText={(value) => changeDigit(index, value)}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex((current) => current === index ? null : current)}
              onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Backspace' && !digits[index] && index > 0) refs.current[index - 1]?.focus(); }}
              keyboardType="number-pad"
              maxLength={6}
              selectTextOnFocus
              accessibilityLabel={`Verification digit ${index + 1}`}
              style={styles.boxInput}
            />
          </View>
        ))}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Button title={busy ? 'Verifying…' : 'Verify OTP'} onPress={verify} loading={busy} fullWidth />
      <Pressable disabled={seconds > 0 || busy} onPress={resend} accessibilityRole="button"><Text style={[styles.resend, (seconds > 0 || busy) && styles.disabled]}>{seconds > 0 ? `Resend OTP in ${seconds}s` : 'Resend OTP'}</Text></Pressable>
      <View style={styles.orRow}><View style={styles.orLine} /><Text style={styles.orText}>or</Text><View style={styles.orLine} /></View>
      <View nativeID="otp-recaptcha" />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', gap: Spacing.sm, justifyContent: 'center' },
  boxFrame: { flex: 1, maxWidth: 52, minWidth: 0, height: 52, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, backgroundColor: Colors.surface },
  boxFrameFocused: { borderWidth: 2, borderColor: Colors.inputFocus, boxShadow: '0px 0px 5px rgba(176, 141, 60, 0.16)' },
  boxInput: { width: '100%', height: '100%', borderWidth: 0, borderRadius: Radius.md, backgroundColor: 'transparent', color: Colors.text, textAlign: 'center', fontSize: 20, fontWeight: '600', outlineWidth: 0 },
  error: { color: Colors.negative, fontSize: 12 }, link: { color: Colors.accentDark, fontWeight: '600', paddingVertical: 4 },
  backLink: { color: Colors.textSecondary, fontSize: 14, alignSelf: 'flex-start', paddingVertical: 2 },
  resend: { color: Colors.accentDark, textAlign: 'center', fontWeight: '600', paddingVertical: 3 }, disabled: { color: Colors.textSecondary },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, orLine: { height: StyleSheet.hairlineWidth, flex: 1, backgroundColor: Colors.border }, orText: { color: Colors.textSecondary, fontSize: 13 },
});
