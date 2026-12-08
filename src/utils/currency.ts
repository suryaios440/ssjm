export function normalizeCashInput(value: string) {
  const cleaned = value.replace(/[^\d.]/g, '');
  const decimalIndex = cleaned.indexOf('.');
  if (decimalIndex < 0) return cleaned;
  const rupees = cleaned.slice(0, decimalIndex) || '0';
  const fraction = cleaned.slice(decimalIndex + 1).replace(/\./g, '');
  return `${rupees}.${fraction}`;
}

export function formatIndianRupees(value: string) {
  if (!value) return '';
  const [rupees, fraction] = value.split('.');
  const groupedRupees = rupees.length <= 3
    ? rupees
    : `${rupees.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',')},${rupees.slice(-3)}`;
  return fraction === undefined ? groupedRupees : `${groupedRupees}.${fraction}`;
}

export function rupeesToPaise(value: string) {
  const normalized = normalizeCashInput(value).replace(/\.$/, '');
  if (!normalized) return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const [rupees, fraction = ''] = normalized.split('.');
  const paise = Number(rupees) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(paise) ? paise : null;
}
