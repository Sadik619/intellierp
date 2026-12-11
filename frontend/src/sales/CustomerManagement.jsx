
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
} from "@ant-design/icons";

import api from "../services/api";

const { Title, Text } = Typography;
const { TextArea } = Input;

function CustomerManagement({ companyId }) {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);

  const [form] = Form.useForm();

  // Load customers from Django API
  const fetchCustomers = async () => {
    try {
      setLoading(true);

      const response = await api.get("/customers/");

      // Supports both normal DRF lists and paginated responses
      const data = response.data;
      const customerList = Array.isArray(data)
        ? data
        : data.results || [];

      // Display customers belonging to the selected company
      const companyCustomers = customerList.filter(
        (customer) =>
          Number(customer.company) === Number(companyId)
      );

      setCustomers(companyCustomers);
    } catch (error) {
      console.error("Customer API error:", error.response?.data || error);

      message.error(
        error.response?.data?.detail ||
        "Unable to load customers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId) {
      fetchCustomers();
    }
  }, [companyId]);

  // Open form for adding a customer
  const handleAdd = () => {
    setEditingCustomer(null);
    form.resetFields();
    setModalOpen(true);
  };

  // Open form for editing a customer
  const handleEdit = (customer) => {
    setEditingCustomer(customer);

    form.setFieldsValue({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
    });

    setModalOpen(true);
  };

  // Save new or updated customer
  const handleSave = async (values) => {
  try {
    setSaving(true);

    if (editingCustomer) {
      await api.patch(
        `/customers/${editingCustomer.id}/`,
        values
      );

      message.success("Customer updated successfully.");
    } else {
      await api.post("/customers/", values);

      message.success("Customer created successfully.");
    }

    setModalOpen(false);
    form.resetFields();
    setEditingCustomer(null);

    await fetchCustomers();

  } catch (error) {
    console.error(
      "Customer save error:",
      error.response?.data || error
    );

    const errorData = error.response?.data;

    if (errorData && typeof errorData === "object") {
      const errorMessage = Object.entries(errorData)
        .map(([field, errors]) => {
          const detail = Array.isArray(errors)
            ? errors.join(", ")
            : String(errors);

          return `${field}: ${detail}`;
        })
        .join("\n");

      message.error(errorMessage || "Unable to save customer.");
    } else {
      message.error("Unable to save customer.");
    }
  } finally {
    setSaving(false);
  }
};

  // Delete customer
  const handleDelete = async (customerId) => {
    try {
      await api.delete(`/customers/${customerId}/`);

      message.success("Customer deleted successfully.");

      await fetchCustomers();
    } catch (error) {
      console.error("Customer delete error:", error.response?.data || error);

      message.error(
        error.response?.data?.detail ||
        "Unable to delete customer. Check whether this customer has existing sales orders."
      );
    }
  };

  // Search customers
  const filteredCustomers = customers.filter((customer) => {
    const search = searchText.toLowerCase();

    return (
      customer.name?.toLowerCase().includes(search) ||
      customer.email?.toLowerCase().includes(search) ||
      customer.phone?.toLowerCase().includes(search)
    );
  });

  const columns = [
    {
      title: "Customer ID",
      dataIndex: "id",
      key: "id",
      width: 110,
    },
    {
      title: "Customer Name",
      dataIndex: "name",
      key: "name",
      render: (name) => <Text strong>{name}</Text>,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (email) => email || "-",
    },
    {
      title: "Phone",
      dataIndex: "phone",
      key: "phone",
      render: (phone) => phone || "-",
    },
    {
      title: "Created",
      dataIndex: "created_at",
      key: "created_at",
      render: (date) =>
        date ? new Date(date).toLocaleDateString("en-IN") : "-",
    },
    {
      title: "Actions",
      key: "actions",
      width: 190,
      render: (_, customer) => (
        <Space>
          <Button
            type="text"
            icon={<EyeOutlined />}
            title="View"
            onClick={() => setViewingCustomer(customer)}
          />

          <Button
            type="text"
            icon={<EditOutlined />}
            title="Edit"
            onClick={() => handleEdit(customer)}
          />

          <Popconfirm
            title="Delete this customer?"
            description="This action cannot be undone."
            onConfirm={() => handleDelete(customer.id)}
            okText="Delete"
            cancelText="Cancel"
            okButtonProps={{ danger: true }}
          >
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              title="Delete"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      {/* Page heading */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <Title level={3} style={{ marginBottom: 4 }}>
            Customer Management
          </Title>

          <Text type="secondary">
            Manage your company's customer information.
          </Text>
        </div>

        <Space wrap>
          <Button
            icon={<ReloadOutlined />}
            onClick={fetchCustomers}
            loading={loading}
          >
            Refresh
          </Button>

          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleAdd}
          >
            Add Customer
          </Button>
        </Space>
      </div>

      {/* Customer summary */}
      <Card style={{ marginBottom: 20 }}>
        <Title level={2} style={{ marginBottom: 0 }}>
          {customers.length}
        </Title>

        <Text type="secondary">Total Customers</Text>
      </Card>

      {/* Customer table */}
      <Card>
        <div style={{ marginBottom: 20, maxWidth: 400 }}>
          <Input
            placeholder="Search by name, email or phone"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            allowClear
          />
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: 50 }}>
            <Spin size="large" />
          </div>
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={filteredCustomers}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showTotal: (total) => `Total ${total} customers`,
            }}
            scroll={{ x: 800 }}
            locale={{
              emptyText: "No customers found. Add your first customer.",
            }}
          />
        )}
      </Card>

      {/* Add / Edit customer modal */}
      <Modal
        title={
          editingCustomer ? "Edit Customer" : "Add New Customer"
        }
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText={editingCustomer ? "Update" : "Create"}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
        >
          <Form.Item
            label="Customer Name"
            name="name"
            rules={[
              {
                required: true,
                message: "Please enter customer name.",
              },
              {
                max: 200,
                message: "Maximum 200 characters allowed.",
              },
            ]}
          >
            <Input placeholder="Enter customer name" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[
              {
                type: "email",
                message: "Please enter a valid email address.",
              },
            ]}
          >
            <Input placeholder="Enter email address" />
          </Form.Item>

          <Form.Item label="Phone" name="phone">
            <Input
              placeholder="Enter phone number"
              maxLength={20}
            />
          </Form.Item>

          <Form.Item label="Address" name="address">
            <TextArea
              rows={3}
              placeholder="Enter customer address"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* View customer details */}
      <Modal
        title="Customer Details"
        open={!!viewingCustomer}
        footer={[
          <Button
            key="close"
            onClick={() => setViewingCustomer(null)}
          >
            Close
          </Button>,
        ]}
        onCancel={() => setViewingCustomer(null)}
      >
        {viewingCustomer && (
          <Space direction="vertical" size="middle" style={{ width: "100%" }}>
            <div>
              <Text type="secondary">Customer ID</Text>
              <div>{viewingCustomer.id}</div>
            </div>

            <div>
              <Text type="secondary">Customer Name</Text>
              <div>{viewingCustomer.name}</div>
            </div>

            <div>
              <Text type="secondary">Email</Text>
              <div>{viewingCustomer.email || "-"}</div>
            </div>

            <div>
              <Text type="secondary">Phone</Text>
              <div>{viewingCustomer.phone || "-"}</div>
            </div>

            <div>
              <Text type="secondary">Address</Text>
              <div>{viewingCustomer.address || "-"}</div>
            </div>

            <Tag color="blue">
              Company ID: {viewingCustomer.company}
            </Tag>
          </Space>
        )}
      </Modal>
    </div>
  );
}

export default CustomerManagement;
