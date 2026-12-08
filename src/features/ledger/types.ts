export type LedgerTransactionType =
  | 'NEW_SALE'
  | 'OLD_SALE'
  | 'RATE_CUT'
  | 'CASH_PAID_RECEIVED'
  | 'CASH_GIVEN'
  | 'BALANCE_ADJUSTMENT'
  | 'UNKNOWN';

export type LedgerTransaction = {
  id: string;
  type: LedgerTransactionType;
  transactionDate: Date;
  weightEffect: number | null;
  cashEffect: number | null;
  details: Record<string, string | number> | null;
  saleItems: LedgerSaleItem[];
};

export type LedgerSaleItem = {
  id: string;
  description: string | null;
  grossWeight: number | null;
  touch: number | null;
  netWeight: number | null;
};

export type LedgerBalance = {
  weight: number;
  cashPaise: number;
};

export type LedgerData = {
  transactions: LedgerTransaction[];
  openingBalance: LedgerBalance | null;
  closingBalance: LedgerBalance | null;
};

export type LedgerDay = {
  date: string;
  transactions: LedgerTransaction[];
  weightEffect: number | null;
  cashEffect: number | null;
  dailyBalance: LedgerBalance | null;
};
