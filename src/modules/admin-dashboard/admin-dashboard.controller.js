'use strict';

const asyncHandler = require('../../common/asyncHandler');
const service = require('./admin-dashboard.service');
const validation = require('../admin-catalog/admin-catalog.validation');

// GET /api/v1/admin/dashboard/stats?store_id=X&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
const getDashboardStats = asyncHandler(async (req, res) => {
  const storeId = validation.validateStoreId(req.query.store_id);

  let start = req.query.start_date;
  let end = req.query.end_date;

  // Default to last 30 days if not supplied
  if (!start || !end) {
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 29);

    start = start || thirtyDaysAgo.toISOString().split('T')[0];
    end = end || today.toISOString().split('T')[0];
  }

  const orderType = req.query.order_type ? parseInt(req.query.order_type, 10) : null;
  const data = await service.getDashboardStats(storeId, start, end, orderType);
  res.json(data);
});

module.exports = {
  getDashboardStats,
};
