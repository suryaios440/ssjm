import { httpsCallable } from 'firebase/functions';

import { callableErrorMessage, requireFirebaseFunctions } from '@/firebase/functions';
import type { TransactionSavePayload } from '@/features/transactions/types';

type CreateTransactionResponse = {
  success: true;
  transactionIds: string[];
  customerId: string;
  effectiveDate: string;
  closingBalance: { weight: number; cashPaise: number };
};

export async function saveTransactionDraft(payload: TransactionSavePayload): Promise<CreateTransactionResponse> {
  try {
    const createTransaction = httpsCallable<
      Omit<TransactionSavePayload, 'transactionDate'> & { transactionDate: string },
      CreateTransactionResponse
    >(requireFirebaseFunctions(), 'createTransaction');
    const result = await createTransaction({
      ...payload,
      transactionDate: payload.transactionDate.toISOString(),
    });
    if (!result.data.success || !result.data.transactionIds.length) {
      throw new Error('The server returned an incomplete transaction result.');
    }
    return result.data;
  } catch (error) {
    throw new Error(callableErrorMessage(error, 'transaction'));
  }
}
