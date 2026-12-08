import type { LedgerBalance, LedgerDay, LedgerTransaction } from '@/features/ledger/types';

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function groupLedgerDays(transactions: LedgerTransaction[], openingBalance: LedgerBalance | null): LedgerDay[] {
  const groups = new Map<string, LedgerTransaction[]>();
  for (const transaction of transactions) {
    const key = localDateKey(transaction.transactionDate);
    groups.set(key, [...(groups.get(key) ?? []), transaction]);
  }

  const ascendingKeys = [...groups.keys()].sort();
  let runningBalance = openingBalance ? { ...openingBalance } : null;
  const days = ascendingKeys.map((date) => {
    const dayTransactions = (groups.get(date) ?? []).sort((left, right) => left.transactionDate.getTime() - right.transactionDate.getTime());
    const weightEffect = dayTransactions.every((item) => item.weightEffect !== null)
      ? dayTransactions.reduce((sum, item) => sum + (item.weightEffect ?? 0), 0)
      : null;
    const cashEffect = dayTransactions.every((item) => item.cashEffect !== null)
      ? dayTransactions.reduce((sum, item) => sum + (item.cashEffect ?? 0), 0)
      : null;

    if (runningBalance && weightEffect !== null && cashEffect !== null) {
      runningBalance = {
        weight: Number((runningBalance.weight + weightEffect).toFixed(3)),
        cashPaise: Math.round(runningBalance.cashPaise + cashEffect),
      };
    } else {
      runningBalance = null;
    }

    return { date, transactions: dayTransactions, weightEffect, cashEffect, dailyBalance: runningBalance ? { ...runningBalance } : null };
  });

  return days.reverse();
}
