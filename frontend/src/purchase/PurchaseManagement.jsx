
import React, { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Button,
  Card,
  DatePicker,
  Divider,
  Empty,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";

import {
  PlusOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  InboxOutlined,
  DeleteOutlined,
} from "@ant-design/icons";

import dayjs from "dayjs";
import api from "../services/api";

const { Title, Text } = Typography;

const PurchaseManagement = ({ companyId }) => {
  const [orders, setOrders] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [orderDate, setOrderDate] = useState(dayjs());
  const [purchaseItems, setPurchaseItems] = useState([
    { product: null, quantity: 1 },
  ]);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);

  // Handle paginated and non-paginated DRF responses.
  const getResults = (data) => {
    if (Array.isArray(data)) return data;
    return data?.results || [];
  };

  // Fetch all purchase-related data.
  const fetchData = async () => {
    setLoading(true);

    try {
      const [
        ordersResponse,
        vendorsResponse,
        productsResponse,
        warehousesResponse,
      ] = await Promise.all([
        api.get("/purchase-orders/"),
        api.get("/vendors/"),
        api.get("/products/"),
        api.get("/warehouses/"),
      ]);

      setOrders(getResults(ordersResponse.data));
      setVendors(getResults(vendorsResponse.data));
      setProducts(getResults(productsResponse.data));
      setWarehouses(getResults(warehousesResponse.data));

    } catch (error) {
      console.error("Purchase data loading error:", error);
      message.error(
        error.response?.data?.detail ||
        "Unable to load purchase management data."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Lookup maps for display.
  const vendorMap = useMemo(
    () => new Map(vendors.map((vendor) => [vendor.id, vendor])),
    [vendors]
  );

  const productMap = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );

  const getVendorName = (vendorValue) => {
    if (vendorValue && typeof vendorValue === "object") {
      return (
        vendorValue.name ||
        vendorValue.vendor_name ||
        vendorValue.id
      );
    }

    const vendor = vendorMap.get(vendorValue);

    return vendor?.name || vendor?.vendor_name || `Vendor ${vendorValue}`;
  };

  // Product price comes from the product catalogue.
  const getProductPrice = (productId) => {
    const product = productMap.get(productId);
    return Number(product?.price || 0);
  };

  // Calculate purchase item subtotal.
  const getItemSubtotal = (item) => {
    if (!item.product) return 0;

    return (
      getProductPrice(item.product) *
      Number(item.quantity || 0)
    );
  };

  // Calculate purchase order total.
  const totalAmount = purchaseItems.reduce(
    (total, item) => total + getItemSubtotal(item),
    0
  );

  // Add a product row.
  const addProductRow = () => {
    setPurchaseItems((previous) => [
      ...previous,
      { product: null, quantity: 1 },
    ]);
  };

  // Update a product row.
  const updateProductRow = (index, field, value) => {
    setPurchaseItems((previous) =>
      previous.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  // Remove a product row.
  const removeProductRow = (index) => {
    setPurchaseItems((previous) =>
      previous.filter((_, itemIndex) => itemIndex !== index)
    );
  };

  // Reset purchase form.
  const resetForm = () => {
    setSelectedVendor(null);
    setOrderDate(dayjs());
    setPurchaseItems([{ product: null, quantity: 1 }]);
  };

  // Create purchase order and its items.
  const handleCreatePurchaseOrder = async () => {
    if (!selectedVendor) {
      message.warning("Please select a vendor.");
      return;
    }

    if (!orderDate) {
      message.warning("Please select an order date.");
      return;
    }

    if (purchaseItems.length === 0) {
      message.warning("Please add at least one product.");
      return;
    }

    const invalidItem = purchaseItems.some(
      (item) =>
        !item.product ||
        !item.quantity ||
        Number(item.quantity) <= 0
    );

    if (invalidItem) {
      message.warning(
        "Please select a product and enter a valid quantity for every row."
      );
      return;
    }

    const selectedProductIds = purchaseItems.map(
      (item) => item.product
    );

    if (new Set(selectedProductIds).size !== selectedProductIds.length) {
      message.warning(
        "A product can only appear once in this purchase order. Update its quantity instead."
      );
      return;
    }

    setSaving(true);

    let createdOrder = null;

    try {
      // Step 1: Create purchase order.
      const orderResponse = await api.post("/purchase-orders/", {
        vendor: selectedVendor,
        order_date: orderDate.format("YYYY-MM-DD"),
      });

      createdOrder = orderResponse.data;

      // Step 2: Add products to the purchase order.
      for (const item of purchaseItems) {
        await api.post("/purchase-order-items/", {
          purchase_order: createdOrder.id,
          product: item.product,
          quantity: Number(item.quantity),
        });
      }

      message.success("Purchase order created successfully.");

      setCreateModalOpen(false);
      resetForm();

      await fetchData();

    } catch (error) {
      console.error("Purchase order creation error:", error);

      if (createdOrder) {
        message.error(
          `Purchase Order #${createdOrder.id} was created, but adding all items failed. Please check its items before retrying.`
        );
        await fetchData();
      } else {
        message.error(
          error.response?.data?.detail ||
          error.response?.data?.error ||
          "Unable to create purchase order."
        );
      }

    } finally {
      setSaving(false);
    }
  };

  // Confirm purchase order.
  const handleConfirm = async (orderId) => {
    try {
      await api.post(`/purchase-orders/${orderId}/confirm/`);

      message.success("Purchase order confirmed successfully.");

      fetchData();

    } catch (error) {
      message.error(
        error.response?.data?.error ||
        "Unable to confirm purchase order."
      );
    }
  };

  // Open receiving modal.
  const openReceiveModal = (order) => {
    setSelectedOrder(order);
    setSelectedWarehouse(null);
    setReceiveModalOpen(true);
  };

  // Receive products into warehouse.
  const handleReceive = async () => {
    if (!selectedWarehouse) {
      message.warning("Please select a warehouse.");
      return;
    }

    try {
      await api.post(
        `/purchase-orders/${selectedOrder.id}/receive/`,
        {
          warehouse: selectedWarehouse,
        }
      );

      message.success(
        "Products received into warehouse successfully."
      );

      setReceiveModalOpen(false);
      setSelectedOrder(null);
      setSelectedWarehouse(null);

      fetchData();

    } catch (error) {
      message.error(
        error.response?.data?.error ||
        "Unable to receive purchase order."
      );
    }
  };

  // Purchase order table.
  const columns = [
    {
      title: "Order ID",
      dataIndex: "id",
      key: "id",
      width: 90,
    },
    {
      title: "Vendor",
      dataIndex: "vendor",
      key: "vendor",
      render: (vendor) => getVendorName(vendor),
    },
    {
      title: "Order Date",
      dataIndex: "order_date",
      key: "order_date",
    },
    {
      title: "Total Amount",
      dataIndex: "total_amount",
      key: "total_amount",
      render: (amount) =>
        `₹ ${Number(amount || 0).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => {
        const colors = {
          PENDING: "orange",
          CONFIRMED: "blue",
          RECEIVED: "green",
          CANCELLED: "red",
        };

        return (
          <Tag color={colors[status] || "default"}>
            {status}
          </Tag>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      fixed: "right",
      render: (_, record) => (
        <Space wrap>
          {record.status === "PENDING" && (
            <Popconfirm
              title="Confirm this purchase order?"
              description="Once confirmed, it can be received into a warehouse."
              onConfirm={() => handleConfirm(record.id)}
              okText="Confirm"
              cancelText="Cancel"
            >
              <Button
                type="primary"
                size="small"
                icon={<CheckCircleOutlined />}
              >
                Confirm
              </Button>
            </Popconfirm>
          )}

          {record.status === "CONFIRMED" && (
            <Button
              type="primary"
              size="small"
              icon={<InboxOutlined />}
              onClick={() => openReceiveModal(record)}
            >
              Receive
            </Button>
          )}
        </Space>
      ),
    },
  ];

  // Product rows inside creation modal.
  const productColumns = [
    {
      title: "Product",
      key: "product",
      width: "40%",
      render: (_, record, index) => {
        const selectedIds = purchaseItems
          .filter((_, itemIndex) => itemIndex !== index)
          .map((item) => item.product);

        return (
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Select product"
            style={{ width: "100%" }}
            value={record.product}
            onChange={(value) =>
              updateProductRow(index, "product", value)
            }
            options={products.map((product) => ({
              value: product.id,
              label: `${product.name} (${product.sku || product.id})`,
              disabled: selectedIds.includes(product.id),
            }))}
          />
        );
      },
    },
    {
      title: "Unit Price",
      key: "price",
      render: (_, record) =>
        `₹ ${getProductPrice(record.product).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
        })}`,
    },
    {
      title: "Quantity",
      key: "quantity",
      width: 120,
      render: (_, record, index) => (
        <InputNumber
          min={1}
          precision={0}
          value={record.quantity}
          style={{ width: "100%" }}
          onChange={(value) =>
            updateProductRow(index, "quantity", value)
          }
        />
      ),
    },
    {
      title: "Subtotal",
      key: "subtotal",
      render: (_, record) =>
        `₹ ${getItemSubtotal(record).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
        })}`,
    },
    {
      title: "",
      key: "remove",
      width: 55,
      render: (_, record, index) => (
        <Button
          danger
          type="text"
          icon={<DeleteOutlined />}
          disabled={purchaseItems.length === 1}
          onClick={() => removeProductRow(index)}
        />
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>

      {/* Header */}
      <Card>
        <Space
          style={{
            width: "100%",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <div>
            <Title level={3} style={{ margin: 0 }}>
              Purchase Management
            </Title>
            <Text type="secondary">
              Manage vendors, purchase orders and warehouse receiving.
            </Text>
          </div>

          <Space wrap>
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchData}
            >
              Refresh
            </Button>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateModalOpen(true)}
            >
              Add Purchase Order
            </Button>
          </Space>
        </Space>
      </Card>

      {/* Purchase order list */}
      <Card
        title="Purchase Orders"
        style={{ marginTop: 20 }}
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={orders}
          loading={loading}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 850 }}
          locale={{
            emptyText: (
              <Empty description="No purchase orders found. Create your first purchase order." />
            ),
          }}
        />
      </Card>

      {/* Create Purchase Order Modal */}
      <Modal
        title="Create Purchase Order"
        open={createModalOpen}
        onCancel={() => {
          if (!saving) {
            setCreateModalOpen(false);
            resetForm();
          }
        }}
        onOk={handleCreatePurchaseOrder}
        confirmLoading={saving}
        okText="Create Purchase Order"
        cancelText="Cancel"
        width={950}
        destroyOnHidden
      >
        <Space direction="vertical" style={{ width: "100%" }} size="large">

          <Alert
            type="info"
            showIcon
            message="Purchase order information"
            description="Select a vendor, choose products and enter quantities. Product prices are taken from your product catalogue."
          />

          {/* Vendor and date */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            <div>
              <Text strong>Vendor</Text>

              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Select vendor"
                style={{ width: "100%", marginTop: 8 }}
                value={selectedVendor}
                onChange={setSelectedVendor}
                options={vendors.map((vendor) => ({
                  value: vendor.id,
                  label: vendor.name || vendor.vendor_name || `Vendor ${vendor.id}`,
                }))}
              />
            </div>

            <div>
              <Text strong>Order Date</Text>

              <DatePicker
                style={{ width: "100%", marginTop: 8 }}
                value={orderDate}
                onChange={setOrderDate}
                format="YYYY-MM-DD"
              />
            </div>
          </div>

          <Divider />

          {/* Product selection */}
          <Space
            style={{
              width: "100%",
              justifyContent: "space-between",
            }}
          >
            <Title level={5} style={{ margin: 0 }}>
              Purchase Products
            </Title>

            <Button
              type="dashed"
              icon={<PlusOutlined />}
              onClick={addProductRow}
            >
              Add Product
            </Button>
          </Space>

          {products.length === 0 && (
            <Alert
              type="warning"
              showIcon
              message="No products available."
              description="Please add products in Inventory → Products before creating a purchase order."
            />
          )}

          <Table
            rowKey={(_, index) => index}
            columns={productColumns}
            dataSource={purchaseItems}
            pagination={false}
            size="small"
            scroll={{ x: 650 }}
          />

          {/* Total */}
          <Card
            size="small"
            style={{ background: "#f5f7fa" }}
          >
            <Space
              style={{
                width: "100%",
                justifyContent: "space-between",
              }}
            >
              <Text strong>Purchase Order Total</Text>

              <Title
                level={4}
                style={{ margin: 0, color: "#1677ff" }}
              >
                ₹ {totalAmount.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Title>
            </Space>
          </Card>

          <Text type="secondary" style={{ fontSize: 12 }}>
            Note: The backend calculates and stores the actual item subtotals
            and purchase order total. This frontend total is a preview.
          </Text>

        </Space>
      </Modal>

      {/* Receive Purchase Order Modal */}
      <Modal
        title="Receive Purchase Order"
        open={receiveModalOpen}
        onCancel={() => setReceiveModalOpen(false)}
        onOk={handleReceive}
        okText="Receive Products"
      >
        <Text>
          Select the warehouse where you want to store the purchased products.
        </Text>

        <Select
          showSearch
          optionFilterProp="label"
          style={{ width: "100%", marginTop: 16 }}
          placeholder="Select warehouse"
          value={selectedWarehouse}
          onChange={setSelectedWarehouse}
          options={warehouses.map((warehouse) => ({
            value: warehouse.id,
            label: warehouse.name,
          }))}
        />
      </Modal>

    </div>
  );
};

export default PurchaseManagement;
