'use strict';

const db = require('../../db/connection');
const ApiError = require('../../common/ApiError');
const storeResolver = require('../store-resolver/store-resolver.service');
const repository = require('./addresses.repository');

function shapeAddress(a) {
  return {
    id: a.id,
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    pincode: a.pincode,
    is_default: a.is_default,
  };
}

// A pincode is only allowed if some active store serves it.
async function assertServiceable(pincode) {
  const store = await storeResolver.getStoreForPincode(pincode);
  if (!store) {
    throw new ApiError(
      422,
      'PINCODE_UNSERVICEABLE',
      `We don't deliver to pincode ${pincode} yet`
    );
  }
}

async function list(userId) {
  const rows = await repository.listByUser(userId);
  return rows.map(shapeAddress);
}

async function create(userId, input) {
  await assertServiceable(input.pincode);

  return db.transaction(async (trx) => {
    const existingCount = await repository.countForUser(trx, userId);
    // The very first address is always the default; otherwise honour the flag.
    const makeDefault = input.is_default === true || existingCount === 0;

    if (makeDefault) {
      await repository.clearDefault(trx, userId);
    }

    const row = await repository.insert(trx, {
      user_id: userId,
      line1: input.line1,
      line2: input.line2,
      city: input.city,
      pincode: input.pincode,
      is_default: makeDefault,
    });
    return shapeAddress(row);
  });
}

async function update(userId, id, input) {
  await assertServiceable(input.pincode);

  return db.transaction(async (trx) => {
    const existing = await repository.findForUser(trx, id, userId);
    if (!existing) {
      throw ApiError.notFound('Address not found', 'ADDRESS_NOT_FOUND');
    }

    const setDefault = input.is_default === true;
    if (setDefault) {
      await repository.clearDefault(trx, userId);
    }
    // Setting is_default=false directly is ignored so we never drop to zero
    // defaults — move the default by setting another address's is_default=true.
    const isDefault = setDefault ? true : existing.is_default;

    const row = await repository.updateForUser(trx, id, userId, {
      line1: input.line1,
      line2: input.line2,
      city: input.city,
      pincode: input.pincode,
      is_default: isDefault,
    });
    return shapeAddress(row);
  });
}

async function remove(userId, id) {
  return db.transaction(async (trx) => {
    const existing = await repository.findForUser(trx, id, userId);
    if (!existing) {
      throw ApiError.notFound('Address not found', 'ADDRESS_NOT_FOUND');
    }

    try {
      await repository.deleteForUser(trx, id, userId);
    } catch (err) {
      // orders.address_id is FK-RESTRICTed — Postgres rejects the delete
      // rather than orphaning past orders. Surface that as a clean 409
      // instead of letting the raw constraint error fall through as a 500.
      if (err.code === '23503') {
        throw new ApiError(
          409,
          'ADDRESS_IN_USE',
          'This address is used by a past order and can no longer be deleted'
        );
      }
      throw err;
    }

    // If we removed the default and other addresses remain, promote one so the
    // "exactly one default" invariant still holds.
    if (existing.is_default) {
      const other = await repository.findMostRecentOther(trx, userId, id);
      if (other) {
        await repository.updateForUser(trx, other.id, userId, { is_default: true });
      }
    }

    return { deleted: true };
  });
}

module.exports = { list, create, update, remove };
