import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { AuthScreen } from '@/features/auth/components/auth-screen';
import { AuthMethodTabs } from '@/features/auth/components/auth-method-tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authErrorMessage, signInEmail } from '@/features/auth/services/auth-service';
import { Colors } from '@/theme';
import { validateEmailLogin } from '@/features/auth/validation';
import { ROUTES } from '@/constants/routes';
import { keepLoadingVisible } from '@/utils/loading-feedback';

export default function EmailLoginScreen() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false); const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    const validationError = validateEmailLogin(email, password);
    if (validationError) { setError(validationError); return; }
    setLoading(true); setError('');
    const loadingStartedAt = Date.now();
    try { await signInEmail(email, password); router.replace(ROUTES.root); }
    catch (e) { setError(authErrorMessage(e)); }
    finally { await keepLoadingVisible(loadingStartedAt); setLoading(false); }
  }
  return <AuthScreen title="Welcome back" subtitle="Sign in to manage your ledger">
    <AuthMethodTabs active="email" />
    <Input label="Email" value={email} onChangeText={(value) => { setEmail(value); setError(''); }} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@example.com" />
    <Input label="Password" value={password} onChangeText={(value) => { setPassword(value); setError(''); }} secureTextEntry={!showPassword} autoComplete="password" placeholder="Enter your password" error={error || undefined} rightAccessory={
      <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} accessibilityState={{ selected: showPassword }} onPress={() => setShowPassword((v) => !v)} style={styles.eyeButton}>
        <Text style={styles.eye}>{showPassword ? '◉' : '◎'}</Text>
      </Pressable>
    } />
    <Link href={ROUTES.forgotPassword} style={styles.forgot}>Forgot password?</Link>
    <Button title={loading ? 'Signing in…' : 'Sign In'} onPress={submit} loading={loading} fullWidth />
  </AuthScreen>;
}
const styles = StyleSheet.create({ forgot: { color: Colors.accentDark, alignSelf: 'flex-end', fontWeight: '600', paddingVertical: 2 }, eyeButton: { minWidth: 38, minHeight: 42, alignItems: 'center', justifyContent: 'center' }, eye: { color: Colors.textSecondary, fontSize: 18 } });
