'use strict';

const crypto = require('node:crypto');
const { initializeApp, getApps } = require('firebase-admin/app');
const { FieldValue, Timestamp, getFirestore } = require('firebase-admin/firestore');
const { HttpsError, onCall } = require('firebase-functions/v2/https');
const { logger } = require('firebase-functions');

const { balanceAuditData, transactionAuditData } = require('./audit');
const { buildDailyBalances, CALCULATION_VERSION, dateKey, roundWeight } = require('./balances');
const { canonicalizeDrafts, nonNegativeInteger, positiveWeight, TransactionValidationError } = require('./transactions');

if (!getApps().length) initializeApp();
const firestore = getFirestore();
const REGION = 'us-central1';
const ALLOWED_ROLES = new Set(['OWNER', 'ADMIN', 'STAFF']);
const MAX_ATOMIC_WRITES = 450;

function digest(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function requiredString(value, label, maximumLength = 180) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maximumLength) {
    throw new HttpsError('invalid-argument', `${label} is required and must be ${maximumLength} characters or fewer.`);
  }
  return value.trim();
}

function parseTransactionDate(value) {
  let date;
  if (value instanceof Date) date = value;
  else if (typeof value === 'string' || typeof value === 'number') date = new Date(value);
  else if (value && typeof value === 'object' && Number.isFinite(value.seconds)) {
    date = new Date(value.seconds * 1000 + Math.floor((value.nanoseconds ?? 0) / 1_000_000));
  }
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new HttpsError('invalid-argument', 'Enter a valid transaction date and time.');
  }
  return date;
}

function parseSavePayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpsError('invalid-argument', 'Transaction details are missing.');
  }
  const clientRequestId = requiredString(data.clientRequestId, 'Save request ID', 120);
  const businessId = requiredString(data.businessId, 'Business ID');
  const customerId = requiredString(data.customerId, 'Customer ID');
  const transactionDate = parseTransactionDate(data.transactionDate);
  let transactions;
  try {
    transactions = canonicalizeDrafts(data.transactions);
  } catch (error) {
    if (error instanceof TransactionValidationError) throw new HttpsError('invalid-argument', error.message);
    throw error;
  }
  const canonicalInput = transactions.map((item) => {
    const { transactionTypeId, saleItems, makingChargeRatePaise, rateCutWeight, ratePaise, amountPaise } = item;
    return { transactionTypeId, saleItems, makingChargeRatePaise, rateCutWeight, ratePaise, amountPaise };
  });
  return {
    clientRequestId,
    businessId,
    customerId,
    transactionDate,
    effectiveDate: dateKey(transactionDate),
    transactions,
    payloadHash: digest(JSON.stringify({ businessId, customerId, transactionDate: transactionDate.toISOString(), transactions: canonicalInput })),
  };
}

function requestDocumentId(businessId, uid, clientRequestId) {
  return `request_${digest(`${businessId}\u0000${uid}\u0000${clientRequestId}`)}`;
}

function transactionDocumentId(requestId, index) {
  return `txn_${digest(`${requestId}\u0000${index}`).slice(0, 48)}`;
}

function saleItemDocumentId(transactionId, lineNumber) {
  return `${transactionId}_item_${lineNumber}`;
}

function validateCustomerDraft(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpsError('invalid-argument', 'Customer details are missing.');
  }
  const name = requiredString(data.name, 'Customer name', 120);
  const mobile = requiredString(data.mobile, 'Customer mobile number', 20);
  if (!/^\+[1-9]\d{7,14}$/.test(mobile)) throw new HttpsError('invalid-argument', 'Enter a valid mobile number with country code.');
  const address = data.address == null ? null : requiredString(data.address, 'Customer address', 500);
  let openingWeight;
  try {
    openingWeight = positiveWeightOrZero(data.openingWeight);
  } catch (error) {
    throw new HttpsError('invalid-argument', error.message);
  }
  let openingCashPaise;
  try {
    openingCashPaise = nonNegativeInteger(data.openingCashPaise, 'Opening cash');
  } catch (error) {
    throw new HttpsError('invalid-argument', error.message);
  }
  return { name, mobile, address, openingWeight, openingCashPaise };
}

function positiveWeightOrZero(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new TransactionValidationError('Opening weight must be a finite non-negative number.');
  }
  if (value === 0) return 0;
  return positiveWeight(value, 'Opening weight');
}

async function requireBusinessAccess(transaction, uid, businessId, customerId) {
  const profileRef = firestore.doc(`users/${uid}`);
  const businessRef = firestore.doc(`businesses/${businessId}`);
  const customerRef = firestore.doc(`customers/${customerId}`);
  const [profileSnapshot, businessSnapshot, customerSnapshot] = await Promise.all([
    transaction.get(profileRef),
    transaction.get(businessRef),
    transaction.get(customerRef),
  ]);
  if (!profileSnapshot.exists) throw new HttpsError('permission-denied', 'Your user profile does not have access to this business.');
  const profile = profileSnapshot.data();
  if (profile.active !== true || !ALLOWED_ROLES.has(profile.role)) {
    throw new HttpsError('permission-denied', 'Your account is not allowed to create transactions.');
  }
  if (profile.businessId !== businessId) throw new HttpsError('permission-denied', 'You do not have access to this business.');
  if (!businessSnapshot.exists) throw new HttpsError('not-found', 'The business could not be found.');
  if (businessSnapshot.data().active !== true) throw new HttpsError('failed-precondition', 'This business is inactive.');
  if (!customerSnapshot.exists) throw new HttpsError('not-found', 'The customer could not be found.');
  const customer = customerSnapshot.data();
  if (customer.businessId !== businessId) throw new HttpsError('permission-denied', 'This customer does not belong to the selected business.');
  if (customer.active !== true) throw new HttpsError('failed-precondition', 'This customer is inactive.');
  return { profile, customer, customerRef };
}

function makeTransactionData(item, transactionId, businessId, customerId, uid, dateTimestamp, now) {
  const {
    transactionTypeId,
    weightEffect,
    cashEffect,
    saleItems,
    details,
    ...typeSpecificFields
  } = item;
  return {
    id: transactionId,
    businessId,
    customerId,
    transactionTypeId,
    transactionDate: dateTimestamp,
    weightEffect: roundWeight(weightEffect),
    cashEffect,
    status: 'ACTIVE',
    notes: null,
    details,
    ...typeSpecificFields,
    createdBy: uid,
    createdAt: now,
    updatedAt: now,
  };
}

async function createTransactionHandler(request) {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in before creating a transaction.');
  const payload = parseSavePayload(request.data);
  const requestId = requestDocumentId(payload.businessId, uid, payload.clientRequestId);
  const requestRef = firestore.doc(`transactionRequests/${requestId}`);
  const transactionIds = payload.transactions.map((_, index) => transactionDocumentId(requestId, index));
  const saleItemCount = payload.transactions.reduce((count, item) => count + item.saleItems.length, 0);
  const dateTimestamp = Timestamp.fromDate(payload.transactionDate);

  try {
    return await firestore.runTransaction(async (transaction) => {
      const { customer, customerRef } = await requireBusinessAccess(transaction, uid, payload.businessId, payload.customerId);
      const requestSnapshot = await transaction.get(requestRef);
      if (requestSnapshot.exists) {
        const prior = requestSnapshot.data();
        if (prior.payloadHash !== payload.payloadHash) {
          throw new HttpsError('already-exists', 'This save request ID was already used for different transaction details.');
        }
        return prior.response;
      }

      const businessTransactionsQuery = firestore.collection('transactions').where('businessId', '==', payload.businessId);
      const openingAdjustmentsQuery = firestore.collection('openingBalanceAdjustments').where('businessId', '==', payload.businessId);
      const [businessTransactionsSnapshot, openingAdjustmentsSnapshot] = await Promise.all([
        transaction.get(businessTransactionsQuery),
        transaction.get(openingAdjustmentsQuery),
      ]);

      const now = FieldValue.serverTimestamp();
      const created = payload.transactions.map((item, index) => {
        const id = transactionIds[index];
        const data = makeTransactionData(item, id, payload.businessId, payload.customerId, uid, dateTimestamp, now);
        return { id, data, saleItems: item.saleItems };
      });
      const existingTransactions = businessTransactionsSnapshot.docs.map((snapshot) => ({ id: snapshot.id, data: snapshot.data() }));
      const transactionDocuments = [...existingTransactions, ...created.map((entry) => entry.data)];
      const openingAdjustments = openingAdjustmentsSnapshot.docs.map((snapshot) => ({ id: snapshot.id, data: snapshot.data() }));
      const customerBalances = buildDailyBalances(transactionDocuments, openingAdjustments, {
        businessId: payload.businessId,
        customerId: payload.customerId,
        fromDate: payload.effectiveDate,
      });
      const businessBalances = buildDailyBalances(transactionDocuments, openingAdjustments, {
        businessId: payload.businessId,
        fromDate: payload.effectiveDate,
      });
      const changedCustomerDays = customerBalances.days.filter((day) => day.shouldWrite);
      const changedBusinessDays = businessBalances.days.filter((day) => day.shouldWrite);
      const plannedWriteCount = created.length + saleItemCount + changedCustomerDays.length + changedBusinessDays.length + created.length + 1 + 1 + 1;
      if (plannedWriteCount > MAX_ATOMIC_WRITES) {
        throw new HttpsError('resource-exhausted', 'This business has too much history to recalculate in one atomic save. Ask an administrator to run a balance rebuild before retrying.');
      }

      const transactionIdsForAudit = [];
      for (const entry of created) {
        const transactionRef = firestore.doc(`transactions/${entry.id}`);
        transaction.set(transactionRef, entry.data);
        transactionIdsForAudit.push(entry.id);
        for (const saleItem of entry.saleItems) {
          const saleItemId = saleItemDocumentId(entry.id, saleItem.lineNumber);
          transaction.set(firestore.doc(`saleItems/${saleItemId}`), {
            id: saleItemId,
            businessId: payload.businessId,
            transactionId: entry.id,
            transactionTypeId: entry.data.transactionTypeId,
            customerId: payload.customerId,
            lineNumber: saleItem.lineNumber,
            grossWeight: saleItem.grossWeight,
            touch: saleItem.touch,
            netWeight: saleItem.netWeight,
            notes: saleItem.notes,
            createdAt: now,
            updatedAt: now,
          });
        }
        const auditId = `transaction-created-${entry.id}`;
        transaction.set(firestore.doc(`auditLogs/${auditId}`), {
          id: auditId,
          businessId: payload.businessId,
          userId: uid,
          entityType: 'TRANSACTION',
          entityId: entry.id,
          action: 'TRANSACTION_CREATED',
          oldData: null,
          newData: transactionAuditData(entry.data),
          timestamp: now,
        });
      }

      for (const day of changedCustomerDays) {
        transaction.set(firestore.doc(`customerDailyBalances/${day.data.id}`), {
          ...day.data,
          calculatedAt: now,
          updatedAt: now,
        });
      }
      for (const day of changedBusinessDays) {
        transaction.set(firestore.doc(`dailyBalances/${day.data.id}`), {
          ...day.data,
          calculatedAt: now,
          updatedAt: now,
        });
      }

      const currentCustomerBalance = customerBalances.closingBalance;
      transaction.update(customerRef, {
        currentWeightBalance: currentCustomerBalance.weight,
        currentCashBalance: currentCustomerBalance.cashPaise,
        updatedAt: now,
      });

      const balanceAuditId = `balance-recalculated-${requestId}`;
      transaction.set(firestore.doc(`auditLogs/${balanceAuditId}`), {
        id: balanceAuditId,
        businessId: payload.businessId,
        userId: uid,
        entityType: 'TRANSACTION',
        entityId: transactionIdsForAudit[0],
        action: 'BALANCE_RECALCULATED',
        oldData: null,
        newData: balanceAuditData({
          businessId: payload.businessId,
          customerId: payload.customerId,
          fromDate: payload.effectiveDate,
          calculationVersion: CALCULATION_VERSION,
          closingBalance: currentCustomerBalance,
        }),
        timestamp: now,
      });

      const response = {
        success: true,
        transactionIds,
        customerId: payload.customerId,
        effectiveDate: payload.effectiveDate,
        closingBalance: currentCustomerBalance,
      };
      transaction.create(requestRef, {
        id: requestId,
        businessId: payload.businessId,
        userId: uid,
        clientRequestId: payload.clientRequestId,
        payloadHash: payload.payloadHash,
        transactionIds,
        response,
        createdAt: now,
      });
      return response;
    });
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    if (error instanceof TransactionValidationError) throw new HttpsError('invalid-argument', error.message);
    logger.error('createTransaction failed', { uid, businessId: payload.businessId, customerId: payload.customerId, error });
    throw new HttpsError('internal', 'We could not save the transaction. Please try again.');
  }
}

async function createCustomerHandler(request) {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in before adding a customer.');
  const input = validateCustomerDraft(request.data);
  const customerRef = firestore.collection('customers').doc();
  const profileRef = firestore.doc(`users/${uid}`);
  const now = FieldValue.serverTimestamp();
  const effectiveDate = Timestamp.now();

  try {
    return await firestore.runTransaction(async (transaction) => {
      const profileSnapshot = await transaction.get(profileRef);
      if (!profileSnapshot.exists) throw new HttpsError('permission-denied', 'Your user profile does not have access to a business.');
      const profile = profileSnapshot.data();
      if (profile.active !== true || !ALLOWED_ROLES.has(profile.role) || typeof profile.businessId !== 'string') {
        throw new HttpsError('permission-denied', 'Your account is not allowed to add customers.');
      }
      const businessRef = firestore.doc(`businesses/${profile.businessId}`);
      const [businessSnapshot, existingCustomer] = await Promise.all([
        transaction.get(businessRef),
        transaction.get(customerRef),
      ]);
      if (!businessSnapshot.exists || businessSnapshot.data().active !== true) {
        throw new HttpsError('failed-precondition', 'Your business is unavailable. Complete Business Setup first.');
      }
      if (existingCustomer.exists) throw new HttpsError('already-exists', 'Could not reserve a customer record. Please retry.');

      const customer = {
        id: customerRef.id,
        businessId: profile.businessId,
        customerCode: `CUS-${customerRef.id.toUpperCase()}`,
        name: input.name,
        mobile: input.mobile,
        address: input.address,
        notes: null,
        currentWeightBalance: input.openingWeight,
        currentCashBalance: input.openingCashPaise,
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      transaction.create(customerRef, customer);
      if (input.openingWeight !== 0 || input.openingCashPaise !== 0) {
        const adjustmentRef = firestore.doc(`openingBalanceAdjustments/${customerRef.id}`);
        transaction.create(adjustmentRef, {
          id: customerRef.id,
          businessId: profile.businessId,
          customerId: customerRef.id,
          effectiveDate,
          weightAmount: input.openingWeight,
          cashAmount: input.openingCashPaise,
          notes: null,
          status: 'ACTIVE',
          createdBy: uid,
          createdAt: now,
          updatedAt: now,
        });
      }
      return { success: true, customerId: customerRef.id };
    });
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    logger.error('createCustomer failed', { uid, error });
    throw new HttpsError('internal', 'We could not create the customer. Please try again.');
  }
}

exports.createTransaction = onCall({ region: REGION }, createTransactionHandler);
exports.createCustomer = onCall({ region: REGION }, createCustomerHandler);
