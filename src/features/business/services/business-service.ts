import type { User } from 'firebase/auth';
import { collection, doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';

import { requireFirestore } from '@/firebase/firestore';
import type { Business, UserProfile } from '@/features/business/types';

export async function getCurrentUserProfile(uid: string): Promise<UserProfile | null> {
  const snapshot = await getDoc(doc(requireFirestore(), 'users', uid));
  return snapshot.exists() ? snapshot.data() as UserProfile : null;
}

export async function getBusinessById(businessId: string): Promise<Business | null> {
  const snapshot = await getDoc(doc(requireFirestore(), 'businesses', businessId));
  return snapshot.exists() ? snapshot.data() as Business : null;
}

export async function createBusiness(user: User, input: { name: string; mobile: string; address: string | null }) {
  const firestore = requireFirestore();
  const userRef = doc(firestore, 'users', user.uid);
  const businessRef = doc(collection(firestore, 'businesses'));

  return runTransaction(firestore, async (transaction) => {
    const profileSnapshot = await transaction.get(userRef);
    const existingProfile = profileSnapshot.exists() ? profileSnapshot.data() : {};
    const existingBusinessId = existingProfile.businessId;
    if (typeof existingBusinessId === 'string' && existingBusinessId.trim()) {
      const existingBusinessRef = doc(firestore, 'businesses', existingBusinessId);
      const existingBusiness = await transaction.get(existingBusinessRef);
      if (existingBusiness.exists() && existingBusiness.data().active === true) return existingBusinessId;
    }

    const now = serverTimestamp();
    const business: Omit<Business, 'createdAt' | 'updatedAt'> & { createdAt: ReturnType<typeof serverTimestamp>; updatedAt: ReturnType<typeof serverTimestamp> } = {
      id: businessRef.id,
      name: input.name,
      ownerUserId: user.uid,
      mobile: input.mobile,
      address: input.address,
      currency: 'INR',
      weightUnit: 'KG',
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    transaction.set(businessRef, business);
    transaction.set(userRef, {
      ...existingProfile,
      id: user.uid,
      businessId: businessRef.id,
      name: user.displayName ?? existingProfile.name ?? '',
      mobile: input.mobile,
      role: 'OWNER',
      active: true,
      createdAt: existingProfile.createdAt ?? now,
      updatedAt: now,
    }, { merge: true });
    return businessRef.id;
  });
}
