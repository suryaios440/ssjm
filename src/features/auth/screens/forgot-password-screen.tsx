import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authErrorMessage, sendResetEmail } from '@/features/auth/services/auth-service';
import { Colors } from '@/theme';
import { validatePasswordReset } from '@/features/auth/validation';
import { ROUTES } from '@/constants/routes';
import { keepLoadingVisible } from '@/utils/loading-feedback';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState(''); const [loading, setLoading] = useState(false);
  const [error, setError] = useState(''); const [sent, setSent] = useState(false);
  async function send() {
    const validationError = validatePasswordReset(email);
    if (validationError) { setError(validationError); return; }
    setLoading(true); setError(''); setSent(false);
    const loadingStartedAt = Date.now();
    try { await sendResetEmail(email); setSent(true); }
    catch (e) { setError(authErrorMessage(e)); }
    finally { await keepLoadingVisible(loadingStartedAt); setLoading(false); }
  }
  return <AuthScreen title="Reset your password" subtitle="Enter your email address and we'll send instructions to reset your password." footer={<Link href={ROUTES.emailLogin} style={styles.link}>←  Back to Sign In</Link>}>
    <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@example.com" error={error || undefined} />
    {sent ? <Text style={styles.success}>If an account exists for this email, a reset link has been sent.</Text> : null}
    <Button title={loading ? 'Sending…' : 'Send Reset Link'} onPress={send} loading={loading} fullWidth />
  </AuthScreen>;
}
const styles = StyleSheet.create({ link: { color: Colors.accent, fontWeight: '600' }, success: { color: Colors.positive } });
