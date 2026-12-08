import { Timestamp, collection, doc, getDoc, getDocs, limit, orderBy, query, where } from 'firebase/firestore';

import { requireFirestore } from '@/firebase/firestore';
import type { LedgerBalance, LedgerData, LedgerSaleItem, LedgerTransaction, LedgerTransactionType } from '@/features/ledger/types';

const transactionTypes = new Set<LedgerTransactionType>([
  'NEW_SALE', 'OLD_SALE', 'RATE_CUT', 'CASH_PAID_RECEIVED', 'CASH_GIVEN', 'BALANCE_ADJUSTMENT',
]);

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date && Number.isFinite(value.getTime())) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date : null;
  }
  return null;
}

function readDetails(value: unknown): Record<string, string | number> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value).filter(([, item]) => typeof item === 'string' || typeof item === 'number');
  return entries.length ? Object.fromEntries(entries) : null;
}

function readTransaction(id: string, data: Record<string, unknown>): LedgerTransaction | null {
  const transactionDate = toDate(data.transactionDate);
  if (!transactionDate) return null;
  const rawType = typeof data.transactionTypeId === 'string' ? data.transactionTypeId.toUpperCase() : '';
  const type = transactionTypes.has(rawType as LedgerTransactionType) ? rawType as LedgerTransactionType : 'UNKNOWN';
  return {
    id,
    type,
    transactionDate,
    weightEffect: typeof data.weightEffect === 'number' ? data.weightEffect : null,
    cashEffect: typeof data.cashEffect === 'number' ? data.cashEffect : null,
    details: readDetails(data.details),
    saleItems: [],
  };
}

async function getSaleItems(businessId: string, transactionIds: string[]): Promise<Map<string, LedgerSaleItem[]>> {
  const byTransaction = new Map<string, LedgerSaleItem[]>();
  if (!transactionIds.length) return byTransaction;
  const firestore = requireFirestore();
  const saleItemsCollection = collection(firestore, 'saleItems');
  for (let offset = 0; offset < transactionIds.length; offset += 30) {
    const batch = transactionIds.slice(offset, offset + 30);
    const saleItemsQuery = query(saleItemsCollection, where('businessId', '==', businessId), where('transactionId', 'in', batch), orderBy('lineNumber', 'asc'));
    const snapshot = await getDocs(saleItemsQuery);
    for (const itemSnapshot of snapshot.docs) {
      const data = itemSnapshot.data();
      const item: LedgerSaleItem = {
        id: itemSnapshot.id,
        description: typeof data.description === 'string' ? data.description : typeof data.name === 'string' ? data.name : null,
        grossWeight: typeof data.grossWeight === 'number' ? data.grossWeight : null,
        touch: typeof data.touch === 'number' ? data.touch : null,
        netWeight: typeof data.netWeight === 'number' ? data.netWeight : null,
      };
      const transactionId = typeof data.transactionId === 'string' ? data.transactionId : '';
      if (transactionId) byTransaction.set(transactionId, [...(byTransaction.get(transactionId) ?? []), item]);
    }
  }
  return byTransaction;
}

function adjustmentBalance(data: Record<string, unknown>, beforeDate: Date): LedgerBalance | null {
  const effectiveDate = toDate(data.effectiveDate);
  if (!effectiveDate) return null;
  if (effectiveDate >= beforeDate) return { weight: 0, cashPaise: 0 };
  const weight = data.weightAmount;
  const cashPaise = data.cashAmount;
  if (typeof weight !== 'number' || typeof cashPaise !== 'number') return null;
  return { weight, cashPaise };
}

function addEffects(balance: LedgerBalance, transactions: LedgerTransaction[]): LedgerBalance | null {
  let weight = balance.weight;
  let cashPaise = balance.cashPaise;
  for (const transaction of transactions) {
    if (transaction.weightEffect === null || transaction.cashEffect === null) return null;
    weight += transaction.weightEffect;
    cashPaise += transaction.cashEffect;
  }
  return { weight: Number(weight.toFixed(3)), cashPaise: Math.round(cashPaise) };
}

export async function getCustomerLedger(input: {
  businessId: string;
  customerId: string;
  fromDate: Date;
  toDate: Date;
}): Promise<LedgerData> {
  const firestore = requireFirestore();
  const from = new Date(input.fromDate.getFullYear(), input.fromDate.getMonth(), input.fromDate.getDate());
  const toExclusive = new Date(input.toDate.getFullYear(), input.toDate.getMonth(), input.toDate.getDate() + 1);
  const transactionsCollection = collection(firestore, 'transactions');
  const selectedRangeQuery = query(
    transactionsCollection,
    where('businessId', '==', input.businessId),
    where('customerId', '==', input.customerId),
    where('transactionDate', '>=', Timestamp.fromDate(from)),
    where('transactionDate', '<', Timestamp.fromDate(toExclusive)),
    orderBy('transactionDate', 'asc'),
  );
  const earlierTransactionQuery = query(
    transactionsCollection,
    where('businessId', '==', input.businessId),
    where('customerId', '==', input.customerId),
    where('transactionDate', '<', Timestamp.fromDate(from)),
    orderBy('transactionDate', 'desc'),
    limit(1),
  );
  const [selectedSnapshot, earlierSnapshot, adjustmentSnapshot] = await Promise.all([
    getDocs(selectedRangeQuery),
    getDocs(earlierTransactionQuery),
    getDoc(doc(firestore, 'openingBalanceAdjustments', input.customerId)),
  ]);
  const transactions = selectedSnapshot.docs
    .map((snapshot) => readTransaction(snapshot.id, snapshot.data()))
    .filter((transaction): transaction is LedgerTransaction => transaction !== null)
    .sort((left, right) => left.transactionDate.getTime() - right.transactionDate.getTime());
  const saleTransactionIds = transactions.filter((item) => item.type === 'NEW_SALE' || item.type === 'OLD_SALE').map((item) => item.id);
  const saleItemsByTransaction = await getSaleItems(input.businessId, saleTransactionIds);
  for (const transaction of transactions) transaction.saleItems = saleItemsByTransaction.get(transaction.id) ?? [];
  const adjustmentData = adjustmentSnapshot.exists() ? adjustmentSnapshot.data() : null;
  const adjustmentDate = adjustmentData ? toDate(adjustmentData.effectiveDate) : null;
  if (adjustmentData && adjustmentDate && adjustmentDate >= from && adjustmentDate < toExclusive) {
    transactions.push({
      id: `opening-adjustment-${input.customerId}`,
      type: 'BALANCE_ADJUSTMENT',
      transactionDate: adjustmentDate,
      weightEffect: typeof adjustmentData.weightAmount === 'number' ? adjustmentData.weightAmount : null,
      cashEffect: typeof adjustmentData.cashAmount === 'number' ? adjustmentData.cashAmount : null,
      details: { Reason: typeof adjustmentData.notes === 'string' ? adjustmentData.notes : 'Opening balance' },
      saleItems: [],
    });
    transactions.sort((left, right) => left.transactionDate.getTime() - right.transactionDate.getTime());
  }

  let openingBalance: LedgerBalance | null = { weight: 0, cashPaise: 0 };
  if (!earlierSnapshot.empty) {
    openingBalance = null;
  } else if (adjustmentData) {
    openingBalance = adjustmentBalance(adjustmentData, from);
  }
  const closingBalance = openingBalance ? addEffects(openingBalance, transactions) : null;
  return { transactions, openingBalance, closingBalance };
}
