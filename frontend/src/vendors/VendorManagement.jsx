
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";

import {
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  MailOutlined,
  PhoneOutlined,
} from "@ant-design/icons";

import api from "../services/api";

const { Title, Text } = Typography;
const { TextArea } = Input;

function VendorManagement({ companyId }) {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [error, setError] = useState(null);
  const [form] = Form.useForm();

  // Fetch vendors
  const fetchVendors = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get("/vendors/");

      const data = response.data;

      const vendorList = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.data)
        ? data.data
        : [];

      setVendors(vendorList);
    } catch (err) {
      console.error("Vendor API Error:", err);

      const errorMessage =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        "Unable to load vendors.";

      setError(errorMessage);
      message.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, []);

  // Search and filter
  const filteredVendors = useMemo(() => {
    const search = searchText.toLowerCase().trim();

    if (!search) return vendors;

    return vendors.filter((vendor) =>
      [
        vendor.name,
        vendor.email,
        vendor.phone,
        vendor.address,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(search)
        )
    );
  }, [vendors, searchText]);

  // Open Add Vendor modal
  const handleAdd = () => {
    setEditingVendor(null);
    form.resetFields();
    setModalOpen(true);
  };

  // Open Edit Vendor modal
  const handleEdit = (vendor) => {
    setEditingVendor(vendor);

    form.setFieldsValue({
      name: vendor.name,
      email: vendor.email,
      phone: vendor.phone,
      address: vendor.address,
    });

    setModalOpen(true);
  };

  // Create or update vendor
  const handleSave = async (values) => {
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email?.trim() || "",
        phone: values.phone?.trim() || "",
        address: values.address?.trim() || "",
      };

      if (editingVendor) {
        await api.put(
          `/vendors/${editingVendor.id}/`,
          payload
        );

        message.success("Vendor updated successfully.");
      } else {
        await api.post("/vendors/", payload);

        message.success("Vendor added successfully.");
      }

      setModalOpen(false);
      form.resetFields();
      setEditingVendor(null);

      fetchVendors();
    } catch (err) {
      console.error("Save Vendor Error:", err);

      const errorData = err.response?.data;

      if (errorData && typeof errorData === "object") {
        const firstError = Object.values(errorData).flat()[0];
        message.error(
          typeof firstError === "string"
            ? firstError
            : "Unable to save vendor."
        );
      } else {
        message.error("Unable to save vendor.");
      }
    }
  };

  // Delete vendor
  const handleDelete = async (vendorId) => {
    try {
      await api.delete(`/vendors/${vendorId}/`);

      message.success("Vendor deleted successfully.");

      fetchVendors();
    } catch (err) {
      console.error("Delete Vendor Error:", err);

      message.error(
        err.response?.data?.detail ||
        "Unable to delete vendor."
      );
    }
  };

  // View vendor details
  const handleView = (vendor) => {
    setSelectedVendor(vendor);
    setViewModalOpen(true);
  };

  // Table columns
  const columns = [
    {
      title: "Vendor ID",
      dataIndex: "id",
      key: "id",
      width: 100,
    },
    {
      title: "Vendor Name",
      dataIndex: "name",
      key: "name",
      render: (name) => (
        <Space>
          <TeamOutlined />
          <Text strong>{name}</Text>
        </Space>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (email) =>
        email ? (
          <Space>
            <MailOutlined />
            {email}
          </Space>
        ) : (
          "-"
        ),
    },
    {
      title: "Phone",
      dataIndex: "phone",
      key: "phone",
      render: (phone) =>
        phone ? (
          <Space>
            <PhoneOutlined />
            {phone}
          </Space>
        ) : (
          "-"
        ),
    },
    {
      title: "Address",
      dataIndex: "address",
      key: "address",
      ellipsis: true,
      render: (address) => address || "-",
    },
    {
      title: "Status",
      key: "status",
      render: () => (
        <Tag color="green">Registered</Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      fixed: "right",
      width: 170,
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EyeOutlined />}
            title="View"
            onClick={() => handleView(record)}
          />

          <Button
            type="text"
            icon={<EditOutlined />}
            title="Edit"
            onClick={() => handleEdit(record)}
          />

          <Popconfirm
            title="Delete Vendor"
            description="Are you sure you want to delete this vendor?"
            onConfirm={() => handleDelete(record.id)}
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
      {/* Page Header */}
      <Row
        justify="space-between"
        align="middle"
        gutter={[16, 16]}
        style={{ marginBottom: 24 }}
      >
        <Col>
          <Title level={2} style={{ marginBottom: 4 }}>
            Vendor Management
          </Title>

          <Text type="secondary">
            Manage your company's vendors and supplier information.
          </Text>
        </Col>

        <Col>
          <Space wrap>
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchVendors}
              loading={loading}
            >
              Refresh
            </Button>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAdd}
            >
              Add Vendor
            </Button>
          </Space>
        </Col>
      </Row>

      {/* Error */}
      {error && (
        <Alert
          message="Vendor Loading Error"
          description={error}
          type="error"
          showIcon
          closable
          style={{ marginBottom: 20 }}
          onClose={() => setError(null)}
        />
      )}

      {/* Summary Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="Total Vendors"
              value={vendors.length}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="Vendors With Email"
              value={
                vendors.filter((vendor) => vendor.email).length
              }
              prefix={<MailOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={8}>
          <Card>
            <Statistic
              title="Vendors With Phone"
              value={
                vendors.filter((vendor) => vendor.phone).length
              }
              prefix={<PhoneOutlined />}
            />
          </Card>
        </Col>
      </Row>

      {/* Vendor Table */}
      <Card
        title="Vendor List"
        style={{ marginTop: 20 }}
        extra={
          <Text type="secondary">
            {filteredVendors.length} vendors
          </Text>
        }
      >
        <Row
          justify="space-between"
          gutter={[16, 16]}
          style={{ marginBottom: 20 }}
        >
          <Col xs={24} md={12} lg={8}>
            <Input
              placeholder="Search vendor name, email, phone..."
              prefix={<SearchOutlined />}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
            />
          </Col>
        </Row>

        <Table
          columns={columns}
          dataSource={filteredVendors}
          rowKey="id"
          loading={loading}
          pagination={{
            pageSize: 8,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} vendors`,
          }}
          scroll={{ x: 900 }}
          locale={{
            emptyText: (
              <Empty description="No vendors found" />
            ),
          }}
        />
      </Card>

      {/* Add / Edit Vendor Modal */}
      <Modal
        title={editingVendor ? "Edit Vendor" : "Add New Vendor"}
        open={modalOpen}
        onCancel={() => {
          setModalOpen(false);
          form.resetFields();
          setEditingVendor(null);
        }}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
        >
          <Form.Item
            label="Vendor Name"
            name="name"
            rules={[
              {
                required: true,
                message: "Please enter vendor name.",
              },
            ]}
          >
            <Input placeholder="Enter vendor name" />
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
            <Input
              prefix={<MailOutlined />}
              placeholder="vendor@example.com"
            />
          </Form.Item>

          <Form.Item
            label="Phone"
            name="phone"
          >
            <Input
              prefix={<PhoneOutlined />}
              placeholder="Enter phone number"
            />
          </Form.Item>

          <Form.Item
            label="Address"
            name="address"
          >
            <TextArea
              rows={3}
              placeholder="Enter vendor address"
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Space style={{ display: "flex", justifyContent: "end" }}>
              <Button
                onClick={() => {
                  setModalOpen(false);
                  form.resetFields();
                  setEditingVendor(null);
                }}
              >
                Cancel
              </Button>

              <Button type="primary" htmlType="submit">
                {editingVendor ? "Update Vendor" : "Save Vendor"}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Vendor Details Modal */}
      <Modal
        title="Vendor Details"
        open={viewModalOpen}
        onCancel={() => setViewModalOpen(false)}
        footer={[
          <Button
            key="close"
            onClick={() => setViewModalOpen(false)}
          >
            Close
          </Button>,
        ]}
      >
        {selectedVendor && (
          <Descriptions bordered column={1}>
            <Descriptions.Item label="Vendor ID">
              {selectedVendor.id}
            </Descriptions.Item>

            <Descriptions.Item label="Vendor Name">
              {selectedVendor.name}
            </Descriptions.Item>

            <Descriptions.Item label="Email">
              {selectedVendor.email || "-"}
            </Descriptions.Item>

            <Descriptions.Item label="Phone">
              {selectedVendor.phone || "-"}
            </Descriptions.Item>

            <Descriptions.Item label="Address">
              {selectedVendor.address || "-"}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
}

export default VendorManagement;
