
import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Form,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Typography,
  message,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import api from "../services/api";

const { Title, Text } = Typography;

const getList = (response) => {
  if (Array.isArray(response.data)) return response.data;
  return response.data?.results || [];
};

const SalesOrderItems = ({ companyId }) => {
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);

    try {
      const [orderResponse, productResponse, itemResponse] =
        await Promise.all([
          api.get("/sales-orders/"),
          api.get("/products/"),
          api.get("/sales-order-items/"),
        ]);

      const allOrders = getList(orderResponse);
      const allProducts = getList(productResponse);
      const allItems = getList(itemResponse);

      const customerResponse = await api.get("/customers/");
      const customers = getList(customerResponse);

      const companyCustomers = customers.filter(
        (customer) => Number(customer.company) === Number(companyId)
      );

      const customerIds = new Set(
        companyCustomers.map((customer) => Number(customer.id))
      );

      const companyOrders = allOrders.filter((order) =>
        customerIds.has(Number(order.customer))
      );

      const orderIds = new Set(
        companyOrders.map((order) => Number(order.id))
      );

      const companyProducts = allProducts.filter(
        (product) => Number(product.company) === Number(companyId)
      );

      const companyItems = allItems.filter((item) =>
        orderIds.has(Number(item.sales_order))
      );

      setOrders(companyOrders);
      setProducts(companyProducts);
      setItems(companyItems);
    } catch (error) {
      console.error("Sales order items loading error:", error);
      message.error("Unable to load sales order items.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [companyId]);

  const getOrder = (id) =>
    orders.find((order) => Number(order.id) === Number(id));

  const getProduct = (id) =>
    products.find((product) => Number(product.id) === Number(id));

  const getOrderLabel = (id) => {
    const order = getOrder(id);
    return order ? `Order #${order.id}` : `Order #${id}`;
  };

  const getProductName = (id) => {
    const product = getProduct(id);
    return product?.name || `Product #${id}`;
  };

  const openCreateModal = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({
      sales_order: selectedOrder || undefined,
      quantity: 1,
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    form.setFieldsValue({
      sales_order: item.sales_order,
      product: item.product,
      quantity: item.quantity,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values) => {
    try {
      const payload = {
        sales_order: values.sales_order,
        product: values.product,
        quantity: values.quantity,
      };

      if (editingItem) {
        // Existing backend serializer keeps product and unit price
        // unchanged during updates. Update only the quantity.
        await api.patch(`/sales-order-items/${editingItem.id}/`, {
          quantity: values.quantity,
        });

        message.success("Sales order item updated.");
      } else {
        await api.post("/sales-order-items/", payload);
        message.success("Product added to sales order.");
      }

      setModalOpen(false);
      form.resetFields();
      fetchData();
    } catch (error) {
      console.error(
        "Sales order item save error:",
        error.response?.data || error
      );

      const errorData = error.response?.data;
      const errorMessage =
        typeof errorData === "string"
          ? errorData
          : errorData?.detail ||
            errorData?.quantity?.[0] ||
            errorData?.non_field_errors?.[0] ||
            "Unable to save sales order item.";

      message.error(errorMessage);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/sales-order-items/${id}/`);
      message.success("Sales order item deleted.");
      fetchData();
    } catch (error) {
      console.error("Delete item error:", error);
      message.error("Unable to delete sales order item.");
    }
  };

  const columns = [
    {
      title: "Item ID",
      dataIndex: "id",
      key: "id",
    },
    {
      title: "Sales Order",
      dataIndex: "sales_order",
      key: "sales_order",
      render: (id) => getOrderLabel(id),
    },
    {
      title: "Product",
      dataIndex: "product",
      key: "product",
      render: (id) => getProductName(id),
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
      render: (price) =>
        `₹${Number(price || 0).toLocaleString("en-IN", {
          minimumFractionDigits: 2,
        })}`,
    },
    {
      title: "Subtotal",
      dataIndex: "subtotal",
      key: "subtotal",
      render: (subtotal) => (
        <Text strong>
          ₹
          {Number(subtotal || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
          })}
        </Text>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
          />
          <Popconfirm
            title="Remove this product from the order?"
            onConfirm={() => handleDelete(record.id)}
            okText="Delete"
            cancelText="Cancel"
          >
            <Button danger type="text" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const filteredItems = selectedOrder
    ? items.filter(
        (item) => Number(item.sales_order) === Number(selectedOrder)
      )
    : items;

  return (
    <div style={{ padding: 24 }}>
      <Space
        style={{
          width: "100%",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <div>
          <Title level={2}>Sales Order Items</Title>
          <Text type="secondary">
            Manage products and quantities within sales orders.
          </Text>
        </div>

        <Space>
          <Button icon={<ReloadOutlined />} onClick={fetchData}>
            Refresh
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreateModal}
            disabled={orders.length === 0 || products.length === 0}
          >
            Add Product
          </Button>
        </Space>
      </Space>

      <Card style={{ marginBottom: 20 }}>
        <Title level={3}>{filteredItems.length}</Title>
        <Text type="secondary">Total Order Items</Text>
      </Card>

      {products.length === 0 && !loading && (
        <Alert
          type="warning"
          showIcon
          message="No products available"
          description="Create products in Inventory before adding them to sales orders."
          style={{ marginBottom: 20 }}
        />
      )}

      <Card style={{ marginBottom: 20 }}>
        <Text strong>Filter by Sales Order</Text>
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="All sales orders"
          style={{ width: "100%", marginTop: 10 }}
          value={selectedOrder}
          onChange={setSelectedOrder}
          options={orders.map((order) => ({
            value: order.id,
            label: `Order #${order.id}`,
          }))}
        />
      </Card>

      <Card>
        {loading ? (
          <Spin />
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={filteredItems}
            pagination={{ pageSize: 10, showSizeChanger: true }}
            locale={{ emptyText: "No items found." }}
            scroll={{ x: true }}
          />
        )}
      </Card>

      <Modal
        title={editingItem ? "Edit Order Item" : "Add Product to Order"}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="sales_order"
            label="Sales Order"
            rules={[{ required: true, message: "Select a sales order" }]}
          >
            <Select
              placeholder="Select sales order"
              disabled={!!editingItem}
              options={orders.map((order) => ({
                value: order.id,
                label: `Order #${order.id}`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="product"
            label="Product"
            rules={[{ required: true, message: "Select a product" }]}
          >
            <Select
              placeholder="Select product"
              disabled={!!editingItem}
              showSearch
              optionFilterProp="label"
              options={products.map((product) => ({
                value: product.id,
                label: `${product.name} - ₹${Number(
                  product.price || 0
                ).toLocaleString("en-IN")}`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="quantity"
            label="Quantity"
            rules={[
              { required: true, message: "Enter quantity" },
              {
                type: "number",
                min: 1,
                message: "Quantity must be at least 1",
              },
            ]}
          >
            <InputNumber min={1} precision={0} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item>
            <Space style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="primary" htmlType="submit">
                {editingItem ? "Update Item" : "Add Item"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SalesOrderItems;
