import { collection, doc, getDoc, getDocs, orderBy, query, where } from 'firebase/firestore';
import type { User } from 'firebase/auth';

import { requireFirestore } from '@/firebase/firestore';
import { callableErrorMessage, requireFirebaseFunctions } from '@/firebase/functions';
import type { Customer } from '@/features/customers/types';
import { getCurrentUserProfile } from '@/features/business/services/business-service';
import { httpsCallable } from 'firebase/functions';

export async function listCustomers(uid: string): Promise<Customer[]> {
  const profile = await getCurrentUserProfile(uid);
  if (!profile?.businessId) return [];

  const customersQuery = query(
    collection(requireFirestore(), 'customers'),
    where('businessId', '==', profile.businessId),
    where('active', '==', true),
    orderBy('name', 'asc'),
  );
  const snapshot = await getDocs(customersQuery);
  return snapshot.docs.map((customer) => customer.data() as Customer);
}

export async function getCustomerById(customerId: string): Promise<Customer | null> {
  if (!customerId.trim()) return null;
  const snapshot = await getDoc(doc(requireFirestore(), 'customers', customerId));
  return snapshot.exists() ? snapshot.data() as Customer : null;
}

export async function createCustomer(user: User, input: {
  name: string;
  mobile: string;
  address: string | null;
  openingWeight: number;
  openingCashPaise: number;
}) {
  void user;
  try {
    const createCustomer = httpsCallable<typeof input, { success: true; customerId: string }>(requireFirebaseFunctions(), 'createCustomer');
    const result = await createCustomer(input);
    return result.data.customerId;
  } catch (error) {
    throw new Error(callableErrorMessage(error, 'customer'));
  }
}
