
import React, { useEffect, useState } from "react";

import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  InputNumber,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";

import {
  ReloadOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CarOutlined,
  WarningOutlined,
} from "@ant-design/icons";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";

import api from "../services/api";

const { Title, Text } = Typography;

const COLORS = ["#1677ff", "#52c41a", "#faad14", "#ff4d4f", "#722ed1"];

const ShipmentAnalytics = ({ companyId }) => {
  const [year, setYear] = useState(new Date().getFullYear());
  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    if (!companyId) return;

    setLoading(true);
    setError("");

    try {
      const [dashboardResponse, analyticsResponse] =
        await Promise.all([
          api.get("/shipment-dashboard/", {
            params: { company_id: companyId },
          }),
          api.get("/shipment-analytics/", {
            params: {
              company_id: companyId,
              year,
            },
          }),
        ]);

      setDashboard(dashboardResponse.data);
      setAnalytics(analyticsResponse.data);

    } catch (err) {
      console.error("Shipment analytics error:", err);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        "Unable to load shipment analytics."
      );

      message.error("Failed to load shipment analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [companyId, year]);

  // Convert possible API response structures into arrays.
  const findArray = (source, possibleKeys) => {
    if (Array.isArray(source)) return source;

    if (!source || typeof source !== "object") return [];

    for (const key of possibleKeys) {
      if (Array.isArray(source[key])) return source[key];
    }

    return [];
  };

  // Find a metric without assuming one exact API field name.
  const findMetric = (sources, keys) => {
    for (const source of sources) {
      if (!source || typeof source !== "object") continue;

      for (const key of keys) {
        if (source[key] !== undefined && source[key] !== null) {
          const value = Number(source[key]);

          if (Number.isFinite(value)) return value;
        }
      }
    }

    return null;
  };

  const dashboardSources = [
    dashboard,
    dashboard?.summary,
    dashboard?.statistics,
    dashboard?.shipment_summary,
  ];

  const analyticsSources = [
    analytics,
    analytics?.summary,
    analytics?.statistics,
  ];

  const totalShipments = findMetric(
    dashboardSources,
    ["total_shipments", "total", "shipment_count", "total_count"]
  );

  const delivered = findMetric(
    dashboardSources,
    ["delivered", "delivered_shipments", "delivered_count"]
  );

  const inTransit = findMetric(
    dashboardSources,
    ["in_transit", "in_transit_shipments", "in_transit_count"]
  );

  const delayed = findMetric(
    dashboardSources,
    ["delayed", "delayed_shipments", "delayed_count"]
  );

  const monthlyData = findArray(analytics, [
    "monthly_report",
    "monthly_data",
    "monthly_shipments",
    "shipment_trends",
    "monthly_trends",
    "results",
  ]).map((item) => ({
    month:
      item.month ||
      item.month_name ||
      item.period ||
      item.label ||
      "Unknown",

    shipments: Number(
      item.total_shipments ??
      item.shipment_count ??
      item.total ??
      item.count ??
      0
    ),

    delivered: Number(
      item.delivered ??
      item.delivered_shipments ??
      0
    ),

    delayed: Number(
      item.delayed ??
      item.delayed_shipments ??
      0
    ),
  }));

  const statusData = findArray(dashboard, [
    "status_distribution",
    "shipment_status",
    "status_breakdown",
    "shipment_statuses",
  ]).map((item) => ({
    name: item.status || item.name || "Unknown",
    value: Number(item.count ?? item.total ?? item.value ?? 0),
  }));

  const shipmentRows = findArray(analytics, [
    "shipments",
    "shipment_list",
    "records",
    "details",
  ]);

  const tableColumns = [
    {
      title: "Shipment ID",
      dataIndex: "id",
      key: "id",
      render: (value, record) =>
        value || record.shipment_id || record.reference || "-",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (value) => {
        const colors = {
          DELIVERED: "green",
          IN_TRANSIT: "blue",
          PENDING: "orange",
          DELAYED: "red",
          CANCELLED: "default",
        };

        return (
          <Tag color={colors[value] || "default"}>
            {value || "Unknown"}
          </Tag>
        );
      },
    },
    {
      title: "Shipment Date",
      dataIndex: "shipment_date",
      key: "shipment_date",
      render: (value, record) =>
        value || record.created_at || "-",
    },
    {
      title: "Delivery Date",
      dataIndex: "delivery_date",
      key: "delivery_date",
      render: (value) => value || "-",
    },
  ];

  const formatNumber = (value) =>
    value === null ? "N/A" : value.toLocaleString("en-IN");

  return (
    <div style={{ padding: 24 }}>

      {/* Header */}
      <Row
        justify="space-between"
        align="middle"
        gutter={[16, 16]}
      >
        <Col>
          <Title level={3}>
            <BarChartOutlined /> Shipment Analytics
          </Title>

          <Text type="secondary">
            Monitor shipment performance and delivery trends.
          </Text>
        </Col>

        <Col>
          <Space wrap>
            <Text strong>Year:</Text>

            <InputNumber
              min={2000}
              max={2100}
              value={year}
              onChange={(value) => {
                if (value) setYear(value);
              }}
            />

            <Button
              icon={<ReloadOutlined />}
              onClick={fetchAnalytics}
              loading={loading}
            >
              Refresh
            </Button>
          </Space>
        </Col>
      </Row>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Shipment Analytics Error"
          description={error}
          style={{ marginTop: 20 }}
        />
      )}

      {!companyId && (
        <Alert
          type="warning"
          showIcon
          message="Company profile is still loading."
          style={{ marginTop: 20 }}
        />
      )}

      {loading ? (
        <Card style={{ marginTop: 20, textAlign: "center" }}>
          <Spin size="large" />
          <div style={{ marginTop: 12 }}>
            Loading shipment analytics...
          </div>
        </Card>
      ) : (
        <>
          {/* KPI Cards */}
          <Row gutter={[16, 16]} style={{ marginTop: 24 }}>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Total Shipments"
                  value={formatNumber(totalShipments)}
                  prefix={<CarOutlined />}
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Delivered"
                  value={formatNumber(delivered)}
                  valueStyle={{ color: "#52c41a" }}
                  prefix={<CheckCircleOutlined />}
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="In Transit"
                  value={formatNumber(inTransit)}
                  valueStyle={{ color: "#1677ff" }}
                  prefix={<ClockCircleOutlined />}
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Delayed"
                  value={formatNumber(delayed)}
                  valueStyle={{ color: "#ff4d4f" }}
                  prefix={<WarningOutlined />}
                />
              </Card>
            </Col>

          </Row>

          {/* Charts */}
          <Row gutter={[16, 16]} style={{ marginTop: 24 }}>

            <Col xs={24} lg={16}>
              <Card title="Monthly Shipment Trends">
                {monthlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />

                      <Bar
                        dataKey="shipments"
                        name="Total Shipments"
                        fill="#1677ff"
                      />

                      <Bar
                        dataKey="delivered"
                        name="Delivered"
                        fill="#52c41a"
                      />

                      <Bar
                        dataKey="delayed"
                        name="Delayed"
                        fill="#ff4d4f"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty description="Monthly shipment data is not available in the API response." />
                )}
              </Card>
            </Col>

            <Col xs={24} lg={8}>
              <Card title="Shipment Status Distribution">
                {statusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label
                      >
                        {statusData.map((entry, index) => (
                          <Cell
                            key={index}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>

                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Empty description="Status distribution is not available in the API response." />
                )}
              </Card>
            </Col>

          </Row>

          {/* Shipment Performance */}
          <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
            <Col xs={24}>
              <Card title="Shipment Performance">
                {shipmentRows.length > 0 ? (
                  <Table
                    rowKey={(record) =>
                      record.id || record.shipment_id
                    }
                    columns={tableColumns}
                    dataSource={shipmentRows}
                    pagination={{ pageSize: 10 }}
                    scroll={{ x: true }}
                  />
                ) : (
                  <Empty description="Shipment detail records are not available in the API response." />
                )}
              </Card>
            </Col>
          </Row>

        </>
      )}
    </div>
  );
};

export default ShipmentAnalytics;
