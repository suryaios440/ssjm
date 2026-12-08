import { isValidIndianMobile } from '@/utils/phone';

export function validateBusinessName(value: string) {
  if (!value.trim()) return 'Business name is required.';
  if (value.trim().length < 2) return 'Enter a valid business name.';
  return '';
}

export function validateBusinessMobile(value: string) {
  if (!value.replace(/\D/g, '')) return 'Business mobile number is required.';
  if (!isValidIndianMobile(value)) return 'Enter a valid mobile number.';
  return '';
}
