
import React, { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Form,
  Input,
  Row,
  Select,
  Space,
  Steps,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  SearchOutlined,
  EnvironmentOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import api from "../services/api";

const { Title, Text } = Typography;

const statusColors = {
  BOOKED: "blue",
  PICKED_UP: "cyan",
  IN_TRANSIT: "processing",
  OUT_FOR_DELIVERY: "orange",
  DELIVERED: "success",
  CANCELLED: "error",
};

// Only allow transitions supported by the backend serializer.
const allowedTransitions = {
  BOOKED: [],
  PICKED_UP: ["IN_TRANSIT", "CANCELLED"],
  IN_TRANSIT: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

const statusLabels = {
  BOOKED: "Booked",
  PICKED_UP: "Picked Up",
  IN_TRANSIT: "In Transit",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

function ShipmentTracking() {
  const [trackingNumber, setTrackingNumber] = useState("");
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [form] = Form.useForm();

  const searchShipment = async () => {
    if (!trackingNumber.trim()) {
      message.warning("Please enter a tracking number.");
      return;
    }

    setLoading(true);
    setShipment(null);

    try {
      const response = await api.get(
        `/shipments/track/${encodeURIComponent(
          trackingNumber.trim()
        )}/`
      );

      setShipment(response.data);
    } catch (error) {
      console.error("Shipment tracking error:", error);

      message.error(
        error.response?.data?.detail ||
          "Shipment not found. Please check the tracking number."
      );
    } finally {
      setLoading(false);
    }
  };

  const updateTracking = async (values) => {
    if (!shipment) return;

    setUpdating(true);

    try {
      await api.patch(`/shipments/${shipment.id}/`, {
        status: values.status,
        tracking_location: values.location,
        tracking_remarks: values.remarks,
      });

      message.success("Shipment tracking updated successfully.");

      form.resetFields();

      // Refresh tracking history after updating.
      await searchShipment();
    } catch (error) {
      console.error("Tracking update error:", error);

      const errorData = error.response?.data;

      message.error(
        errorData?.detail ||
          errorData?.status?.[0] ||
          "Unable to update shipment tracking."
      );
    } finally {
      setUpdating(false);
    }
  };

  const historyColumns = [
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={statusColors[status] || "default"}>
          {statusLabels[status] || status}
        </Tag>
      ),
    },
    {
      title: "Location",
      dataIndex: "location",
      key: "location",
      render: (location) => (
        <Space>
          <EnvironmentOutlined />
          {location || "-"}
        </Space>
      ),
    },
    {
      title: "Remarks",
      dataIndex: "remarks",
      key: "remarks",
      render: (remarks) => remarks || "-",
    },
    {
      title: "Updated At",
      dataIndex: "updated_at",
      key: "updated_at",
      render: (date) =>
        date ? new Date(date).toLocaleString() : "-",
    },
  ];

  const history = shipment?.tracking_history || [];
  const currentStatus = shipment?.status;
  const nextStatuses = allowedTransitions[currentStatus] || [];

  const workflowStatuses = [
    "BOOKED",
    "PICKED_UP",
    "IN_TRANSIT",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
  ];

  const currentStep = workflowStatuses.indexOf(currentStatus);

  return (
    <div>
      <Title level={3}>Shipment Tracking</Title>
      <Text type="secondary">
        Search shipments and monitor their delivery progress.
      </Text>

      <Card style={{ marginTop: 20 }}>
        <Form
          layout="vertical"
          onFinish={searchShipment}
        >
          <Row gutter={16} align="bottom">
            <Col xs={24} md={16}>
              <Form.Item label="Tracking Number">
                <Input
                  size="large"
                  prefix={<SearchOutlined />}
                  placeholder="Enter tracking number (e.g. INT123456789ABC)"
                  value={trackingNumber}
                  onChange={(e) =>
                    setTrackingNumber(e.target.value)
                  }
                  onPressEnter={searchShipment}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={8}>
              <Form.Item>
                <Space>
                  <Button
                    type="primary"
                    size="large"
                    icon={<SearchOutlined />}
                    loading={loading}
                    onClick={searchShipment}
                  >
                    Track Shipment
                  </Button>

                  <Button
                    size="large"
                    icon={<ReloadOutlined />}
                    onClick={() => {
                      setShipment(null);
                      setTrackingNumber("");
                      form.resetFields();
                    }}
                  >
                    Clear
                  </Button>
                </Space>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      {shipment && (
        <>
          <Card
            title="Shipment Details"
            style={{ marginTop: 20 }}
          >
            <Descriptions bordered column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Tracking Number">
                <Text strong>{shipment.tracking_number}</Text>
              </Descriptions.Item>

              <Descriptions.Item label="Current Status">
                <Tag color={statusColors[shipment.status]}>
                  {statusLabels[shipment.status] || shipment.status}
                </Tag>
              </Descriptions.Item>

              <Descriptions.Item label="Origin">
                {shipment.origin}
              </Descriptions.Item>

              <Descriptions.Item label="Destination">
                {shipment.destination}
              </Descriptions.Item>

              <Descriptions.Item label="Expected Delivery">
                {shipment.expected_delivery_date || "-"}
              </Descriptions.Item>

              <Descriptions.Item label="Shipment Date">
                {shipment.shipment_date
                  ? new Date(shipment.shipment_date).toLocaleString()
                  : "-"}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card
            title="Delivery Progress"
            style={{ marginTop: 20 }}
          >
            {currentStatus === "CANCELLED" ? (
              <Alert
                type="error"
                showIcon
                message="This shipment has been cancelled."
              />
            ) : (
              <Steps
                current={currentStep < 0 ? 0 : currentStep}
                status={
                  currentStatus === "DELIVERED"
                    ? "finish"
                    : "process"
                }
                items={workflowStatuses.map((status) => ({
                  title: statusLabels[status],
                }))}
              />
            )}
          </Card>

          <Card
            title="Tracking History"
            style={{ marginTop: 20 }}
          >
            <Table
              rowKey="id"
              columns={historyColumns}
              dataSource={history}
              pagination={{ pageSize: 5 }}
              locale={{
                emptyText: "No tracking history available.",
              }}
              scroll={{ x: 700 }}
            />
          </Card>

          <Card
            title="Update Shipment Tracking"
            style={{ marginTop: 20 }}
          >
            {currentStatus === "BOOKED" && (
              <Alert
                type="info"
                showIcon
                message="This shipment is booked."
                description="Use Shipment Management → Dispatch to move a booked shipment into the dispatch workflow."
                style={{ marginBottom: 16 }}
              />
            )}

            {nextStatuses.length > 0 ? (
              <Form
                form={form}
                layout="vertical"
                onFinish={updateTracking}
              >
                <Row gutter={16}>
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="status"
                      label="New Status"
                      rules={[
                        {
                          required: true,
                          message: "Please select a status.",
                        },
                      ]}
                    >
                      <Select
                        placeholder="Select status"
                        options={nextStatuses.map((status) => ({
                          value: status,
                          label: statusLabels[status],
                        }))}
                      />
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={8}>
                    <Form.Item
                      name="location"
                      label="Current Location"
                      rules={[
                        {
                          required: true,
                          message: "Please enter the location.",
                        },
                      ]}
                    >
                      <Input placeholder="Enter current location" />
                    </Form.Item>
                  </Col>

                  <Col xs={24} md={8}>
                    <Form.Item
                      name="remarks"
                      label="Remarks"
                      rules={[
                        {
                          required: true,
                          message: "Please enter remarks.",
                        },
                      ]}
                    >
                      <Input placeholder="Enter tracking remarks" />
                    </Form.Item>
                  </Col>
                </Row>

                <Button
                  type="primary"
                  htmlType="submit"
                  loading={updating}
                >
                  Update Tracking
                </Button>
              </Form>
            ) : (
              currentStatus !== "BOOKED" && (
                <Alert
                  type="info"
                  showIcon
                  message="No further status updates are available."
                />
              )
            )}
          </Card>
        </>
      )}
    </div>
  );
}

export default ShipmentTracking;
