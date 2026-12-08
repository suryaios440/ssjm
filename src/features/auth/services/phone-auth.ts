import type { RecaptchaVerifier } from 'firebase/auth';

export function createPhoneVerifier(_containerId: string): RecaptchaVerifier {
  throw new Error('Phone verification is not available on this platform.');
}
