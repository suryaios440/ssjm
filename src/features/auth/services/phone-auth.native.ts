import type { RecaptchaVerifier } from 'firebase/auth';

export function createPhoneVerifier(_containerId: string): RecaptchaVerifier {
  throw new Error('Phone OTP on iOS and Android requires the Firebase native Authentication SDK and a development build.');
}
