export function parseWeight(value: string) {
  if (!value.trim()) return 0;
  if (!/^\d+(\.\d{1,3})?$/.test(value.trim())) return null;
  const weight = Number(value);
  return Number.isFinite(weight) ? weight : null;
}

export function roundWeight(value: number) {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function formatWeight(value: number) {
  return roundWeight(value).toFixed(3);
}
