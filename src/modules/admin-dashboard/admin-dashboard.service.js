'use strict';

const repository = require('./admin-dashboard.repository');

async function getDashboardStats(storeId, startDate, endDate, orderType) {
  // Setup timestamps covering full days
  const parsedStartDate = new Date(startDate);
  parsedStartDate.setHours(0, 0, 0, 0);

  const parsedEndDate = new Date(endDate);
  parsedEndDate.setHours(23, 59, 59, 999);

  // Fetch all reports concurrently
  const [
    ordersInRange,
    productsCount,
    activeSlots,
    pincodes,
    salesByDayRaw,
    itemWiseSalesRaw,
    categoryWiseSalesRaw,
    pincodeSalesRaw,
    fulfillmentRaw
  ] = await Promise.all([
    repository.getOrdersCountInRange(storeId, parsedStartDate, parsedEndDate, orderType),
    repository.getProductsCount(storeId),
    repository.getActiveSlotsCount(storeId),
    repository.getServiceablePincodesCount(storeId),
    repository.getSalesByDay(storeId, parsedStartDate, parsedEndDate, orderType),
    repository.getItemWiseSalesReport(storeId, parsedStartDate, parsedEndDate, orderType),
    repository.getCategoryWiseSalesReport(storeId, parsedStartDate, parsedEndDate, orderType),
    repository.getPincodeWiseSalesReport(storeId, parsedStartDate, parsedEndDate, orderType),
    repository.getFulfillmentStats(storeId, parsedStartDate, parsedEndDate, orderType)
  ]);

  // Construct continuous daily sales series for the chart
  const chartData = [];
  const current = new Date(parsedStartDate);
  const end = new Date(parsedEndDate);
  let safetyLimit = 0;

  while (current <= end && safetyLimit < 366) {
    const dateStr = current.toISOString().split('T')[0];
    const label = current.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const row = salesByDayRaw.find((r) => {
      const rowDate = r.sales_date instanceof Date ? r.sales_date.toISOString().split('T')[0] : String(r.sales_date).split('T')[0];
      return rowDate === dateStr;
    });

    chartData.push({
      label,
      sales: row ? Math.round(row.sales * 100) / 100 : 0
    });

    current.setDate(current.getDate() + 1);
    safetyLimit++;
  }

  // Map item-wise sales
  const itemWiseSales = itemWiseSalesRaw.map((row) => ({
    product_name: row.product_name,
    unit: row.unit,
    total_qty: Math.round(row.total_qty * 1000) / 1000,
    total_sales: Math.round(row.total_sales * 100) / 100
  }));

  // Map category-wise sales
  const categoryWiseSales = categoryWiseSalesRaw.map((row) => ({
    category_name: row.category_name,
    total_qty: Math.round(row.total_qty * 1000) / 1000,
    total_sales: Math.round(row.total_sales * 100) / 100
  }));

  // Map pincode-wise sales
  const pincodeSales = pincodeSalesRaw.map((row) => ({
    pincode: row.pincode,
    orders_count: row.orders_count,
    total_sales: Math.round(row.total_sales * 100) / 100
  }));

  // Calculate fulfillment aggregates & Average Order Value (AOV)
  let totalOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let pendingOrders = 0;
  let totalRevenue = 0;

  for (const row of fulfillmentRaw) {
    totalOrders += row.count;
    totalRevenue += row.total_sales;
    if (row.status === 'completed') {
      completedOrders += row.count;
    } else if (row.status === 'cancelled') {
      cancelledOrders += row.count;
    } else {
      pendingOrders += row.count;
    }
  }

  const successRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;
  const aov = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const fulfillment = {
    total_orders: totalOrders,
    completed_orders: completedOrders,
    cancelled_orders: cancelledOrders,
    pending_orders: pendingOrders,
    success_rate: Math.round(successRate * 100) / 100,
    average_order_value: Math.round(aov * 100) / 100,
    total_revenue: Math.round(totalRevenue * 100) / 100
  };

  return {
    stats: {
      orders_today: ordersInRange, // overload card label dynamically
      total_products: productsCount,
      active_slots: activeSlots,
      serviceable_pincodes: pincodes
    },
    chart: chartData,
    itemWiseSales,
    categoryWiseSales,
    pincodeSales,
    fulfillment
  };
}

module.exports = {
  getDashboardStats
};
