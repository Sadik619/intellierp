
import React, { useEffect, useState } from "react";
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
  Space,
  Spin,
  Table,
  Typography,
  Statistic,
  message,
} from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import api from "../services/api";

const { Title, Text } = Typography;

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

const ProductManagement = ({ companyId }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [form] = Form.useForm();

  const fetchProducts = async () => {
    setLoading(true);

    try {
      const response = await api.get("/products/");
      const allProducts = getList(response);

      // Display only products belonging to the logged-in company.
      const companyProducts =
        companyId == null
          ? []
          : allProducts.filter(
              (product) =>
                Number(product.company) === Number(companyId)
            );

      setProducts(companyProducts);
    } catch (error) {
      console.error(
        "Product loading error:",
        error.response?.data || error
      );
      message.error("Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId != null) {
      fetchProducts();
    }
  }, [companyId]);

  const openCreateModal = () => {
    setEditingProduct(null);
    form.resetFields();

    form.setFieldsValue({
      quantity: 0,
      price: 0,
    });

    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);

    form.setFieldsValue({
      name: product.name,
      sku: product.sku,
      price: Number(product.price),
      quantity: product.quantity,
    });

    setModalOpen(true);
  };

  const handleSubmit = async (values) => {
    if (companyId == null) {
      message.error("Company information is not available.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: values.name.trim(),
        sku: values.sku.trim(),
        price: values.price,
        quantity: values.quantity,
      };

      if (editingProduct) {
        await api.patch(
          `/products/${editingProduct.id}/`,
          payload
        );

        message.success("Product updated successfully.");
      } else {
        await api.post("/products/", {
          ...payload,
          company: companyId,
        });

        message.success("Product created successfully.");
      }

      setModalOpen(false);
      form.resetFields();
      await fetchProducts();
    } catch (error) {
      console.error(
        "Product save error:",
        error.response?.data || error
      );

      const errorData = error.response?.data;

      const errorMessage =
        errorData?.sku?.[0] ||
        errorData?.name?.[0] ||
        errorData?.detail ||
        errorData?.non_field_errors?.[0] ||
        "Unable to save product.";

      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (productId) => {
    try {
      await api.delete(`/products/${productId}/`);

      message.success("Product deleted successfully.");
      await fetchProducts();
    } catch (error) {
      console.error(
        "Product delete error:",
        error.response?.data || error
      );

      message.error(
        error.response?.data?.detail ||
          "Unable to delete product."
      );
    }
  };

  const filteredProducts = products.filter((product) => {
    const search = searchText.toLowerCase();

    return (
      product.name?.toLowerCase().includes(search) ||
      product.sku?.toLowerCase().includes(search)
    );
  });

  const totalValue = products.reduce(
    (total, product) =>
      total +
      Number(product.price || 0) *
        Number(product.quantity || 0),
    0
  );

  const columns = [
    {
      title: "Product ID",
      dataIndex: "id",
      key: "id",
    },
    {
      title: "Product Name",
      dataIndex: "name",
      key: "name",
      render: (name) => <Text strong>{name}</Text>,
    },
    {
      title: "SKU",
      dataIndex: "sku",
      key: "sku",
    },
    {
      title: "Price",
      dataIndex: "price",
      key: "price",
      render: (price) => formatPrice(price),
    },
    {
      title: "Quantity",
      dataIndex: "quantity",
      key: "quantity",
    },
    {
      title: "Inventory Value",
      key: "inventory_value",
      render: (_, product) =>
        formatPrice(
          Number(product.price || 0) *
            Number(product.quantity || 0)
        ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, product) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => openEditModal(product)}
            title="Edit product"
          />

          <Popconfirm
            title="Delete this product?"
            description="This action cannot be undone."
            onConfirm={() => handleDelete(product.id)}
            okText="Delete"
            cancelText="Cancel"
          >
            <Button
              danger
              type="text"
              icon={<DeleteOutlined />}
              title="Delete product"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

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
          <Title level={2}>Product Management</Title>
          <Text type="secondary">
            Create, view, update and manage your company products.
          </Text>
        </div>

        <Space>
          <Button
            icon={<ReloadOutlined />}
            onClick={fetchProducts}
            loading={loading}
          >
            Refresh
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreateModal}
            disabled={companyId == null}
          >
            Add Product
          </Button>
        </Space>
      </Space>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="Total Products"
              value={products.length}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="Total Stock Quantity"
              value={products.reduce(
                (total, product) =>
                  total + Number(product.quantity || 0),
                0
              )}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="Product Inventory Value"
              value={totalValue}
              precision={2}
              prefix="₹"
            />
          </Card>
        </Col>
      </Row>

      {companyId == null && (
        <Alert
          type="warning"
          showIcon
          message="Company profile is still loading."
          style={{ marginBottom: 20 }}
        />
      )}

      <Card>
        <Row
          justify="space-between"
          align="middle"
          gutter={[12, 12]}
          style={{ marginBottom: 20 }}
        >
          <Col xs={24} md={12}>
            <Title level={4} style={{ margin: 0 }}>
              Products List
            </Title>
          </Col>

          <Col xs={24} md={12}>
            <Input
              placeholder="Search by product name or SKU"
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(event) =>
                setSearchText(event.target.value)
              }
              allowClear
            />
          </Col>
        </Row>

        {loading ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <Spin size="large" />
          </div>
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={filteredProducts}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
            }}
            locale={{
              emptyText: "No products found.",
            }}
            scroll={{ x: true }}
          />
        )}
      </Card>

      <Modal
        title={
          editingProduct ? "Edit Product" : "Create Product"
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
        }}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="name"
            label="Product Name"
            rules={[
              {
                required: true,
                message: "Please enter product name.",
              },
              {
                max: 200,
                message: "Maximum 200 characters allowed.",
              },
            ]}
          >
            <Input placeholder="Enter product name" />
          </Form.Item>

          <Form.Item
            name="sku"
            label="SKU"
            rules={[
              {
                required: true,
                message: "Please enter product SKU.",
              },
              {
                max: 50,
                message: "Maximum 50 characters allowed.",
              },
            ]}
          >
            <Input placeholder="Enter product SKU" />
          </Form.Item>

          <Form.Item
            name="price"
            label="Price"
            rules={[
              {
                required: true,
                message: "Please enter product price.",
              },
            ]}
          >
            <InputNumber
              min={0}
              precision={2}
              style={{ width: "100%" }}
              placeholder="Enter price"
            />
          </Form.Item>

          <Form.Item
            name="quantity"
            label="Initial Quantity"
            rules={[
              {
                required: true,
                message: "Please enter quantity.",
              },
            ]}
          >
            <InputNumber
              min={0}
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
              <Button onClick={() => setModalOpen(false)}>
                Cancel
              </Button>

              <Button
                type="primary"
                htmlType="submit"
                loading={saving}
              >
                {editingProduct
                  ? "Update Product"
                  : "Create Product"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProductManagement;
