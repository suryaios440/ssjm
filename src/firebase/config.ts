import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, initializeAuth, type Auth, type Persistence } from 'firebase/auth';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const firebaseConfigVariableNames = {
  apiKey: 'EXPO_PUBLIC_FIREBASE_API_KEY',
  authDomain: 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
  projectId: 'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
  storageBucket: 'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'EXPO_PUBLIC_FIREBASE_APP_ID',
} as const;

export const missingFirebaseConfig = Object.entries(firebaseConfigVariableNames)
  .filter(([key]) => !firebaseConfig[key as keyof typeof firebaseConfig])
  .map(([, variableName]) => variableName);

export const isFirebaseConfigured = missingFirebaseConfig.length === 0;

export const firebaseApp = isFirebaseConfigured
  ? getApps().length ? getApp() : initializeApp(firebaseConfig)
  : null;

function createAuth(): Auth | null {
  if (!firebaseApp) return null;
  if (Platform.OS === 'web') return getAuth(firebaseApp);
  try {
    const persistence = {
      type: 'LOCAL' as const,
      _isAvailable: async () => true,
      _set: async (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)),
      _get: async (key: string) => {
        const value = await AsyncStorage.getItem(key);
        return value ? JSON.parse(value) : null;
      },
      _remove: async (key: string) => AsyncStorage.removeItem(key),
      _addListener: () => undefined,
      _removeListener: () => undefined,
    } as unknown as Persistence;
    return initializeAuth(firebaseApp, { persistence });
  } catch {
    return getAuth(firebaseApp);
  }
}

export const auth = createAuth();

if (auth && process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === 'true') {
  const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST
    || (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1');
  connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true });
}
