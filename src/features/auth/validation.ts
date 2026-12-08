import { normalizePhoneNumber } from '@/utils/phone';

export function validatePhoneLogin(value: string) {
  return normalizePhoneNumber(value).length === 10 ? '' : 'Enter a valid 10-digit mobile number.';
}

export function validateEmailLogin(email: string, password: string) {
  return email.trim() && password ? '' : 'Enter your email and password.';
}

export function validatePasswordReset(email: string) {
  return email.trim() ? '' : 'Enter your email address.';
}

export function validateOtp(code: string) {
  return code.length === 6 ? '' : 'Enter the six-digit verification code.';
}
