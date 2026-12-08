export function normalizePhoneNumber(value: string) {
  return value.replace(/\D/g, '');
}

export function isValidIndianMobile(value: string) {
  return /^[6-9]\d{9}$/.test(normalizePhoneNumber(value));
}
