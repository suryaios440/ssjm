'use strict';

function transactionAuditData(transaction) {
  const data = {
    transactionTypeId: transaction.transactionTypeId,
    transactionDate: transaction.transactionDate,
    weightEffect: transaction.weightEffect,
    cashEffect: transaction.cashEffect,
  };
  for (const field of [
    'grossWeight',
    'totalNetWeight',
    'makingChargeRatePaise',
    'makingChargeAmountPaise',
    'rateCutWeight',
    'ratePaise',
    'cashAmountPaise',
    'amountPaise',
  ]) {
    if (transaction[field] !== undefined) data[field] = transaction[field];
  }
  return data;
}

function balanceAuditData({ businessId, customerId, fromDate, calculationVersion, closingBalance }) {
  return {
    businessId,
    customerId,
    fromDate,
    calculationVersion,
    closingBalance: {
      weight: closingBalance.weight,
      cashPaise: closingBalance.cashPaise,
    },
  };
}

module.exports = { balanceAuditData, transactionAuditData };
