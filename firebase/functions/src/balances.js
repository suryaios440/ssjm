'use strict';

const CALCULATION_VERSION = 1;
const BUSINESS_TIME_ZONE = 'Asia/Kolkata';

function roundWeight(value) {
  const rounded = Math.round(value * 1000) / 1000;
  if (!Number.isFinite(rounded)) throw new Error('A calculated balance is outside the supported range.');
  return rounded;
}

function dateKey(date, timeZone = BUSINESS_TIME_ZONE) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) throw new Error('A transaction has an invalid date.');
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function dateFromKey(date) {
  return new Date(`${date}T00:00:00+05:30`);
}

function transactionDate(value) {
  if (value instanceof Date && Number.isFinite(value.getTime())) return value;
  if (value && typeof value.toDate === 'function') {
    const date = value.toDate();
    if (date instanceof Date && Number.isFinite(date.getTime())) return date;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    if (Number.isFinite(date.getTime())) return date;
  }
  throw new Error('A stored financial record has an invalid effective date.');
}

function validWeight(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`A stored ${label} value is invalid.`);
  return value;
}

function validPaise(value, label) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error(`A stored ${label} amount is invalid.`);
  return value;
}

function addEvent(groups, date, contribution) {
  const key = dateKey(date);
  const day = groups.get(key) ?? {
    openingWeightAdjustment: 0,
    openingCashAdjustment: 0,
    newNetWeight: 0,
    oldNetWeight: 0,
    rateCutWeight: 0,
    makingCharges: 0,
    rateCutCash: 0,
    cashPaidReceived: 0,
    cashGiven: 0,
    transactionCount: 0,
  };
  for (const field of ['openingWeightAdjustment', 'newNetWeight', 'oldNetWeight', 'rateCutWeight']) {
    day[field] += contribution[field] ?? 0;
  }
  for (const field of ['openingCashAdjustment', 'makingCharges', 'rateCutCash', 'cashPaidReceived', 'cashGiven']) {
    day[field] += contribution[field] ?? 0;
    if (!Number.isSafeInteger(day[field])) throw new Error('A daily cash balance is outside the supported range.');
  }
  day.transactionCount += contribution.transactionCount ?? 0;
  groups.set(key, day);
}

function transactionContribution(data) {
  if (data.status === 'REVERSED') return null;
  if (data.status !== 'ACTIVE') throw new Error('A stored transaction has an unsupported status.');
  const type = data.transactionTypeId;
  if (type === 'NEW_SALE') {
    const totalNetWeight = validWeight(data.totalNetWeight, 'new sale net weight');
    return {
      newNetWeight: totalNetWeight,
      makingCharges: validPaise(data.makingChargeAmountPaise, 'making charge'),
      transactionCount: 1,
    };
  }
  if (type === 'OLD_SALE') {
    const totalNetWeight = validWeight(data.totalNetWeight, 'old sale net weight');
    return { oldNetWeight: totalNetWeight, transactionCount: 1 };
  }
  if (type === 'RATE_CUT') {
    return {
      rateCutWeight: validWeight(data.rateCutWeight, 'rate cut weight'),
      rateCutCash: validPaise(data.cashAmountPaise, 'rate cut cash'),
      transactionCount: 1,
    };
  }
  if (type === 'CASH_PAID_RECEIVED') {
    return { cashPaidReceived: validPaise(data.amountPaise, 'cash paid or received'), transactionCount: 1 };
  }
  if (type === 'CASH_GIVEN') {
    return { cashGiven: validPaise(data.amountPaise, 'cash given'), transactionCount: 1 };
  }
  throw new Error('A stored transaction has an unsupported type.');
}

function addTransactionDocuments(groups, documents, customerId) {
  for (const document of documents) {
    const data = document.data ?? document;
    if (customerId && data.customerId !== customerId) continue;
    const contribution = transactionContribution(data);
    if (contribution) addEvent(groups, transactionDate(data.transactionDate), contribution);
  }
}

function addOpeningAdjustments(groups, documents, customerId) {
  for (const document of documents) {
    const data = document.data ?? document;
    if (customerId && data.customerId !== customerId) continue;
    if (data.status === 'REVERSED') continue;
    if (data.status !== 'ACTIVE') throw new Error('A stored opening balance has an unsupported status.');
    const weight = validWeight(data.weightAmount, 'opening weight');
    const cash = data.cashAmount;
    if (typeof cash !== 'number' || !Number.isSafeInteger(cash)) throw new Error('A stored opening cash amount is invalid.');
    addEvent(groups, transactionDate(data.effectiveDate), { openingWeightAdjustment: weight, openingCashAdjustment: cash });
  }
}

function buildDailyBalances(transactionDocuments, openingAdjustmentDocuments, options = {}) {
  const { businessId, customerId, fromDate } = options;
  const groups = new Map();
  addTransactionDocuments(groups, transactionDocuments, customerId);
  addOpeningAdjustments(groups, openingAdjustmentDocuments, customerId);

  let runningWeight = 0;
  let runningCash = 0;
  const days = [];
  for (const [date, totals] of [...groups.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const openingWeight = roundWeight(runningWeight + totals.openingWeightAdjustment);
    const openingCash = runningCash + totals.openingCashAdjustment;
    if (!Number.isSafeInteger(openingCash)) throw new Error('A calculated cash balance is outside the supported range.');
    const closingWeight = roundWeight(openingWeight + totals.newNetWeight - totals.oldNetWeight - totals.rateCutWeight);
    const closingCash = openingCash + totals.makingCharges + totals.rateCutCash - totals.cashPaidReceived + totals.cashGiven;
    if (!Number.isSafeInteger(closingCash)) throw new Error('A calculated cash balance is outside the supported range.');
    const data = {
      id: customerId ? `${customerId}_${date}` : `${businessId}_${date}`,
      businessId,
      balanceDate: dateFromKey(date),
      openingWeight,
      newNetWeight: roundWeight(totals.newNetWeight),
      oldNetWeight: roundWeight(totals.oldNetWeight),
      rateCutWeight: roundWeight(totals.rateCutWeight),
      closingWeight,
      openingCash,
      makingCharges: totals.makingCharges,
      rateCutCash: totals.rateCutCash,
      cashPaidReceived: totals.cashPaidReceived,
      cashGiven: totals.cashGiven,
      closingCash,
      transactionCount: totals.transactionCount,
      calculationVersion: CALCULATION_VERSION,
    };
    if (customerId) data.customerId = customerId;
    days.push({ date, data, shouldWrite: !fromDate || date >= fromDate });
    runningWeight = closingWeight;
    runningCash = closingCash;
  }
  return {
    days,
    closingBalance: { weight: roundWeight(runningWeight), cashPaise: runningCash },
  };
}

module.exports = {
  BUSINESS_TIME_ZONE,
  CALCULATION_VERSION,
  buildDailyBalances,
  dateKey,
  roundWeight,
};
