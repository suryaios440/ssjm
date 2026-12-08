import type { LedgerBalance, LedgerData, LedgerTransaction } from '@/features/ledger/types';

function atTime(date: Date, hour: number, minute: number) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute);
  return result;
}

function transaction(input: Omit<LedgerTransaction, 'saleItems'> & { saleItems?: LedgerTransaction['saleItems'] }): LedgerTransaction {
  return { ...input, saleItems: input.saleItems ?? [] };
}

/** In-memory UI preview only. These entries are never written to Firestore. */
export function createSampleLedger(toDate: Date, fromDate: Date): LedgerData {
  const latestDay = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
  const previousDay = new Date(latestDay.getFullYear(), latestDay.getMonth(), latestDay.getDate() - 1);
  const includePreviousDay = fromDate <= previousDay;
  const openingBalance: LedgerBalance = includePreviousDay
    ? { weight: 125.5, cashPaise: 4_500_000 }
    : { weight: 117.5, cashPaise: 4_700_000 };

  const transactions: LedgerTransaction[] = [
    transaction({
      id: 'sample-new-sale',
      type: 'NEW_SALE',
      transactionDate: atTime(latestDay, 10, 42),
      weightEffect: 8,
      cashEffect: 240_000,
      details: { 'Making Charge Rate': '\u20B9300.00 / KG', 'Making Charges': '\u20B92,400.00' },
      saleItems: [{ id: 'sample-sale-item-1', description: 'Gold items', grossWeight: 10, touch: 80, netWeight: 8 }],
    }),
    transaction({
      id: 'sample-rate-cut',
      type: 'RATE_CUT',
      transactionDate: atTime(latestDay, 11, 15),
      weightEffect: -2,
      cashEffect: 120_000,
      details: { 'Rate Cut Weight': '2.000 KG', Rate: '\u20B9600.00 / KG' },
    }),
    transaction({
      id: 'sample-cash-paid',
      type: 'CASH_PAID_RECEIVED',
      transactionDate: atTime(latestDay, 14, 30),
      weightEffect: 0,
      cashEffect: -300_000,
      details: { Amount: '\u20B93,000.00' },
    }),
  ];

  if (includePreviousDay) {
    transactions.push(
      transaction({
        id: 'sample-old-sale',
        type: 'OLD_SALE',
        transactionDate: atTime(previousDay, 9, 20),
        weightEffect: -8,
        cashEffect: 0,
        details: null,
        saleItems: [{ id: 'sample-old-sale-item-1', description: 'Returned gold items', grossWeight: 10, touch: 80, netWeight: 8 }],
      }),
      transaction({
        id: 'sample-cash-given',
        type: 'CASH_GIVEN',
        transactionDate: atTime(previousDay, 16, 0),
        weightEffect: 0,
        cashEffect: 200_000,
        details: { Amount: '\u20B92,000.00' },
      }),
    );
  }

  return {
    transactions,
    openingBalance,
    closingBalance: includePreviousDay
      ? { weight: 123.5, cashPaise: 4_760_000 }
      : { weight: 123.5, cashPaise: 4_760_000 },
  };
}
