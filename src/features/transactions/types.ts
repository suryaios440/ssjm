export type SaleItemDraft = {
  id: string;
  grossWeight: string;
  touch: string;
};

type SaleDraftBase = {
  id: string;
  saleItems: SaleItemDraft[];
};

export type NewSaleDraft = SaleDraftBase & {
  type: 'NEW_SALE';
  makingChargeRate: string;
};

export type OldSaleDraft = SaleDraftBase & {
  type: 'OLD_SALE';
};

export type RateCutDraft = {
  id: string;
  type: 'RATE_CUT';
  weight: string;
  rate: string;
};

export type CashPaidReceivedDraft = {
  id: string;
  type: 'CASH_PAID_RECEIVED';
  amount: string;
};

export type CashGivenDraft = {
  id: string;
  type: 'CASH_GIVEN';
  amount: string;
};

export type TransactionDraft = NewSaleDraft | OldSaleDraft | RateCutDraft | CashPaidReceivedDraft | CashGivenDraft;

export type OpeningBalance = { weight: number; cashPaise: number };
export type TransactionEffect = { weight: number; cashPaise: number };
export type DraftFieldIssue = { draftId: string; itemId?: string; field: string; message: string };

export type TransactionDraftInput =
  | { transactionTypeId: 'NEW_SALE'; saleItems: { grossWeight: number; touch: number }[]; makingChargeRatePaisePerKg: number }
  | { transactionTypeId: 'OLD_SALE'; saleItems: { grossWeight: number; touch: number }[] }
  | { transactionTypeId: 'RATE_CUT'; rateCutWeight: number; ratePaisePerKg: number }
  | { transactionTypeId: 'CASH_PAID_RECEIVED'; amountPaise: number }
  | { transactionTypeId: 'CASH_GIVEN'; amountPaise: number };

export type TransactionSavePayload = {
  clientRequestId: string;
  businessId: string;
  customerId: string;
  transactionDate: Date;
  transactions: TransactionDraftInput[];
};

