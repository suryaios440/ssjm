import type { User } from 'firebase/auth';

import { getBusinessById, getCurrentUserProfile } from '@/features/business/services/business-service';

export function friendlyFirestoreError(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  if (code === 'app/onboarding-timeout') return 'Loading your business details timed out. Check your connection and Firestore setup, then try again.';
  if (code.includes('permission-denied')) return 'Firestore denied this request. Deploy the latest rules from firebase/firestore.rules and try again.';
  if (code.includes('unauthenticated')) return 'Your session has expired. Please sign in again.';
  if (code.includes('unavailable') || code.includes('deadline-exceeded')) return 'Could not connect to the server. Check your connection and try again.';
  if (code.includes('failed-precondition')) return 'Firestore is not ready for this request. Check the Firebase Console setup.';
  if (code.includes('not-found')) return 'Your business profile could not be found. Return to Home and try again.';
  if (code) return `Could not save your information (${code}). Please try again.`;
  return 'Something went wrong while saving your information. Please try again.';
}

export async function resolveOnboarding(user: User): Promise<'business-setup' | 'home'> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const lookup = (async () => {
    const profile = await getCurrentUserProfile(user.uid);
    if (!profile || typeof profile.businessId !== 'string' || !profile.businessId.trim()) return 'business-setup' as const;
    const business = await getBusinessById(profile.businessId);
    return business?.active === true ? 'home' as const : 'business-setup' as const;
  })();
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error('Onboarding lookup timed out'), { code: 'app/onboarding-timeout' })), 12_000);
  });
  try {
    return await Promise.race([lookup, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
