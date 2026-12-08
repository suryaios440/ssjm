import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';
import { Platform } from 'react-native';

import { firebaseApp } from './config';

const FUNCTIONS_REGION = 'us-central1';
const EMULATORS_ENABLED = process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === 'true';
const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST
  || (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1');

export const functions: Functions | null = firebaseApp ? getFunctions(firebaseApp, FUNCTIONS_REGION) : null;

if (functions && EMULATORS_ENABLED) {
  connectFunctionsEmulator(functions, emulatorHost, 5001);
}

export function requireFirebaseFunctions(): Functions {
  if (!functions) throw new Error('Firebase is not configured. Add the EXPO_PUBLIC_FIREBASE_* values to your environment.');
  return functions;
}

export function callableErrorMessage(error: unknown, action: 'transaction' | 'customer') {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  if (code.endsWith('/unauthenticated')) return 'Your session has expired. Please sign in again.';
  if (code.endsWith('/permission-denied')) return 'Your account does not have permission to do this.';
  if (code.endsWith('/not-found')) return action === 'customer' ? 'The customer or business could not be found.' : 'The customer could not be found.';
  if (code.endsWith('/invalid-argument')) return error instanceof Error ? error.message : 'Check the entered values and try again.';
  if (code.endsWith('/failed-precondition')) return error instanceof Error ? error.message : 'The business or customer is not available.';
  if (code.endsWith('/already-exists')) return 'This save request was already used. Review your transaction and try again.';
  if (code.endsWith('/resource-exhausted')) return error instanceof Error ? error.message : 'There is too much history to update in one save.';
  if (code.endsWith('/unavailable') || code.endsWith('/deadline-exceeded')) return 'Could not connect to the server. Check your connection and try again.';
  if (error instanceof Error && !code) return error.message;
  return action === 'customer'
    ? 'We could not create the customer. Please try again.'
    : 'We could not save the transaction. Please try again.';
}
