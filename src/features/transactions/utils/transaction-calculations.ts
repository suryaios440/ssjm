import type { OpeningBalance, SaleItemDraft, TransactionDraft, TransactionEffect } from '@/features/transactions/types';

export function parseAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed || !/^\d+(?:\.\d*)?$/.test(trimmed)) return null;
  const amount = Number(trimmed);
  return Number.isFinite(amount) ? amount : null;
}

export function calculateNetWeight(grossWeight: number, touch: number): number {
  return grossWeight * touch / 100;
}

export function calculateSaleItem(item: SaleItemDraft) {
  const grossWeight = parseAmount(item.grossWeight);
  const touch = parseAmount(item.touch);
  const netWeight = grossWeight !== null && touch !== null ? calculateNetWeight(grossWeight, touch) : null;
  return { grossWeight, touch, netWeight };
}

export function calculateNewSaleTotals(saleItems: SaleItemDraft[], makingChargeRate: string) {
  const items = saleItems.map(calculateSaleItem);
  const grossWeight = items.reduce((total, item) => total + (item.grossWeight ?? 0), 0);
  const netWeight = items.reduce((total, item) => total + (item.netWeight ?? 0), 0);
  const rate = parseAmount(makingChargeRate) ?? 0;
  const makingChargesPaise = Math.round(grossWeight * rate * 100);
  return { grossWeight, netWeight, makingChargesPaise };
}

export function calculateRateCutCash(rateCutWeight: string, rate: string): number {
  const weight = parseAmount(rateCutWeight) ?? 0;
  const ratePerKg = parseAmount(rate) ?? 0;
  return Math.round(weight * ratePerKg * 100);
}

export function calculateTransactionEffect(draft: TransactionDraft): TransactionEffect {
  switch (draft.type) {
    case 'NEW_SALE': {
      const totals = calculateNewSaleTotals(draft.saleItems, draft.makingChargeRate);
      return { weight: totals.netWeight, cashPaise: totals.makingChargesPaise };
    }
    case 'OLD_SALE': {
      const netWeight = draft.saleItems.reduce((total, item) => total + (calculateSaleItem(item).netWeight ?? 0), 0);
      return { weight: -netWeight, cashPaise: 0 };
    }
    case 'RATE_CUT': {
      const weight = parseAmount(draft.weight) ?? 0;
      return { weight: -weight, cashPaise: calculateRateCutCash(draft.weight, draft.rate) };
    }
    case 'CASH_PAID_RECEIVED':
      return { weight: 0, cashPaise: -Math.round((parseAmount(draft.amount) ?? 0) * 100) };
    case 'CASH_GIVEN':
      return { weight: 0, cashPaise: Math.round((parseAmount(draft.amount) ?? 0) * 100) };
  }
}

export function calculateEstimatedClosingBalance(openingBalance: OpeningBalance, drafts: TransactionDraft[]): OpeningBalance {
  const total = drafts.reduce((balance, draft) => {
    const effect = calculateTransactionEffect(draft);
    return { weight: balance.weight + effect.weight, cashPaise: balance.cashPaise + effect.cashPaise };
  }, { weight: openingBalance.weight, cashPaise: openingBalance.cashPaise });
  return { weight: Math.round(total.weight * 1000) / 1000, cashPaise: total.cashPaise };
}

