
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
  TruckOutlined,
} from "@ant-design/icons";
import api from "../services/api";

const { Title, Text } = Typography;

const ORDER_STATUSES = [
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Partially Fulfilled", value: "PARTIALLY_FULFILLED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Cancelled", value: "CANCELLED" },
];

const getList = (response) => {
  if (Array.isArray(response.data)) {
    return response.data;
  }

  return response.data?.results || [];
};

const formatPrice = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const SalesOrders = ({ companyId }) => {
const [orders, setOrders] = useState([]);
const [customers, setCustomers] = useState([]);
const [products, setProducts] = useState([]);
const [orderItems, setOrderItems] = useState([]);

const [loading, setLoading] = useState(false);
const [saving, setSaving] = useState(false);

const [modalOpen, setModalOpen] = useState(false);
const [itemModalOpen, setItemModalOpen] = useState(false);

const [viewOrder, setViewOrder] = useState(null);
const [editingOrder, setEditingOrder] = useState(null);
const [editingItem, setEditingItem] = useState(null);
const [warehouses, setWarehouses] = useState([]);
const [shipmentModalOpen, setShipmentModalOpen] = useState(false);
const [selectedOrderForShipment, setSelectedOrderForShipment] = useState(null);
const [creatingShipment, setCreatingShipment] = useState(false);

const [shipmentForm] = Form.useForm();

  const [selectedOrderForItem, setSelectedOrderForItem] =
    useState(null);

  const [form] = Form.useForm();
  const [itemForm] = Form.useForm();

  // --------------------------------------------------
  // Load customers, orders, products and order items
  // --------------------------------------------------

  const fetchData = async () => {
    if (companyId == null) {
      return;
    }

    setLoading(true);

    try {
      const [
        customerResponse,
        orderResponse,
        productResponse,
        itemResponse,
        warehouseResponse,
      ] = await Promise.all([
        api.get("/customers/"),
        api.get("/sales-orders/"),
        api.get("/products/"),
        api.get("/sales-order-items/"),
        api.get("/warehouses/"),
      ]);

      const allCustomers = getList(customerResponse);
      const allOrders = getList(orderResponse);
      const allProducts = getList(productResponse);
      const allItems = getList(itemResponse);
      const allWarehouses = getList(warehouseResponse);

      const companyWarehouses = allWarehouses.filter(
        (warehouse) =>
          Number(warehouse.company) === Number(companyId)
      );

      setWarehouses(companyWarehouses);
      // Filter customers by company.
      const companyCustomers = allCustomers.filter(
        (customer) =>
          Number(customer.company) === Number(companyId)
      );

      const customerIds = new Set(
        companyCustomers.map((customer) => Number(customer.id))
      );

      // Only orders belonging to this company's customers.
      const companyOrders = allOrders.filter((order) =>
        customerIds.has(Number(order.customer))
      );

      const companyProducts = allProducts.filter(
        (product) =>
          Number(product.company) === Number(companyId)
      );

      const orderIds = new Set(
        companyOrders.map((order) => Number(order.id))
      );

      const companyItems = allItems.filter((item) =>
        orderIds.has(Number(item.sales_order))
      );

      setCustomers(companyCustomers);
      setOrders(companyOrders);
      setProducts(companyProducts);
      setOrderItems(companyItems);
    } catch (error) {
      console.error(
        "Sales order loading error:",
        error.response?.data || error
      );

      message.error("Unable to load sales order information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId != null) {
      fetchData();
    }
  }, [companyId]);

  // --------------------------------------------------
  // Helpers
  // --------------------------------------------------

  const getCustomerName = (customerId) => {
    const customer = customers.find(
      (item) => Number(item.id) === Number(customerId)
    );

    return customer?.name || `Customer #${customerId}`;
  };

  const getProductName = (productId) => {
    const product = products.find(
      (item) => Number(item.id) === Number(productId)
    );

    return product?.name || `Product #${productId}`;
  };

  const getItemsForOrder = (orderId) =>
    orderItems.filter(
      (item) => Number(item.sales_order) === Number(orderId)
    );

  const getOrderTotal = (order) => {
    if (order.total_amount !== undefined && order.total_amount !== null) {
      return Number(order.total_amount);
    }

    return getItemsForOrder(order.id).reduce(
      (total, item) =>
        total + Number(item.subtotal || 0),
      0
    );
  };

  const getStatusColor = (status) => {
    const colors = {
      PENDING: "orange",
      CONFIRMED: "blue",
      PARTIALLY_FULFILLED: "purple",
      COMPLETED: "green",
      CANCELLED: "red",
    };

    return colors[status] || "default";
  };

  // --------------------------------------------------
  // Create and edit sales orders
  // --------------------------------------------------

  const openCreateModal = () => {
    setEditingOrder(null);
    form.resetFields();

    form.setFieldsValue({
      status: "PENDING",
      order_date: new Date().toISOString().slice(0, 10),
    });

    setModalOpen(true);
  };

  const openEditModal = (order) => {
    setEditingOrder(order);

    form.setFieldsValue({
      customer: order.customer,
      order_date: order.order_date,
      status: order.status,
    });

    setModalOpen(true);
  };

  const handleOrderSubmit = async (values) => {
    setSaving(true);

    try {
      const payload = {
        customer: values.customer,
        order_date: values.order_date,
        status: values.status,
      };

      if (editingOrder) {
        await api.patch(
          `/sales-orders/${editingOrder.id}/`,
          payload
        );

        message.success("Sales order updated successfully.");
      } else {
        await api.post("/sales-orders/", payload);

        message.success(
          "Sales order created. You can now add products."
        );
      }

      setModalOpen(false);
      form.resetFields();

      await fetchData();
    } catch (error) {
      console.error(
        "Sales order save error:",
        error.response?.data || error
      );

      message.error(
        error.response?.data?.detail ||
          "Unable to save sales order."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrder = async (id) => {
    try {
      await api.delete(`/sales-orders/${id}/`);

      message.success("Sales order deleted successfully.");

      if (Number(viewOrder?.id) === Number(id)) {
        setViewOrder(null);
      }

      await fetchData();
    } catch (error) {
      console.error(
        "Sales order delete error:",
        error.response?.data || error
      );

      message.error(
        error.response?.data?.detail ||
          "Unable to delete sales order."
      );
    }
  };

  // --------------------------------------------------
  // Add and edit order items
  // --------------------------------------------------

  const openAddItemModal = (order) => {
    setSelectedOrderForItem(order);
    setEditingItem(null);

    itemForm.resetFields();

    itemForm.setFieldsValue({
      quantity: 1,
    });

    setItemModalOpen(true);
  };

  const openEditItemModal = (item) => {
    setSelectedOrderForItem(
      orders.find(
        (order) =>
          Number(order.id) === Number(item.sales_order)
      )
    );

    setEditingItem(item);

    itemForm.setFieldsValue({
      product: item.product,
      quantity: item.quantity,
    });

    setItemModalOpen(true);
  };

  const handleItemSubmit = async (values) => {
    if (!selectedOrderForItem) {
      message.error("Please select a sales order.");
      return;
    }

    setSaving(true);

    try {
      if (editingItem) {
        // Existing backend behavior: update quantity only.
        await api.patch(
          `/sales-order-items/${editingItem.id}/`,
          {
            quantity: values.quantity,
          }
        );

        message.success("Order item updated successfully.");
      } else {
        await api.post("/sales-order-items/", {
          sales_order: selectedOrderForItem.id,
          product: values.product,
          quantity: values.quantity,
        });

        message.success("Product added to sales order.");
      }

      setItemModalOpen(false);
      itemForm.resetFields();
      setEditingItem(null);

      await fetchData();

      // Refresh the selected order details.
      const updatedOrder = orders.find(
        (order) =>
          Number(order.id) === Number(selectedOrderForItem.id)
      );

      if (updatedOrder) {
        const response = await api.get(
          `/sales-orders/${updatedOrder.id}/`
        );

        setViewOrder(response.data);
      }
    } catch (error) {
      console.error(
        "Order item save error:",
        error.response?.data || error
      );

      const errorData = error.response?.data;

      message.error(
        errorData?.detail ||
          errorData?.quantity?.[0] ||
          errorData?.non_field_errors?.[0] ||
          "Unable to save order item."
      );
    } finally {
      setSaving(false);
    }
  };
  const openCreateShipmentModal = (order) => {
  const customer = customers.find(
    (item) => Number(item.id) === Number(order.customer)
  );

  const items = getItemsForOrder(order.id);

  if (!items.length) {
    message.warning("Add products to this sales order first.");
    return;
  }

  if (!["CONFIRMED", "PARTIALLY_FULFILLED"].includes(order.status)) {
    message.warning(
      "Only confirmed or partially fulfilled orders can be shipped."
    );
    return;
  }

  if (!warehouses.length) {
    message.warning("No warehouses are available for your company.");
    return;
  }

  setSelectedOrderForShipment(order);

  shipmentForm.resetFields();

  shipmentForm.setFieldsValue({
    destination: customer?.address || "",
  });

  setShipmentModalOpen(true);
};

const handleShipmentSubmit = async (values) => {
  if (!selectedOrderForShipment) return;

  setCreatingShipment(true);

  try {
    const payload = {
      sales_order: selectedOrderForShipment.id,
      warehouse: values.warehouse,
      origin: values.origin,
      destination: values.destination,
      expected_delivery_date: values.expected_delivery_date || null,
      distance_km: values.distance_km ?? null,
      tracking_location: values.origin,
      tracking_remarks: "Shipment created from Sales Orders.",
    };

    await api.post("/shipments/", payload);

    message.success(
      `Shipment created for Sales Order #${selectedOrderForShipment.id}.`
    );

    setShipmentModalOpen(false);
    setSelectedOrderForShipment(null);
    shipmentForm.resetFields();

    await fetchData();
  } catch (error) {
    console.error(
      "Shipment creation error:",
      error.response?.data || error
    );

    const errorData = error.response?.data;

    const errorMessage =
      typeof errorData === "object"
        ? Object.entries(errorData)
            .map(([key, value]) =>
              `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
            )
            .join(" | ")
        : "Unable to create shipment.";

    message.error(errorMessage);
  } finally {
    setCreatingShipment(false);
  }
};
  const handleDeleteItem = async (itemId) => {
    try {
      await api.delete(`/sales-order-items/${itemId}/`);

      message.success("Product removed from sales order.");

      await fetchData();

      if (viewOrder) {
        const response = await api.get(
          `/sales-orders/${viewOrder.id}/`
        );

        setViewOrder(response.data);
      }
    } catch (error) {
      console.error(
        "Order item delete error:",
        error.response?.data || error
      );

      message.error(
        error.response?.data?.detail ||
          "Unable to remove product from order."
      );
    }
  };

  // --------------------------------------------------
  // Order item table inside order details
  // --------------------------------------------------

  const viewedOrderItems = useMemo(() => {
    if (!viewOrder) {
      return [];
    }

    return getItemsForOrder(viewOrder.id);
  }, [orderItems, viewOrder, products]);

  const itemColumns = [
    {
      title: "Product",
      dataIndex: "product",
      key: "product",
      render: (productId) => (
        <Text strong>{getProductName(productId)}</Text>
      ),
    },
    {
      title: "Quantity",
      dataIndex: "quantity",
      key: "quantity",
    },
    {
      title: "Unit Price",
      dataIndex: "unit_price",
      key: "unit_price",
      render: (price) => formatPrice(price),
    },
    {
      title: "Subtotal",
      dataIndex: "subtotal",
      key: "subtotal",
      render: (subtotal) => (
        <Text strong>{formatPrice(subtotal)}</Text>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, item) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            title="Edit quantity"
            onClick={() => openEditItemModal(item)}
          />

          <Popconfirm
            title="Remove this product from the order?"
            onConfirm={() => handleDeleteItem(item.id)}
            okText="Remove"
            cancelText="Cancel"
          >
            <Button
              danger
              type="text"
              icon={<DeleteOutlined />}
              title="Remove product"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // --------------------------------------------------
  // Sales order table
  // --------------------------------------------------

  const orderColumns = [
    {
      title: "Order ID",
      dataIndex: "id",
      key: "id",
      render: (id) => <Text strong>#{id}</Text>,
    },
    {
      title: "Customer",
      dataIndex: "customer",
      key: "customer",
      render: (customerId) => getCustomerName(customerId),
    },
    {
      title: "Order Date",
      dataIndex: "order_date",
      key: "order_date",
    },
    {
      title: "Items",
      key: "items",
      render: (_, order) => getItemsForOrder(order.id).length,
    },
    {
      title: "Total Amount",
      dataIndex: "total_amount",
      key: "total_amount",
      render: (_, order) => formatPrice(getOrderTotal(order)),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={getStatusColor(status)}>
          {status?.replaceAll("_", " ")}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, order) => (
        <Space>
          <Button
            type="primary"
            ghost
            size="small"
            icon={<TruckOutlined />}
            title="Create shipment"
            disabled={
              !["CONFIRMED", "PARTIALLY_FULFILLED"].includes(order.status) ||
              getItemsForOrder(order.id).length === 0
            }
            onClick={() => openCreateShipmentModal(order)}
          >
            Create Shipment
          </Button>

          <Button
            type="text"
            icon={<EyeOutlined />}
            title="View order and products"
            onClick={() => setViewOrder(order)}
          />

          <Button
            type="text"
            icon={<EditOutlined />}
            title="Edit order"
            onClick={() => openEditModal(order)}
          />

          <Popconfirm
            title="Delete this sales order?"
            description="This action may be restricted if related records exist."
            onConfirm={() => handleDeleteOrder(order.id)}
            okText="Delete"
            cancelText="Cancel"
          >
            <Button
              danger
              type="text"
              icon={<DeleteOutlined />}
              title="Delete order"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <div style={{ padding: 24 }}>
      <Space
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
        wrap
      >
        <div>
          <Title level={2}>Sales Orders</Title>
          <Text type="secondary">
            Manage sales orders, customers and products in each order.
          </Text>
        </div>

        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={fetchData}
            loading={loading}
          >
            Refresh
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreateModal}
            disabled={customers.length === 0}
          >
            Create Sales Order
          </Button>
        </Space>
      </Space>

      <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Title level={3}>{orders.length}</Title>
            <Text type="secondary">Total Sales Orders</Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Title level={3}>
              {orders.reduce(
                (total, order) =>
                  total + getItemsForOrder(order.id).length,
                0
              )}
            </Title>
            <Text type="secondary">Total Order Items</Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Title level={3}>
              {formatPrice(
                orders.reduce(
                  (total, order) =>
                    total + getOrderTotal(order),
                  0
                )
              )}
            </Title>
            <Text type="secondary">Total Order Value</Text>
          </Card>
        </Col>
      </Row>

      {customers.length === 0 && !loading && (
        <Alert
          type="warning"
          showIcon
          message="No customers available"
          description="Please add a customer before creating a sales order."
          style={{ marginBottom: 20 }}
        />
      )}

      {products.length === 0 && !loading && (
        <Alert
          type="info"
          showIcon
          message="No products available"
          description="Create products in Inventory → Products before adding them to sales orders."
          style={{ marginBottom: 20 }}
        />
      )}

      <Card title="Sales Orders">
        {loading ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <Spin size="large" />
          </div>
        ) : (
          <Table
            rowKey="id"
            columns={orderColumns}
            dataSource={orders}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
            }}
            locale={{
              emptyText: "No sales orders found.",
            }}
            scroll={{ x: true }}
          />
        )}
      </Card>

      {/* Create / Edit Sales Order Modal */}

      <Modal
        title={
          editingOrder ? "Edit Sales Order" : "Create Sales Order"
        }
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleOrderSubmit}
        >
          <Form.Item
            name="customer"
            label="Customer"
            rules={[
              {
                required: true,
                message: "Please select a customer.",
              },
            ]}
          >
            <Select
              placeholder="Select customer"
              showSearch
              optionFilterProp="label"
              options={customers.map((customer) => ({
                value: customer.id,
                label: customer.name,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="order_date"
            label="Order Date"
            rules={[
              {
                required: true,
                message: "Please select an order date.",
              },
            ]}
          >
            <Input type="date" />
          </Form.Item>

          <Form.Item
            name="status"
            label="Order Status"
            rules={[
              {
                required: true,
                message: "Please select a status.",
              },
            ]}
          >
            <Select options={ORDER_STATUSES} />
          </Form.Item>

          <Form.Item>
            <Space
              style={{
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <Button onClick={() => setModalOpen(false)}>
                Cancel
              </Button>

              <Button
                type="primary"
                htmlType="submit"
                loading={saving}
              >
                {editingOrder ? "Update Order" : "Create Order"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* View Sales Order and its Items */}

      <Modal
        title={`Sales Order #${viewOrder?.id || ""}`}
        open={!!viewOrder}
        onCancel={() => setViewOrder(null)}
        footer={[
          <Button
            key="close"
            onClick={() => setViewOrder(null)}
          >
            Close
          </Button>,
        ]}
        width={900}
        destroyOnHidden
      >
        {viewOrder && (
          <Space
            direction="vertical"
            size="large"
            style={{ width: "100%" }}
          >
            <Card size="small">
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12}>
                  <Text type="secondary">Customer</Text>
                  <br />
                  <Text strong>
                    {getCustomerName(viewOrder.customer)}
                  </Text>
                </Col>

                <Col xs={24} sm={12}>
                  <Text type="secondary">Order Date</Text>
                  <br />
                  <Text strong>{viewOrder.order_date}</Text>
                </Col>

                <Col xs={24} sm={12}>
                  <Text type="secondary">Order Status</Text>
                  <br />
                  <Tag color={getStatusColor(viewOrder.status)}>
                    {viewOrder.status?.replaceAll("_", " ")}
                  </Tag>
                </Col>

                <Col xs={24} sm={12}>
                  <Text type="secondary">Total Amount</Text>
                  <br />
                  <Title level={4} style={{ margin: 0 }}>
                    {formatPrice(getOrderTotal(viewOrder))}
                  </Title>
                </Col>
              </Row>
            </Card>

            <div>
              <Space
                style={{
                  width: "100%",
                  justifyContent: "space-between",
                  marginBottom: 16,
                }}
              >
                <Title level={4} style={{ margin: 0 }}>
                  Order Items
                </Title>

                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => openAddItemModal(viewOrder)}
                  disabled={products.length === 0}
                >
                  Add Product
                </Button>
              </Space>

              <Table
                rowKey="id"
                columns={itemColumns}
                dataSource={viewedOrderItems}
                pagination={false}
                size="small"
                scroll={{ x: true }}
                locale={{
                  emptyText: "No products added to this order yet.",
                }}
              />
            </div>

            <Alert
              type="info"
              showIcon
              message="Order item management"
              description="Add products to this order, update their quantities or remove them. The backend remains responsible for calculating the official order total."
            />
          </Space>
        )}
      </Modal>

      {/* Add / Edit Product in Sales Order */}

      <Modal
        title={
          editingItem
            ? "Edit Order Item"
            : "Add Product to Sales Order"
        }
        open={itemModalOpen}
        onCancel={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={itemForm}
          layout="vertical"
          onFinish={handleItemSubmit}
        >
          <Form.Item label="Sales Order">
            <Input
              value={
                selectedOrderForItem
                  ? `Order #${selectedOrderForItem.id}`
                  : ""
              }
              disabled
            />
          </Form.Item>

          <Form.Item
            name="product"
            label="Product"
            rules={[
              {
                required: true,
                message: "Please select a product.",
              },
            ]}
          >
            <Select
              placeholder="Select product"
              disabled={!!editingItem}
              showSearch
              optionFilterProp="label"
              options={products.map((product) => ({
                value: product.id,
                label: `${product.name} (${product.sku}) - ${formatPrice(
                  product.price
                )}`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="quantity"
            label="Quantity"
            rules={[
              {
                required: true,
                message: "Please enter quantity.",
              },
              {
                type: "number",
                min: 1,
                message: "Quantity must be at least 1.",
              },
            ]}
          >
            <InputNumber
              min={1}
              precision={0}
              style={{ width: "100%" }}
              placeholder="Enter quantity"
            />
          </Form.Item>

          <Form.Item>
            <Space
              style={{
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <Button
                onClick={() => setItemModalOpen(false)}
              >
                Cancel
              </Button>

              <Button
                type="primary"
                htmlType="submit"
                loading={saving}
              >
                {editingItem ? "Update Item" : "Add Product"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Create Shipment from Sales Order */}

<Modal
  title={`Create Shipment — Order #${selectedOrderForShipment?.id || ""}`}
  open={shipmentModalOpen}
  onCancel={() => {
    setShipmentModalOpen(false);
    setSelectedOrderForShipment(null);
    shipmentForm.resetFields();
  }}
  footer={null}
  destroyOnHidden
>
  {selectedOrderForShipment && (
    <>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Sales order details and products will be loaded automatically."
      />

      <Card size="small" style={{ marginBottom: 16 }}>
        <Row gutter={[16, 12]}>
          <Col span={12}>
            <Text type="secondary">Sales Order</Text>
            <br />
            <Text strong>
              #{selectedOrderForShipment.id}
            </Text>
          </Col>

          <Col span={12}>
            <Text type="secondary">Customer</Text>
            <br />
            <Text strong>
              {getCustomerName(selectedOrderForShipment.customer)}
            </Text>
          </Col>

          <Col span={12}>
            <Text type="secondary">Order Total</Text>
            <br />
            <Text strong>
              {formatPrice(getOrderTotal(selectedOrderForShipment))}
            </Text>
          </Col>

          <Col span={12}>
            <Text type="secondary">Products</Text>
            <br />
            <Text strong>
              {getItemsForOrder(selectedOrderForShipment.id).length}
            </Text>
          </Col>
        </Row>
      </Card>

      <Form
        form={shipmentForm}
        layout="vertical"
        onFinish={handleShipmentSubmit}
      >
        <Form.Item
          name="warehouse"
          label="Select Warehouse"
          rules={[
            { required: true, message: "Please select a warehouse." },
          ]}
        >
          <Select
            placeholder="Select warehouse"
            showSearch
            optionFilterProp="label"
            options={warehouses.map((warehouse) => ({
              value: warehouse.id,
              label: warehouse.name,
            }))}
            onChange={(warehouseId) => {
              const warehouse = warehouses.find(
                (item) => Number(item.id) === Number(warehouseId)
              );

              shipmentForm.setFieldValue(
                "origin",
                warehouse?.location || ""
              );
            }}
          />
        </Form.Item>

        <Form.Item
          name="origin"
          label="Origin"
          rules={[{ required: true, message: "Origin is required." }]}
        >
          <Input placeholder="Warehouse location" />
        </Form.Item>

        <Form.Item
          name="destination"
          label="Destination"
          rules={[
            { required: true, message: "Destination is required." },
          ]}
        >
          <Input placeholder="Customer delivery address" />
        </Form.Item>

        <Form.Item
          name="expected_delivery_date"
          label="Expected Delivery Date"
        >
          <Input
            type="date"
            min={new Date().toISOString().slice(0, 10)}
          />
        </Form.Item>

        <Form.Item
          name="distance_km"
          label="Distance (KM)"
        >
          <InputNumber
            min={0}
            style={{ width: "100%" }}
            placeholder="Enter distance"
          />
        </Form.Item>

        <Alert
          type="success"
          showIcon
          message="Products will be allocated automatically when the shipment is saved."
          style={{ marginBottom: 20 }}
        />

        <Form.Item>
          <Space style={{ width: "100%", justifyContent: "flex-end" }}>
            <Button
              onClick={() => setShipmentModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="primary"
              htmlType="submit"
              loading={creatingShipment}
              icon={<TruckOutlined />}
            >
              Save Shipment
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </>
  )}
</Modal>
    </div>
  );
};

export default SalesOrders;
