import type { AuditTimestamps } from '@/types/firebase';

export type Customer = AuditTimestamps & {
  id: string;
  businessId: string;
  customerCode: string;
  name: string;
  mobile: string | null;
  address: string | null;
  notes: null;
  currentWeightBalance: number;
  currentCashBalance: number;
  active: boolean;
};

export type OpeningBalanceAdjustment = AuditTimestamps & {
  id: string;
  businessId: string;
  customerId: string;
  effectiveDate: import('firebase/firestore').Timestamp;
  weightAmount: number;
  cashAmount: number;
  notes: null;
  status: 'ACTIVE';
  createdBy: string;
};
