import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

import { firebaseApp } from './config';

export const db: Firestore | null = firebaseApp ? getFirestore(firebaseApp) : null;

if (db && process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === 'true') {
  const host = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST
    || (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1');
  connectFirestoreEmulator(db, host, 8080);
}

export function requireFirestore(): Firestore {
  if (!db) throw new Error('Firebase is not configured. Add the EXPO_PUBLIC_FIREBASE_* values to your environment.');
  return db;
}
