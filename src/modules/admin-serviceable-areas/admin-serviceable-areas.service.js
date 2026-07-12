'use strict';

const ApiError = require('../../common/ApiError');
const storeResolver = require('../store-resolver/store-resolver.service');
const repository = require('./admin-serviceable-areas.repository');

const UNIQUE_VIOLATION = '23505';

async function list(storeId) {
  const store = await storeResolver.getStoreById(storeId);
  if (!store) {
    throw ApiError.notFound('Store not found', 'STORE_NOT_FOUND');
  }
  return repository.listForStore(storeId);
}

async function create({ storeId, pincode }) {
  const store = await storeResolver.getStoreById(storeId);
  if (!store) {
    throw ApiError.notFound('Store not found', 'STORE_NOT_FOUND');
  }

  try {
    return await repository.insert({ store_id: storeId, pincode });
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) {
      throw new ApiError(
        409,
        'PINCODE_ALREADY_SERVICEABLE',
        `Pincode ${pincode} is already serviceable for this store`
      );
    }
    throw err;
  }
}

async function remove(id) {
  const existing = await repository.findById(id);
  if (!existing) {
    throw ApiError.notFound('Serviceable area not found', 'SERVICEABLE_AREA_NOT_FOUND');
  }
  await repository.deleteById(id);
  return { deleted: true };
}

module.exports = { list, create, remove };
