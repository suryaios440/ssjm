export const typography = {
  family: 'System',
  screenTitle: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24 },
  bodyMedium: { fontSize: 16, lineHeight: 24, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 18 },
  button: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  balanceLarge: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  balanceMedium: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
} as const;

export const Typography = {
  family: typography.family,
  sizeXs: typography.caption.fontSize,
  sizeSm: 14,
  sizeMd: typography.body.fontSize,
  sizeLg: typography.sectionTitle.fontSize,
  sizeXl: typography.screenTitle.fontSize,
} as const;
