import { Stack } from 'expo-router';

import { AuthProvider } from '@/features/auth/auth-provider';
import { AuthGuard } from '@/navigation/AuthGuard';
import { OnboardingGuard } from '@/navigation/OnboardingGuard';

export function RootLayout() {
  return <AuthProvider>
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(app)" />
      <Stack.Screen name="index" />
    </Stack>
    <AuthGuard />
    <OnboardingGuard />
  </AuthProvider>;
}
