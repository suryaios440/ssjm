'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { buildDailyBalances } = require('../src/balances');
const { canonicalizeDrafts, paiseToRupees, rupeesToPaise } = require('../src/transactions');

function transaction(type, values) {
  return { transactionTypeId: type, ...values };
}

function calculated(input) {
  return canonicalizeDrafts([input])[0];
}

test('new sale calculates net weight for 10 KG at 80 touch', () => {
  const sale = calculated(transaction('NEW_SALE', {
    saleItems: [{ grossWeight: 10, touch: 80 }],
    makingChargeRatePaisePerKg: 0,
  }));
  assert.equal(sale.saleItems[0].netWeight, 8);
  assert.equal(sale.totalNetWeight, 8);
  assert.equal(sale.weightEffect, 8);
});

test('sale item calculates 4.500 KG for 5 KG at 90 touch', () => {
  const sale = calculated(transaction('OLD_SALE', {
    saleItems: [{ grossWeight: 5, touch: 90 }],
  }));
  assert.equal(sale.saleItems[0].netWeight, 4.5);
  assert.equal(sale.weightEffect, -4.5);
});

test('weight calculations use raw input precision and round the persisted net weight to 3 decimals', () => {
  const sale = calculated(transaction('OLD_SALE', {
    saleItems: [{ grossWeight: 1.2344, touch: 80 }],
  }));
  assert.equal(sale.saleItems[0].grossWeight, 1.234);
  assert.equal(sale.saleItems[0].netWeight, 0.988);
});

test('new sale calculates ₹4,500 making charges in integer paise', () => {
  const sale = calculated(transaction('NEW_SALE', {
    saleItems: [{ grossWeight: 10, touch: 80 }, { grossWeight: 5, touch: 90 }],
    makingChargeRatePaisePerKg: rupeesToPaise(300),
  }));
  assert.equal(sale.grossWeight, 15);
  assert.equal(sale.makingChargeAmountPaise, 450_000);
  assert.equal(paiseToRupees(sale.makingChargeAmountPaise), 4500);
  assert.equal(rupeesToPaise(4500.75), 450_075);
  assert.equal(paiseToRupees(450_075), 4500.75);
});

test('rate cut calculates ₹1,200 and a negative weight effect', () => {
  const rateCut = calculated(transaction('RATE_CUT', {
    rateCutWeight: 2,
    ratePaisePerKg: rupeesToPaise(600),
  }));
  assert.equal(rateCut.weightEffect, -2);
  assert.equal(rateCut.cashEffect, 120_000);
});

test('cash paid and cash given produce opposite integer-paise effects', () => {
  const paid = calculated(transaction('CASH_PAID_RECEIVED', { amountPaise: 300_000 }));
  const given = calculated(transaction('CASH_GIVEN', { amountPaise: 200_000 }));
  assert.equal(paid.cashEffect, -300_000);
  assert.equal(given.cashEffect, 200_000);
});

test('combined example rebuilds a customer daily balance from opening adjustments and transactions', () => {
  const transactionDate = new Date('2026-09-23T12:00:00.000Z');
  const drafts = canonicalizeDrafts([
    transaction('NEW_SALE', {
      saleItems: [{ grossWeight: 12.5, touch: 100 }],
      makingChargeRatePaisePerKg: rupeesToPaise(300),
    }),
    transaction('RATE_CUT', { rateCutWeight: 2, ratePaisePerKg: rupeesToPaise(600) }),
    transaction('CASH_PAID_RECEIVED', { amountPaise: 300_000 }),
    transaction('CASH_GIVEN', { amountPaise: 200_000 }),
  ]);
  const transactionDocuments = drafts.map((draft) => ({
    ...draft,
    businessId: 'business-1',
    customerId: 'customer-1',
    transactionDate,
    status: 'ACTIVE',
  }));
  const openingAdjustments = [{
    businessId: 'business-1',
    customerId: 'customer-1',
    effectiveDate: new Date('2026-09-01T05:00:00.000Z'),
    weightAmount: 125.5,
    cashAmount: 4_500_000,
    status: 'ACTIVE',
  }];

  const result = buildDailyBalances(transactionDocuments, openingAdjustments, {
    businessId: 'business-1',
    customerId: 'customer-1',
    fromDate: '2026-09-23',
  });

  assert.equal(result.closingBalance.weight, 136);
  assert.equal(result.closingBalance.cashPaise, 4_895_000);
  assert.equal(result.days.at(-1).data.openingWeight, 125.5);
  assert.equal(result.days.at(-1).data.newNetWeight, 12.5);
  assert.equal(result.days.at(-1).data.rateCutWeight, 2);
  assert.equal(result.days.at(-1).data.makingCharges, 375_000);
  assert.equal(result.days.at(-1).data.rateCutCash, 120_000);
  assert.equal(result.days.at(-1).data.cashPaidReceived, 300_000);
  assert.equal(result.days.at(-1).data.cashGiven, 200_000);
});

test('rejects invalid transaction types and invalid sale inputs', () => {
  assert.throws(() => calculated(transaction('BALANCE_ADJUSTMENT', {})), /unsupported type/);
  assert.throws(() => calculated(transaction('NEW_SALE', {
    saleItems: [{ grossWeight: 1, touch: 101 }],
    makingChargeRatePaisePerKg: 0,
  })), /touch/);
  assert.throws(() => calculated(transaction('CASH_GIVEN', { amountPaise: Number.NaN })), /finite number/);
});
