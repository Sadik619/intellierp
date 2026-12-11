
import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Row,
  Spin,
  Statistic,
  Tag,
  Typography,
} from "antd";

import {
  ReloadOutlined,
  DollarOutlined,
  RiseOutlined,
  FundOutlined,
  RobotOutlined,
} from "@ant-design/icons";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import api from "../services/api";

const { Title, Text } = Typography;

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const formatMonth = (month) => {
  if (!month) return "";
  const [year, monthNumber] = month.split("-");
  return new Date(
    Number(year),
    Number(monthNumber) - 1
  ).toLocaleString("en-IN", {
    month: "short",
    year: "2-digit",
  });
};

function SalesDashboard({ companyId }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    if (companyId == null) return;

    setLoading(true);
    setError("");

    try {
        const response = await api.get("/sales-dashboard/", {
        params: {
            company_id: companyId,
        },
        });

        console.log("COMPANY ID:", companyId);
        console.log("FULL SALES API RESPONSE:", response.data);
        console.log("DASHBOARD DATA:", response.data.dashboard);

        setDashboard(response.data.dashboard);
    } catch (err) {
      console.error("Sales dashboard error:", err);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        "Unable to load sales dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [companyId]);

  if (loading && !dashboard) {
    return (
      <div style={{ textAlign: "center", padding: 80 }}>
        <Spin size="large" />
        <p>Loading Sales Dashboard...</p>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <Alert
        type="error"
        showIcon
        message="Sales Dashboard Error"
        description={error}
        action={
          <Button onClick={fetchDashboard}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!dashboard) {
    return (
      <Alert
        type="info"
        message="Waiting for company information..."
      />
    );
  }

  const summary = dashboard.summary || {};
  const metrics = dashboard.model_metrics || {};

  const historicalSales = (
    dashboard.historical_sales || []
  ).map((item) => ({
    month: item.month,
    label: formatMonth(item.month),
    actual: Number(item.actual_revenue),
  }));

  const forecastSales = (
    dashboard.forecast || []
  ).map((item) => ({
    month: item.month,
    label: formatMonth(item.month),
    predicted: Number(item.predicted_revenue),
  }));

  const combinedChartData = [
    ...historicalSales.map((item) => ({
      ...item,
      predicted: null,
    })),
    ...forecastSales.map((item) => ({
      ...item,
      actual: null,
    })),
  ];

  const revenueGrowth = Number(
    summary.revenue_growth_percentage || 0
  );

  return (
    <div>
      {/* Dashboard Header */}

      <Row justify="space-between" align="middle">
        <Col>
          <Title level={3}>Sales Dashboard</Title>
          <Text type="secondary">
            Revenue performance and AI-powered sales forecasting.
          </Text>
        </Col>

        <Col>
          <Button
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={fetchDashboard}
          >
            Refresh
          </Button>
        </Col>
      </Row>

      {error && (
        <Alert
          type="warning"
          message={error}
          showIcon
          style={{ marginTop: 16 }}
        />
      )}

      {/* KPI Cards */}

      <Row
        gutter={[16, 16]}
        style={{ marginTop: 24 }}
      >
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Historical Revenue"
              value={summary.total_historical_revenue || 0}
              precision={2}
              prefix="₹"
              valueStyle={{ color: "#1677ff" }}
            />
            <Tag color="blue">Historical Sales</Tag>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Average Monthly Revenue"
              value={summary.average_monthly_revenue || 0}
              precision={2}
              prefix="₹"
            />
            <Tag color="cyan">Monthly Average</Tag>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Latest Month Revenue"
              value={summary.latest_month_revenue || 0}
              precision={2}
              prefix="₹"
            />
            <Text type="secondary">
              {summary.latest_month || "-"}
            </Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Predicted Revenue"
              value={summary.total_predicted_revenue || 0}
              precision={2}
              prefix="₹"
              valueStyle={{ color: "#52c41a" }}
            />
            <Tag color="success">Forecast</Tag>
          </Card>
        </Col>
      </Row>

      {/* Revenue Growth and Model */}

      <Row
        gutter={[16, 16]}
        style={{ marginTop: 20 }}
      >
        <Col xs={24} md={12}>
          <Card>
            <Statistic
              title="Revenue Growth"
              value={revenueGrowth}
              precision={2}
              suffix="%"
              prefix={
                revenueGrowth >= 0 ? (
                  <RiseOutlined />
                ) : null
              }
              valueStyle={{
                color: revenueGrowth >= 0 ? "#52c41a" : "#cf1322",
              }}
            />

            <Text type="secondary">
              Latest month compared with previous month
            </Text>
          </Card>
        </Col>

        <Col xs={24} md={12}>
          <Card title="Selected ML Model">
            <Title level={4}>
              <RobotOutlined /> {dashboard.selected_model || "N/A"}
            </Title>
            <Tag color="processing">Machine Learning</Tag>
          </Card>
        </Col>
      </Row>

      {/* Historical Sales Chart */}

      <Card
        title="Historical Monthly Revenue"
        style={{ marginTop: 24 }}
      >
        <ResponsiveContainer width="100%" height={330}>
          <BarChart data={historicalSales}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis tickFormatter={formatCurrency} />
            <Tooltip
              formatter={(value) => formatCurrency(value)}
            />
            <Legend />
            <Bar
              dataKey="actual"
              name="Actual Revenue"
              fill="#1677ff"
              radius={[5, 5, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Historical vs Forecast */}

      <Card
        title="Sales Revenue Forecast"
        style={{ marginTop: 24 }}
      >
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={combinedChartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis tickFormatter={formatCurrency} />
            <Tooltip
              formatter={(value) => formatCurrency(value)}
            />
            <Legend />

            <Line
              type="monotone"
              dataKey="actual"
              name="Actual Revenue"
              stroke="#1677ff"
              strokeWidth={3}
              connectNulls={false}
              dot={{ r: 4 }}
            />

            <Line
              type="monotone"
              dataKey="predicted"
              name="Predicted Revenue"
              stroke="#52c41a"
              strokeWidth={3}
              strokeDasharray="6 4"
              connectNulls={false}
              dot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Model Evaluation */}

      <Card
        title={
          <>
            <FundOutlined /> Machine Learning Model Evaluation
          </>
        }
        style={{ marginTop: 24 }}
      >
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={8}>
            <Statistic
              title="MAE"
              value={metrics.mae || 0}
              precision={2}
            />
            <Text type="secondary">
              Mean Absolute Error
            </Text>
          </Col>

          <Col xs={24} sm={8}>
            <Statistic
              title="RMSE"
              value={metrics.rmse || 0}
              precision={2}
            />
            <Text type="secondary">
              Root Mean Squared Error
            </Text>
          </Col>

          <Col xs={24} sm={8}>
            <Statistic
              title="MAPE"
              value={metrics.mape_percentage || 0}
              precision={2}
              suffix="%"
            />
            <Text type="secondary">
              Mean Absolute Percentage Error
            </Text>
          </Col>
        </Row>
      </Card>

      {/* Forecast Table */}

      <Card
        title="Upcoming Revenue Predictions"
        style={{ marginTop: 24 }}
      >
        {forecastSales.map((item) => (
          <Row
            key={item.month}
            justify="space-between"
            style={{
              padding: "12px 0",
              borderBottom: "1px solid #f0f0f0",
            }}
          >
            <Text strong>{item.label}</Text>
            <Text type="success">
              {formatCurrency(item.predicted)}
            </Text>
          </Row>
        ))}
      </Card>
    </div>
  );
}

export default SalesDashboard;
