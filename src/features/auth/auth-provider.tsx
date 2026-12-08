import { onAuthStateChanged, type User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { auth, isFirebaseConfigured } from '@/firebase/config';
import { friendlyFirestoreError, resolveOnboarding } from '@/features/onboarding/services/onboarding-service';
import type { AuthDestination, AuthState } from '@/features/auth/types';

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  configured: false,
  onboardingLoading: false,
  destination: null,
  onboardingError: '',
  refreshOnboarding: async () => undefined,
  continueToFirstCustomer: () => undefined,
  finishFirstCustomer: () => undefined,
  viewCustomerDetails: () => undefined,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [destination, setDestination] = useState<AuthDestination | null>(null);
  const [onboardingError, setOnboardingError] = useState('');
  const onboardingRequest = useRef(0);

  const refreshOnboarding = useCallback(async (nextUser?: User | null) => {
    const userToResolve = nextUser === undefined ? auth?.currentUser ?? null : nextUser;
    const requestId = ++onboardingRequest.current;
    if (!userToResolve) {
      setDestination(null);
      setOnboardingLoading(false);
      setOnboardingError('');
      return;
    }
    setOnboardingLoading(true);
    setOnboardingError('');
    try {
      const nextDestination = await resolveOnboarding(userToResolve);
      if (requestId === onboardingRequest.current) setDestination(nextDestination);
    } catch (error) {
      if (requestId === onboardingRequest.current) setOnboardingError(friendlyFirestoreError(error));
    } finally {
      if (requestId === onboardingRequest.current) setOnboardingLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!auth) {
      return;
    }
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setLoading(false);
      void refreshOnboarding(nextUser);
    });
  }, [refreshOnboarding]);

  const value = useMemo(() => ({
    user,
    loading,
    configured: isFirebaseConfigured,
    onboardingLoading,
    destination,
    onboardingError,
    refreshOnboarding,
    continueToFirstCustomer: () => { onboardingRequest.current += 1; setOnboardingLoading(false); setDestination('add-customer'); setOnboardingError(''); },
    finishFirstCustomer: () => { onboardingRequest.current += 1; setDestination('home'); },
    viewCustomerDetails: () => { onboardingRequest.current += 1; setDestination('customer-details'); },
  }), [user, loading, onboardingLoading, destination, onboardingError, refreshOnboarding]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
