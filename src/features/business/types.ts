import type { AuditTimestamps } from '@/types/firebase';

export type UserProfile = AuditTimestamps & {
  id: string;
  businessId: string;
  name: string;
  mobile: string;
  role: 'OWNER';
  active: boolean;
};

export type Business = AuditTimestamps & {
  id: string;
  name: string;
  ownerUserId: string;
  mobile: string;
  address: string | null;
  currency: 'INR';
  weightUnit: 'KG';
  active: boolean;
};
