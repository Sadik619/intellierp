
import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
  Divider,
} from "antd";

import {
  LineChartOutlined,
  ReloadOutlined,
  ThunderboltOutlined,
  RiseOutlined,
  ExperimentOutlined,
} from "@ant-design/icons";

import {
  ResponsiveContainer,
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

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const formatCurrency = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return "-";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(number);
};

const formatMetricName = (name) => {
  return String(name)
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const findForecastRows = (data, depth = 0) => {
  if (!data || depth > 5) return [];

  if (Array.isArray(data)) {
    const rows = data.filter(
      (item) =>
        item &&
        typeof item === "object" &&
        !Array.isArray(item)
    );

    if (
      rows.length &&
      rows.some((item) =>
        item.month || item.date || item.period
      )
    ) {
      return rows;
    }

    return [];
  }

  if (typeof data !== "object") return [];

  const preferredKeys = [
    "forecast",
    "forecasts",
    "predictions",
    "forecast_data",
    "monthly_forecast",
    "results",
  ];

  for (const key of preferredKeys) {
    if (data[key]) {
      const result = findForecastRows(data[key], depth + 1);
      if (result.length) return result;
    }
  }

  for (const value of Object.values(data)) {
    const result = findForecastRows(value, depth + 1);
    if (result.length) return result;
  }

  return [];
};

const findMetricObjects = (data, depth = 0) => {
  if (!data || typeof data !== "object" || depth > 5) {
    return [];
  }

  if (Array.isArray(data)) return [];

  const results = [];

  for (const [key, value] of Object.entries(data)) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      const numericEntries = Object.entries(value).filter(
        ([, item]) =>
          typeof item === "number" && Number.isFinite(item)
      );

      if (numericEntries.length) {
        results.push({
          title: formatMetricName(key),
          metrics: numericEntries,
        });
      }

      results.push(...findMetricObjects(value, depth + 1));
    }
  }

  return results;
};

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

const SalesForecasting = ({ companyId }) => {
  const [forecastMonths, setForecastMonths] = useState(3);

  const [forecast, setForecast] = useState(null);
  const [evaluation, setEvaluation] = useState(null);

  const [loadingForecast, setLoadingForecast] = useState(false);
  const [loadingEvaluation, setLoadingEvaluation] = useState(false);

  const [forecastError, setForecastError] = useState(null);
  const [evaluationError, setEvaluationError] = useState(null);

  // ------------------------------------------------
  // LOAD FORECAST
  // ------------------------------------------------

  const loadForecast = async () => {
    if (!companyId) {
      setForecastError("Company information is not available.");
      return;
    }

    setLoadingForecast(true);
    setForecastError(null);

    try {
      const response = await api.get("/sales-forecast/", {
        params: {
          company_id: companyId,
          forecast_months: forecastMonths,
        },
      });

      setForecast(response.data);
    } catch (error) {
      console.error(
        "Sales forecast error:",
        error.response?.data || error
      );

      setForecastError(
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Unable to generate sales forecast."
      );
    } finally {
      setLoadingForecast(false);
    }
  };

  // ------------------------------------------------
  // LOAD MODEL EVALUATION
  // ------------------------------------------------

  const loadEvaluation = async () => {
    if (!companyId) {
      setEvaluationError("Company information is not available.");
      return;
    }

    setLoadingEvaluation(true);
    setEvaluationError(null);

    try {
      const response = await api.get(
        "/sales-forecast-evaluation/",
        {
          params: {
            company_id: companyId,
          },
        }
      );

      setEvaluation(response.data);
    } catch (error) {
      console.error(
        "Forecast evaluation error:",
        error.response?.data || error
      );

      setEvaluationError(
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Unable to evaluate forecasting model."
      );
    } finally {
      setLoadingEvaluation(false);
    }
  };

  // ------------------------------------------------
  // LOAD ALL DATA
  // ------------------------------------------------

  const loadAll = async () => {
    await Promise.all([
      loadForecast(),
      loadEvaluation(),
    ]);
  };

  useEffect(() => {
    if (companyId) {
      loadAll();
    } else {
      setForecast(null);
      setEvaluation(null);
    }
  }, [companyId]);

  // ------------------------------------------------
  // PREPARE FORECAST DATA
  // ------------------------------------------------

  const forecastData = forecast?.sales_forecasting;

  const forecastRows = findForecastRows(forecastData);

  const chartData = forecastRows.map((item) => {
    const revenueKey = Object.keys(item).find(
      (key) =>
        typeof item[key] === "number" &&
        /predicted|forecast|revenue|sales|amount/i.test(key)
    );

    return {
      month: item.month || item.date || item.period || "Unknown",
      revenue: revenueKey ? item[revenueKey] : null,
    };
  }).filter((item) => item.revenue !== null);

  const modelName =
    forecastData?.selected_model ||
    forecastData?.model_name ||
    forecastData?.model ||
    evaluation?.evaluation?.selected_model ||
    evaluation?.evaluation?.model ||
    "Forecasting Model";

  const evaluationData = evaluation?.evaluation;

  const metricGroups = findMetricObjects(evaluationData);

  const evaluationMetrics = metricGroups.flatMap((group) =>
    group.metrics.map(([key, value]) => ({
      key: `${group.title}-${key}`,
      name: formatMetricName(key),
      value,
      group: group.title,
    }))
  );

  // ------------------------------------------------
  // TABLE COLUMNS
  // ------------------------------------------------

  const forecastColumns = [
    {
      title: "Month",
      dataIndex: "month",
      key: "month",
    },
    {
      title: "Predicted Revenue",
      dataIndex: "revenue",
      key: "revenue",
      align: "right",
      render: (value) => (
        <Text strong>{formatCurrency(value)}</Text>
      ),
    },
  ];

  const metricColumns = [
    {
      title: "Metric",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "Value",
      dataIndex: "value",
      key: "value",
      align: "right",
      render: (value) =>
        Number.isFinite(value)
          ? value.toLocaleString("en-IN", {
              maximumFractionDigits: 4,
            })
          : "-",
    },
  ];

  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  return (
    <div style={{ padding: 24 }}>

      {/* PAGE HEADER */}

      <Row
        justify="space-between"
        align="middle"
        gutter={[16, 16]}
        style={{ marginBottom: 24 }}
      >
        <Col>
          <Title level={2} style={{ marginBottom: 4 }}>
            <LineChartOutlined /> Sales Forecasting
          </Title>

          <Text type="secondary">
            Predict future revenue using historical sales data
            and machine learning models.
          </Text>
        </Col>

        <Col>
          <Button
            icon={<ReloadOutlined />}
            onClick={loadAll}
            loading={loadingForecast || loadingEvaluation}
          >
            Refresh
          </Button>
        </Col>
      </Row>

      {/* FORECAST SETTINGS */}

      <Card style={{ marginBottom: 24 }}>
        <Row gutter={[16, 16]} align="middle">

          <Col xs={24} md={12}>
            <Space>
              <ThunderboltOutlined
                style={{ fontSize: 24, color: "#1677ff" }}
              />

              <div>
                <Title level={4} style={{ margin: 0 }}>
                  Generate Sales Forecast
                </Title>

                <Text type="secondary">
                  Select your prediction period.
                </Text>
              </div>
            </Space>
          </Col>

          <Col xs={24} md={6}>
            <Select
              style={{ width: "100%" }}
              value={forecastMonths}
              onChange={setForecastMonths}
              options={Array.from(
                { length: 12 },
                (_, index) => ({
                  label: `${index + 1} Month${index ? "s" : ""}`,
                  value: index + 1,
                })
              )}
            />
          </Col>

          <Col xs={24} md={6}>
            <Button
              type="primary"
              block
              icon={<LineChartOutlined />}
              onClick={loadForecast}
              loading={loadingForecast}
            >
              Generate Forecast
            </Button>
          </Col>

        </Row>
      </Card>

      {/* FORECAST SUMMARY */}

      {loadingForecast ? (
        <Card>
          <Spin tip="Generating sales forecast..." />
        </Card>
      ) : forecastError ? (
        <Alert
          type="warning"
          showIcon
          message="Forecast unavailable"
          description={forecastError}
          style={{ marginBottom: 24 }}
        />
      ) : forecast ? (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>

            <Col xs={24} md={8}>
              <Card>
                <Statistic
                  title="Forecast Period"
                  value={chartData.length || forecastMonths}
                  suffix="Months"
                  prefix={<LineChartOutlined />}
                />
              </Card>
            </Col>

            <Col xs={24} md={8}>
              <Card>
                <Statistic
                  title="Total Predicted Revenue"
                  value={
                    chartData.reduce(
                      (total, item) => total + item.revenue,
                      0
                    )
                  }
                  precision={2}
                  prefix="₹"
                  valueStyle={{ color: "#1677ff" }}
                />
              </Card>
            </Col>

            <Col xs={24} md={8}>
              <Card>
                <Statistic
                  title="Forecasting Model"
                  value={modelName}
                  valueStyle={{ fontSize: 20 }}
                />
              </Card>
            </Col>

          </Row>

          {/* FORECAST CHART */}

          <Card
            title={
              <Space>
                <RiseOutlined />
                Revenue Forecast Chart
              </Space>
            }
            style={{ marginBottom: 24 }}
          >
            {chartData.length ? (
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="month" />

                  <YAxis
                    tickFormatter={(value) =>
                      `₹${Number(value).toLocaleString("en-IN")}`
                    }
                  />

                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(value),
                      "Predicted Revenue",
                    ]}
                  />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Predicted Revenue"
                    stroke="#1677ff"
                    strokeWidth={3}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No forecast chart data available in the API response." />
            )}
          </Card>

          {/* FORECAST TABLE */}

          <Card title="Monthly Forecast Details">
            {chartData.length ? (
              <Table
                rowKey="month"
                columns={forecastColumns}
                dataSource={chartData}
                pagination={false}
                scroll={{ x: true }}
              />
            ) : (
              <Empty description="No monthly forecast records available." />
            )}
          </Card>
        </>
      ) : (
        <Card>
          <Empty description="Generate a forecast to view predictions." />
        </Card>
      )}

      <Divider />

      {/* MODEL EVALUATION */}

      <Title level={3}>
        <ExperimentOutlined /> Model Evaluation
      </Title>

      <Text type="secondary">
        Evaluation metrics help measure the accuracy of the
        sales forecasting model.
      </Text>

      <div style={{ marginTop: 20 }}>

        {loadingEvaluation ? (
          <Card>
            <Spin tip="Evaluating forecasting model..." />
          </Card>
        ) : evaluationError ? (
          <Alert
            type="warning"
            showIcon
            message="Model evaluation unavailable"
            description={evaluationError}
          />
        ) : evaluation ? (
          <Card title="Model Performance Metrics">

            <Row gutter={[16, 16]}>
              {evaluationMetrics.map((metric) => (
                <Col xs={24} sm={12} lg={8} key={metric.key}>
                  <Card size="small">
                    <Statistic
                      title={metric.name}
                      value={metric.value}
                      precision={4}
                    />

                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {metric.group}
                    </Text>
                  </Card>
                </Col>
              ))}
            </Row>

            {evaluationMetrics.length > 0 && (
              <Table
                style={{ marginTop: 24 }}
                rowKey="key"
                columns={metricColumns}
                dataSource={evaluationMetrics}
                pagination={false}
              />
            )}

            {evaluationMetrics.length === 0 && (
              <Empty description="No numerical evaluation metrics were returned." />
            )}

          </Card>
        ) : (
          <Card>
            <Empty description="Model evaluation results will appear here." />
          </Card>
        )}

      </div>

    </div>
  );
};

export default SalesForecasting;
