'use strict';

const ALLOWED_TRANSACTION_TYPES = new Set([
  'NEW_SALE',
  'OLD_SALE',
  'RATE_CUT',
  'CASH_PAID_RECEIVED',
  'CASH_GIVEN',
]);

class TransactionValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TransactionValidationError';
  }
}

function numberValue(value, label) {
  const number = typeof value === 'number' ? value : Number.NaN;
  if (!Number.isFinite(number)) throw new TransactionValidationError(`${label} must be a finite number.`);
  return number;
}

function positiveWeight(value, label) {
  const weight = numberValue(value, label);
  if (weight <= 0) throw new TransactionValidationError(`${label} must be greater than zero.`);
  const milliWeight = Math.round(weight * 1000);
  if (!Number.isSafeInteger(milliWeight) || milliWeight <= 0) {
    throw new TransactionValidationError(`${label} is outside the supported range.`);
  }
  return milliWeight / 1000;
}

function nonNegativeInteger(value, label) {
  const number = numberValue(value, label);
  if (!Number.isSafeInteger(number) || number < 0) {
    throw new TransactionValidationError(`${label} must be a non-negative whole number of paise.`);
  }
  return number;
}

function positiveInteger(value, label) {
  const number = nonNegativeInteger(value, label);
  if (number <= 0) throw new TransactionValidationError(`${label} must be greater than zero.`);
  return number;
}

function roundWeight(value) {
  const rounded = Math.round(value * 1000) / 1000;
  if (!Number.isFinite(rounded)) throw new TransactionValidationError('Calculated weight is outside the supported range.');
  return rounded;
}

function amountForWeightRate(weight, paisePerKg, label) {
  const calculated = weight * paisePerKg;
  if (!Number.isFinite(calculated) || calculated < 0 || calculated > Number.MAX_SAFE_INTEGER) {
    throw new TransactionValidationError(`${label} is outside the supported range.`);
  }
  const amount = Math.round(calculated);
  if (!Number.isSafeInteger(amount)) throw new TransactionValidationError(`${label} is outside the supported range.`);
  return amount;
}

function saleItemsForDraft(input, type) {
  if (!Array.isArray(input.saleItems) || input.saleItems.length < 1) {
    throw new TransactionValidationError(`${type === 'NEW_SALE' ? 'New sale' : 'Old sale'} must contain at least one sale item.`);
  }
  if (input.saleItems.length > 100) throw new TransactionValidationError('A transaction can contain at most 100 sale items.');

  return input.saleItems.map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new TransactionValidationError(`Sale item ${index + 1} is invalid.`);
    }
    const rawGrossWeight = numberValue(item.grossWeight, `Sale item ${index + 1} gross weight`);
    if (rawGrossWeight <= 0 || !Number.isSafeInteger(Math.round(rawGrossWeight * 1000)) || Math.round(rawGrossWeight * 1000) <= 0) {
      throw new TransactionValidationError(`Sale item ${index + 1} gross weight must be greater than zero and within the supported range.`);
    }
    const touch = numberValue(item.touch, `Sale item ${index + 1} touch`);
    if (touch <= 0 || touch > 100) {
      throw new TransactionValidationError(`Sale item ${index + 1} touch must be greater than zero and at most 100.`);
    }
    const rawNetWeight = rawGrossWeight * touch / 100;
    return {
      lineNumber: index + 1,
      grossWeight: roundWeight(rawGrossWeight),
      touch,
      netWeight: roundWeight(rawNetWeight),
      calculationGrossWeight: rawGrossWeight,
      calculationNetWeight: rawNetWeight,
      notes: null,
    };
  });
}

function canonicalizeDrafts(input) {
  if (!Array.isArray(input) || input.length < 1) {
    throw new TransactionValidationError('Add at least one transaction before saving.');
  }
  if (input.length > 100) throw new TransactionValidationError('A save can contain at most 100 transactions.');

  return input.map((draft, index) => {
    if (!draft || typeof draft !== 'object' || Array.isArray(draft)) {
      throw new TransactionValidationError(`Transaction ${index + 1} is invalid.`);
    }
    const type = draft.transactionTypeId;
    if (!ALLOWED_TRANSACTION_TYPES.has(type)) {
      throw new TransactionValidationError(`Transaction ${index + 1} has an unsupported type.`);
    }

    if (type === 'NEW_SALE' || type === 'OLD_SALE') {
      const saleItems = saleItemsForDraft(draft, type);
      const preciseGrossWeight = saleItems.reduce((sum, item) => sum + item.calculationGrossWeight, 0);
      const preciseNetWeight = saleItems.reduce((sum, item) => sum + item.calculationNetWeight, 0);
      if (!Number.isFinite(preciseGrossWeight) || !Number.isFinite(preciseNetWeight)) throw new TransactionValidationError('Sale total weight is outside the supported range.');
      const grossWeight = roundWeight(preciseGrossWeight);
      const totalNetWeight = roundWeight(preciseNetWeight);
      const data = {
        transactionTypeId: type,
        grossWeight,
        totalNetWeight,
        weightEffect: type === 'NEW_SALE' ? totalNetWeight : -totalNetWeight,
        cashEffect: 0,
        saleItems,
      };

      if (type === 'NEW_SALE') {
        const makingChargeRatePaise = nonNegativeInteger(draft.makingChargeRatePaisePerKg, 'Making charge rate');
        const makingChargeAmountPaise = amountForWeightRate(preciseGrossWeight, makingChargeRatePaise, 'Making charge amount');
        data.makingChargeRatePaise = makingChargeRatePaise;
        data.makingChargeAmountPaise = makingChargeAmountPaise;
        data.cashEffect = makingChargeAmountPaise;
        data.details = { grossWeight, totalNetWeight, makingChargeRatePaise, makingChargeAmountPaise, saleItemCount: saleItems.length };
      } else {
        data.details = { grossWeight, totalNetWeight, saleItemCount: saleItems.length };
      }
      return data;
    }

    if (type === 'RATE_CUT') {
      const rawRateCutWeight = numberValue(draft.rateCutWeight, 'Rate cut weight');
      const rateCutWeight = positiveWeight(rawRateCutWeight, 'Rate cut weight');
      const ratePaise = nonNegativeInteger(draft.ratePaisePerKg, 'Rate');
      const cashAmountPaise = amountForWeightRate(rawRateCutWeight, ratePaise, 'Rate cut amount');
      return {
        transactionTypeId: type,
        rateCutWeight,
        ratePaise,
        cashAmountPaise,
        weightEffect: -rateCutWeight,
        cashEffect: cashAmountPaise,
        saleItems: [],
        details: { rateCutWeight, ratePaise, cashAmountPaise },
      };
    }

    const amountPaise = positiveInteger(draft.amountPaise, 'Cash amount');
    const cashEffect = type === 'CASH_PAID_RECEIVED' ? -amountPaise : amountPaise;
    return {
      transactionTypeId: type,
      amountPaise,
      weightEffect: 0,
      cashEffect,
      saleItems: [],
      details: { amountPaise },
    };
  });
}

function rupeesToPaise(rupees) {
  const amount = numberValue(rupees, 'Rupee amount');
  const paise = Math.round(amount * 100);
  if (amount < 0 || !Number.isSafeInteger(paise)) throw new TransactionValidationError('Rupee amount is outside the supported range.');
  return paise;
}

function paiseToRupees(paise) {
  return positiveOrZeroInteger(paise, 'Amount') / 100;
}

function positiveOrZeroInteger(value, label) {
  return nonNegativeInteger(value, label);
}

module.exports = {
  ALLOWED_TRANSACTION_TYPES,
  TransactionValidationError,
  canonicalizeDrafts,
  nonNegativeInteger,
  paiseToRupees,
  positiveWeight,
  roundWeight,
  rupeesToPaise,
};
