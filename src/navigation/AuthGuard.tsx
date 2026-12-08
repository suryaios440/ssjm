import { usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-provider';
import { ROUTES } from '@/constants/routes';
import { Colors } from '@/theme';

const publicPaths = [ROUTES.login, ROUTES.emailLogin, ROUTES.forgotPassword, ROUTES.otp];

export function AuthGuard() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const isPublic = publicPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  useEffect(() => {
    if (!loading && !user && !isPublic) router.replace(ROUTES.login);
  }, [isPublic, loading, router, user]);

  if ((loading && !isPublic) || (!loading && !user && !isPublic)) {
    return <View style={styles.container}><ActivityIndicator color={Colors.accent} /></View>;
  }
  return null;
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
});
