import { isValidIndianMobile } from '@/utils/phone';

export function validateCustomerName(value: string) {
  if (!value.trim()) return 'Customer name is required.';
  if (value.trim().length < 2) return 'Enter a valid customer name.';
  return '';
}

export function validateCustomerMobile(value: string) {
  if (!value.replace(/\D/g, '')) return 'Mobile number is required.';
  if (!isValidIndianMobile(value)) return 'Enter a valid mobile number.';
  return '';
}
