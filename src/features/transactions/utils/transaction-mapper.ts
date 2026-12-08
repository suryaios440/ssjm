import { parseAmount } from '@/features/transactions/utils/transaction-calculations';
import type { TransactionDraft, TransactionDraftInput } from '@/features/transactions/types';

function requiredAmount(value: string, label: string) {
  const amount = parseAmount(value);
  if (amount === null) throw new Error(`${label} is not a valid number.`);
  return amount;
}

function toPaise(rupees: number) {
  return Math.round(rupees * 100);
}

/** Maps validated UI values to a typed request. The trusted server still recalculates every derived value. */
export function mapDraftsToSaveInput(drafts: TransactionDraft[]): TransactionDraftInput[] {
  return drafts.map((draft) => {
    switch (draft.type) {
      case 'NEW_SALE':
        return {
          transactionTypeId: 'NEW_SALE',
          saleItems: draft.saleItems.map((item) => ({ grossWeight: requiredAmount(item.grossWeight, 'Gross weight'), touch: requiredAmount(item.touch, 'Touch') })),
          makingChargeRatePaisePerKg: toPaise(requiredAmount(draft.makingChargeRate, 'Making charge rate')),
        };
      case 'OLD_SALE':
        return {
          transactionTypeId: 'OLD_SALE',
          saleItems: draft.saleItems.map((item) => ({ grossWeight: requiredAmount(item.grossWeight, 'Gross weight'), touch: requiredAmount(item.touch, 'Touch') })),
        };
      case 'RATE_CUT':
        return { transactionTypeId: 'RATE_CUT', rateCutWeight: requiredAmount(draft.weight, 'Rate cut weight'), ratePaisePerKg: toPaise(requiredAmount(draft.rate, 'Rate')) };
      case 'CASH_PAID_RECEIVED':
        return { transactionTypeId: 'CASH_PAID_RECEIVED', amountPaise: toPaise(requiredAmount(draft.amount, 'Amount')) };
      case 'CASH_GIVEN':
        return { transactionTypeId: 'CASH_GIVEN', amountPaise: toPaise(requiredAmount(draft.amount, 'Amount')) };
    }
  });
}

