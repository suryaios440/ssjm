import { parseAmount } from '@/features/transactions/utils/transaction-calculations';
import type { DraftFieldIssue, TransactionDraft } from '@/features/transactions/types';

function validateSaleItems(draftId: string, items: Extract<TransactionDraft, { type: 'NEW_SALE' | 'OLD_SALE' }>['saleItems'], issues: DraftFieldIssue[]) {
  if (!items.length) issues.push({ draftId, field: 'saleItems', message: 'Add at least one sale item.' });
  for (const item of items) {
    const gross = parseAmount(item.grossWeight);
    const touch = parseAmount(item.touch);
    if (item.grossWeight.trim() === '') issues.push({ draftId, itemId: item.id, field: 'grossWeight', message: 'Gross weight is required.' });
    else if (gross === null || gross <= 0) issues.push({ draftId, itemId: item.id, field: 'grossWeight', message: 'Enter a valid gross weight greater than 0.' });
    if (item.touch.trim() === '') issues.push({ draftId, itemId: item.id, field: 'touch', message: 'Touch is required.' });
    else if (touch === null || touch <= 0) issues.push({ draftId, itemId: item.id, field: 'touch', message: 'Touch must be greater than 0.' });
    else if (touch > 100) issues.push({ draftId, itemId: item.id, field: 'touch', message: 'Touch cannot exceed 100.' });
  }
}

export function validateTransactionDrafts(drafts: TransactionDraft[]): DraftFieldIssue[] {
  const issues: DraftFieldIssue[] = [];
  for (const draft of drafts) {
    switch (draft.type) {
      case 'NEW_SALE': {
        validateSaleItems(draft.id, draft.saleItems, issues);
        const rate = parseAmount(draft.makingChargeRate);
        if (rate === null) issues.push({ draftId: draft.id, field: 'makingChargeRate', message: 'Making charge rate is required.' });
        else if (rate < 0) issues.push({ draftId: draft.id, field: 'makingChargeRate', message: 'Making charge rate cannot be negative.' });
        break;
      }
      case 'OLD_SALE':
        validateSaleItems(draft.id, draft.saleItems, issues);
        break;
      case 'RATE_CUT': {
        const weight = parseAmount(draft.weight);
        const rate = parseAmount(draft.rate);
        if (draft.weight.trim() === '') issues.push({ draftId: draft.id, field: 'weight', message: 'Rate cut weight is required.' });
        else if (weight === null || weight <= 0) issues.push({ draftId: draft.id, field: 'weight', message: 'Enter a valid rate cut weight greater than 0.' });
        if (rate === null) issues.push({ draftId: draft.id, field: 'rate', message: 'Rate is required.' });
        else if (rate < 0) issues.push({ draftId: draft.id, field: 'rate', message: 'Rate cannot be negative.' });
        break;
      }
      case 'CASH_PAID_RECEIVED':
      case 'CASH_GIVEN': {
        const amount = parseAmount(draft.amount);
        if (draft.amount.trim() === '') issues.push({ draftId: draft.id, field: 'amount', message: 'Amount is required.' });
        else if (amount === null || amount <= 0) issues.push({ draftId: draft.id, field: 'amount', message: 'Amount must be greater than 0.' });
        break;
      }
    }
  }
  return issues;
}

