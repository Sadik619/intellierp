
import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
  Spin,
} from "antd";

import {
  PlusOutlined,
  ReloadOutlined,
  SendOutlined,
  RobotOutlined,
} from "@ant-design/icons";

import dayjs from "dayjs";
import api from "../services/api";

const { Title, Text } = Typography;

const statusColors = {
  BOOKED: "blue",
  PICKED_UP: "cyan",
  IN_TRANSIT: "processing",
  OUT_FOR_DELIVERY: "orange",
  DELIVERED: "green",
  CANCELLED: "red",
};

const formatLabel = (key) => {
  return key
    .replace(/_/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
};

const ShipmentManagement = () => {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  // AI prediction states
  const [predictionOpen, setPredictionOpen] = useState(false);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionData, setPredictionData] = useState(null);
  const [selectedShipment, setSelectedShipment] = useState(null);

  const [form] = Form.useForm();

  // =====================================================
  // FETCH SHIPMENTS
  // =====================================================

  const fetchShipments = async () => {
    setLoading(true);

    try {
      const response = await api.get("/shipments/");
      const data = response.data;

      setShipments(
        Array.isArray(data) ? data : data.results || []
      );
    } catch (error) {
      console.error(
        "Shipment API error:",
        error.response?.data || error
      );

      message.error(
        error.response?.data?.detail ||
        "Unable to load shipments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, []);

  // =====================================================
  // CREATE SHIPMENT
  // =====================================================

  const createShipment = async (values) => {
    setSaving(true);

    try {
      const payload = {
        sales_order: values.sales_order,
        warehouse: values.warehouse,
        origin: values.origin,
        destination: values.destination,

        expected_delivery_date:
          values.expected_delivery_date?.format("YYYY-MM-DD") || null,

        distance_km: values.distance_km ?? null,

        tracking_location:
          values.tracking_location || values.origin,

        tracking_remarks:
          values.tracking_remarks ||
          "Shipment booked successfully.",
      };

      await api.post("/shipments/", payload);

      message.success("Shipment created successfully.");

      setOpen(false);
      form.resetFields();

      fetchShipments();
    } catch (error) {
      console.error(
        "Create shipment error:",
        error.response?.data || error
      );

      const data = error.response?.data;

      const errorMessage =
        typeof data === "object" && data !== null
          ? Object.entries(data)
              .map(([key, value]) => {
                const displayValue = Array.isArray(value)
                  ? value.join(", ")
                  : typeof value === "object"
                    ? JSON.stringify(value)
                    : value;

                return `${key}: ${displayValue}`;
              })
              .join(" | ")
          : "Unable to create shipment.";

      message.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DISPATCH SHIPMENT
  // =====================================================

  const dispatchShipment = async (shipmentId) => {
    try {
      await api.post(`/shipments/${shipmentId}/dispatch/`);

      message.success("Shipment dispatched successfully.");

      fetchShipments();
    } catch (error) {
      console.error(
        "Dispatch error:",
        error.response?.data || error
      );

      message.error(
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Unable to dispatch shipment."
      );
    }
  };

  // =====================================================
  // AI SHIPMENT DELAY PREDICTION
  // =====================================================

  const predictShipmentDelay = async (shipment) => {
    setSelectedShipment(shipment);
    setPredictionData(null);
    setPredictionOpen(true);
    setPredictionLoading(true);

    try {
      // IMPORTANT:
      // shipment.id is the Shipment ID.
      // shipment.sales_order is the Sales Order ID.

      const response = await api.get(
        `/shipments/${shipment.id}/delay-prediction/`
      );

      setPredictionData(
        response.data.ai_prediction ?? response.data
      );

    } catch (error) {
      console.error(
        "AI delay prediction error:",
        error.response?.data || error
      );

      const errorMessage =
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Unable to generate shipment delay prediction.";

      message.error(errorMessage);
      setPredictionOpen(false);

    } finally {
      setPredictionLoading(false);
    }
  };

  // =====================================================
  // TABLE COLUMNS
  // =====================================================

  const columns = [
    {
      title: "Tracking Number",
      dataIndex: "tracking_number",
      key: "tracking_number",
      render: (value) => (
        <Text strong>{value || "—"}</Text>
      ),
    },
    {
      title: "Sales Order",
      dataIndex: "sales_order",
      key: "sales_order",
      render: (value) => `#${value}`,
    },
    {
      title: "Warehouse",
      dataIndex: "warehouse",
      key: "warehouse",
      render: (value) => `#${value}`,
    },
    {
      title: "Origin",
      dataIndex: "origin",
      key: "origin",
    },
    {
      title: "Destination",
      dataIndex: "destination",
      key: "destination",
    },
    {
      title: "Expected Delivery",
      dataIndex: "expected_delivery_date",
      key: "expected_delivery_date",
      render: (value) => value || "—",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (value) => (
        <Tag color={statusColors[value] || "default"}>
          {value?.replaceAll("_", " ") || "UNKNOWN"}
        </Tag>
      ),
    },
    {
      title: "Action",
      key: "action",
      fixed: "right",
      render: (_, record) => (
        <Space wrap>
          {record.status === "BOOKED" && (
            <Button
              type="primary"
              size="small"
              icon={<SendOutlined />}
              onClick={() => dispatchShipment(record.id)}
            >
              Dispatch
            </Button>
          )}

          
        {!["DELIVERED", "CANCELLED"].includes(record.status) && (
        <Button
            size="small"
            icon={<RobotOutlined />}
            disabled={!record.expected_delivery_date}
            title={
            !record.expected_delivery_date
                ? "Add an expected delivery date before predicting."
                : "Predict shipment delay using AI"
            }
            onClick={() => predictShipmentDelay(record)}
        >
            AI Prediction
        </Button>
        )}

        </Space>
      ),
    },
  ];

  // =====================================================
  // UI
  // =====================================================

  return (
    <div style={{ padding: 24 }}>

      <Row
        justify="space-between"
        align="middle"
        style={{ marginBottom: 24 }}
      >
        <Col>
          <Title level={2}>Shipment Management</Title>

          <Text type="secondary">
            Create shipments, manage dispatch operations
            and predict delivery delays using AI.
          </Text>
        </Col>

        <Col>
          <Space>
            <Button
              icon={<ReloadOutlined />}
              onClick={fetchShipments}
              loading={loading}
            >
              Refresh
            </Button>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setOpen(true)}
            >
              Create Shipment
            </Button>
          </Space>
        </Col>
      </Row>

      {/* SHIPMENT TABLE */}

      <Card>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={shipments}
          loading={loading}
          scroll={{ x: 1200 }}
          pagination={{ pageSize: 8 }}
          locale={{
            emptyText: "No shipments found.",
          }}
        />
      </Card>

      {/* CREATE SHIPMENT MODAL */}

      <Modal
        title="Create Shipment"
        open={open}
        onCancel={() => {
          setOpen(false);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        confirmLoading={saving}
        okText="Create Shipment"
        destroyOnClose
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="Tracking number will be generated automatically."
        />

        <Form
          form={form}
          layout="vertical"
          onFinish={createShipment}
        >
          <Form.Item
            name="sales_order"
            label="Sales Order ID"
            rules={[
              {
                required: true,
                message: "Enter sales order ID.",
              },
            ]}
          >
            <InputNumber min={1} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item
            name="warehouse"
            label="Warehouse ID"
            rules={[
              {
                required: true,
                message: "Enter warehouse ID.",
              },
            ]}
          >
            <InputNumber min={1} style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item
            name="origin"
            label="Origin"
            rules={[
              {
                required: true,
                message: "Enter origin.",
              },
            ]}
          >
            <Input placeholder="Enter shipment origin" />
          </Form.Item>

          <Form.Item
            name="destination"
            label="Destination"
            rules={[
              {
                required: true,
                message: "Enter delivery destination.",
              },
            ]}
          >
            <Input placeholder="Enter delivery destination" />
          </Form.Item>

          <Form.Item
            name="expected_delivery_date"
            label="Expected Delivery Date"
            rules={[
                {
                required: true,
                message: "Please select an expected delivery date.",
                },
            ]}
            >
            <DatePicker
                style={{ width: "100%" }}
                format="YYYY-MM-DD"
                disabledDate={(date) =>
                date && date < dayjs().startOf("day")
                }
            />
            </Form.Item>

          <Form.Item
            name="distance_km"
            label="Distance (KM)"
          >
            <InputNumber
              min={0}
              style={{ width: "100%" }}
            />
          </Form.Item>

          <Form.Item
            name="tracking_location"
            label="Initial Tracking Location"
          >
            <Input placeholder="Optional" />
          </Form.Item>

          <Form.Item
            name="tracking_remarks"
            label="Remarks"
          >
            <Input.TextArea
              rows={2}
              placeholder="Optional"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* AI DELAY PREDICTION MODAL */}

      <Modal
        title={
          <Space>
            <RobotOutlined />
            AI Shipment Delay Prediction
          </Space>
        }
        open={predictionOpen}
        onCancel={() => {
          setPredictionOpen(false);
          setPredictionData(null);
          setSelectedShipment(null);
        }}
        footer={[
          <Button
            key="close"
            onClick={() => {
              setPredictionOpen(false);
              setPredictionData(null);
              setSelectedShipment(null);
            }}
          >
            Close
          </Button>,
        ]}
        width={650}
        destroyOnClose
      >
        {selectedShipment && (
          <Card
            size="small"
            style={{ marginBottom: 16 }}
          >
            <Row gutter={[16, 8]}>
              <Col span={12}>
                <Text type="secondary">Tracking Number</Text>
                <div>
                  <Text strong>
                    {selectedShipment.tracking_number}
                  </Text>
                </div>
              </Col>

              <Col span={12}>
                <Text type="secondary">Shipment ID</Text>
                <div>
                  <Text strong>
                    #{selectedShipment.id}
                  </Text>
                </div>
              </Col>

              <Col span={12}>
                <Text type="secondary">Sales Order</Text>
                <div>
                  <Text strong>
                    #{selectedShipment.sales_order}
                  </Text>
                </div>
              </Col>

              <Col span={12}>
                <Text type="secondary">Current Status</Text>
                <div>
                  <Tag
                    color={
                      statusColors[selectedShipment.status] ||
                      "default"
                    }
                  >
                    {selectedShipment.status}
                  </Tag>
                </div>
              </Col>
            </Row>
          </Card>
        )}

        {predictionLoading ? (
          <div style={{ textAlign: "center", padding: 40 }}>
            <Spin size="large" />

            <div style={{ marginTop: 16 }}>
              <Text type="secondary">
                AI is analyzing shipment information...
              </Text>
            </div>
          </div>
        ) : predictionData ? (
          <div>
            <Alert
              type="success"
              showIcon
              message="AI prediction generated successfully."
              style={{ marginBottom: 16 }}
            />

            {typeof predictionData === "object" &&
            !Array.isArray(predictionData) ? (
              <Descriptions
                bordered
                column={1}
                size="small"
              >
                {Object.entries(predictionData).map(
                  ([key, value]) => (
                    <Descriptions.Item
                      key={key}
                      label={formatLabel(key)}
                    >
                      {typeof value === "object" &&
                      value !== null ? (
                        <pre
                          style={{
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                            margin: 0,
                          }}
                        >
                          {formatValue(value)}
                        </pre>
                      ) : (
                        <Text strong>
                          {formatValue(value)}
                        </Text>
                      )}
                    </Descriptions.Item>
                  )
                )}
              </Descriptions>
            ) : (
              <Card>
                <Text>{formatValue(predictionData)}</Text>
              </Card>
            )}
          </div>
        ) : (
          <Alert
            type="warning"
            showIcon
            message="No prediction data available."
          />
        )}
      </Modal>
    </div>
  );
};

export default ShipmentManagement;
