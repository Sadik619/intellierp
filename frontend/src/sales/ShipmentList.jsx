
import React, { useEffect, useState } from "react";
import {
  Card,
  Table,
  Tag,
  Button,
  Space,
  Typography,
  message,
} from "antd";
import {
  ReloadOutlined,
  EnvironmentOutlined,
} from "@ant-design/icons";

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

const ShipmentList = () => {
  const [shipments, setShipments] = useState([]);
  const [loading, setLoading] = useState(false);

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
        "Shipment list error:",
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

  const columns = [
    {
      title: "Shipment ID",
      dataIndex: "id",
      key: "id",
      render: (value) => `SHP-${String(value).padStart(4, "0")}`,
    },
    {
      title: "Tracking Number",
      dataIndex: "tracking_number",
      key: "tracking_number",
      render: (value) => (
        <Text strong copyable={!!value}>
          {value || "Not generated"}
        </Text>
      ),
    },
    {
      title: "Sales Order",
      dataIndex: "sales_order",
      key: "sales_order",
      render: (value) => `#${value ?? "—"}`,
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
      render: (_, record) => (
        <Button
          type="link"
          icon={<EnvironmentOutlined />}
          disabled={!record.tracking_number}
          onClick={() =>
            message.info(
              `Tracking Number: ${record.tracking_number}`
            )
          }
        >
          View Tracking Number
        </Button>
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
      >
        <div>
          <Title level={2}>Shipment List</Title>
          <Text type="secondary">
            View shipment details and tracking numbers.
          </Text>
        </div>

        <Button
          icon={<ReloadOutlined />}
          onClick={fetchShipments}
          loading={loading}
        >
          Refresh
        </Button>
      </Space>

      <Card>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={shipments}
          loading={loading}
          scroll={{ x: 1100 }}
          pagination={{ pageSize: 8 }}
          locale={{
            emptyText: "No shipments found.",
          }}
        />
      </Card>
    </div>
  );
};

export default ShipmentList;
