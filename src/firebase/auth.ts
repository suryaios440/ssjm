import {
  ConfirmationResult,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth';
import { Platform } from 'react-native';

import { auth, isFirebaseConfigured } from './config';

let phoneConfirmation: ConfirmationResult | null = null;

export function requireAuth() {
  if (!auth || !isFirebaseConfigured) throw new Error('Firebase is not configured. Add the EXPO_PUBLIC_FIREBASE_* values to your environment.');
  return auth;
}

export async function signInEmail(email: string, password: string) {
  return signInWithEmailAndPassword(requireAuth(), email.trim(), password);
}

export async function registerEmail(email: string, password: string) {
  return createUserWithEmailAndPassword(requireAuth(), email.trim(), password);
}

export async function sendResetEmail(email: string) {
  return sendPasswordResetEmail(requireAuth(), email.trim());
}

export async function signOutUser() {
  return signOut(requireAuth());
}

export async function requestPhoneCode(phoneNumber: string, verifier: RecaptchaVerifier): Promise<ConfirmationResult> {
  if (Platform.OS !== 'web') throw new Error('Phone OTP on iOS and Android requires the Firebase native Authentication SDK and a development build.');
  phoneConfirmation = await signInWithPhoneNumber(requireAuth(), phoneNumber, verifier);
  return phoneConfirmation;
}

export async function confirmPhoneCode(code: string) {
  if (!phoneConfirmation) throw new Error('Request a new verification code to continue.');
  return phoneConfirmation.confirm(code);
}

export function authErrorMessage(error: unknown) {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
  const messages: Record<string, string> = {
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/invalid-verification-code': 'That code is incorrect. Check it and try again.',
    'auth/code-expired': 'That code has expired. Request a new one.',
    'auth/invalid-phone-number': 'Enter a valid mobile number with country code.',
    'auth/quota-exceeded': 'SMS quota exceeded. Please try again later.',
    'auth/operation-not-allowed': 'Enable this sign-in method in Firebase Authentication settings.',
  };
  if (code in messages) return messages[code];
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
