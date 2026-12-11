
import api from "./api";

// -------------------------
// CUSTOMERS
// -------------------------

export const getCustomers = (params = {}) =>
  api.get("/customers/", { params });

export const getCustomer = (id) =>
  api.get(`/customers/${id}/`);

export const createCustomer = (data) =>
  api.post("/customers/", data);

export const updateCustomer = (id, data) =>
  api.put(`/customers/${id}/`, data);

export const partiallyUpdateCustomer = (id, data) =>
  api.patch(`/customers/${id}/`, data);

export const deleteCustomer = (id) =>
  api.delete(`/customers/${id}/`);


// -------------------------
// SALES ORDERS
// -------------------------

export const getSalesOrders = (params = {}) =>
  api.get("/sales-orders/", { params });

export const getSalesOrder = (id) =>
  api.get(`/sales-orders/${id}/`);

export const createSalesOrder = (data) =>
  api.post("/sales-orders/", data);

export const updateSalesOrder = (id, data) =>
  api.put(`/sales-orders/${id}/`, data);

export const deleteSalesOrder = (id) =>
  api.delete(`/sales-orders/${id}/`);

export const fulfillSalesOrder = (id, warehouseId) =>
  api.post(`/sales-orders/${id}/fulfill/`, {
    warehouse: warehouseId,
  });


// -------------------------
// SALES ORDER ITEMS
// -------------------------

export const getSalesOrderItems = (params = {}) =>
  api.get("/sales-order-items/", { params });

export const createSalesOrderItem = (data) =>
  api.post("/sales-order-items/", data);

export const updateSalesOrderItem = (id, data) =>
  api.put(`/sales-order-items/${id}/`, data);

export const deleteSalesOrderItem = (id) =>
  api.delete(`/sales-order-items/${id}/`);


// -------------------------
// SALES DASHBOARD
// -------------------------

export const getSalesDashboard = (params = {}) =>
  api.get("/sales-dashboard/", { params });


// -------------------------
// SALES FORECASTING
// -------------------------

export const getSalesForecast = (params = {}) =>
  api.get("/sales-forecast/", { params });

export const getSalesForecastEvaluation = (params = {}) =>
  api.get("/sales-forecast-evaluation/", { params });


// -------------------------
// SHIPMENTS
// -------------------------

export const getShipments = (params = {}) =>
  api.get("/shipments/", { params });

export const getShipment = (id) =>
  api.get(`/shipments/${id}/`);

export const createShipment = (data) =>
  api.post("/shipments/", data);

export const updateShipment = (id, data) =>
  api.put(`/shipments/${id}/`, data);

export const deleteShipment = (id) =>
  api.delete(`/shipments/${id}/`);

export const dispatchShipment = (id) =>
  api.post(`/shipments/${id}/dispatch/`);

export const trackShipment = (trackingNumber) =>
  api.get(
    `/shipments/track/${encodeURIComponent(trackingNumber)}/`
  );

export const getShipmentDashboard = (params = {}) =>
  api.get("/shipment-dashboard/", { params });

export const getShipmentAnalytics = (params = {}) =>
  api.get("/shipment-analytics/", { params });

export const predictShipmentDelay = (shipmentId) =>
  api.get(`/shipments/${shipmentId}/delay-prediction/`);


// -------------------------
// SHIPMENT ITEMS
// -------------------------

export const getShipmentItems = (params = {}) =>
  api.get("/shipment-items/", { params });

export const createShipmentItem = (data) =>
  api.post("/shipment-items/", data);

export const updateShipmentItem = (id, data) =>
  api.put(`/shipment-items/${id}/`, data);

export const deleteShipmentItem = (id) =>
  api.delete(`/shipment-items/${id}/`);
