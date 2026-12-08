import { RecaptchaVerifier } from 'firebase/auth';

import { auth } from '@/firebase/config';

export function createPhoneVerifier(containerId: string): RecaptchaVerifier {
  if (!auth) throw new Error('Firebase is not configured. Add your Firebase app values to the environment first.');
  const container = document.getElementById(containerId);
  if (!container) throw new Error('Could not initialize phone verification. Please refresh and try again.');
  return new RecaptchaVerifier(auth, container, { size: 'invisible' });
}
