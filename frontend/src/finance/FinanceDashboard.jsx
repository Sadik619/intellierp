
import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Row,
  Select,
  Spin,
  Statistic,
  Typography,
  message,
} from "antd";
import {
  ReloadOutlined,
  DollarOutlined,
  RiseOutlined,
  FallOutlined,
  WalletOutlined,
} from "@ant-design/icons";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import api from "../services/api";
import FinancialChat from "../components/FinancialChat";

const { Title, Text } = Typography;

const REDUCTION_PERCENT = 15;

const expenseColors = [
  "#1677ff",
  "#52c41a",
  "#faad14",
  "#eb2f96",
  "#722ed1",
  "#13c2c2",
];

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

function FinanceDashboard({ companyId }) {
  const [year, setYear] = useState(2026);
  const [financialData, setFinancialData] = useState(null);
  const [aiInsights, setAiInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState(null);
  const [aiError, setAiError] = useState(null);

  const fetchFinancialData = async () => {
    if (companyId == null) return;

    try {
      setLoading(true);
      setError(null);

      const response = await api.get("/financial-dashboard/", {
        params: {
          company_id: companyId,
          year,
          reduction_percent: REDUCTION_PERCENT,
        },
      });

      setFinancialData(response.data);
    } catch (err) {
      console.error("Financial Dashboard API Error:", err);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.message ||
        "Unable to load financial dashboard."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchAIInsights = async () => {
    if (companyId == null) return;

    try {
      setAiLoading(true);
      setAiError(null);

      const response = await api.get("/financial-ai-insights/", {
        params: {
          company_id: companyId,
        },
      });

      setAiInsights(response.data);
    } catch (err) {
      console.error("Financial AI Insights Error:", err);

      setAiError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load AI insights."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const refreshDashboard = () => {
    fetchFinancialData();
    fetchAIInsights();
  };

  useEffect(() => {
    if (companyId != null) {
      fetchFinancialData();
      fetchAIInsights();
    }
  }, [companyId, year]);

  const summary = financialData?.financial_summary;

  const monthlyChartData = (
    financialData?.monthly_report || []
  ).map((item) => ({
    month: item.month,
    income: Number(item.income || 0),
    expenses: Number(item.expenses || 0),
    net_balance: Number(item.net_balance || 0),
  }));

  const profitChartData = (
    financialData?.profit_trend || []
  ).map((item) => ({
    month: item.month,
    net_profit: Number(item.net_profit || 0),
  }));

  const expenseChartData = (
    financialData?.expense_categories || []
  ).map((item) => ({
    name: item.category_name,
    value: Number(item.total_expense || 0),
  }));

  if (companyId == null) {
    return (
      <Card style={{ margin: 24 }}>
        <Spin />
        <Text style={{ marginLeft: 12 }}>
          Loading company information...
        </Text>
      </Card>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      {/* Header */}
      <Row
        justify="space-between"
        align="middle"
        gutter={[16, 16]}
        style={{ marginBottom: 24 }}
      >
        <Col>
          <Title level={2} style={{ marginBottom: 4 }}>
            Finance Dashboard
          </Title>
          <Text type="secondary">
            Monitor income, expenses, profitability and financial insights.
          </Text>
        </Col>

        <Col>
          <Row gutter={8} align="middle">
            <Col>
              <Select
                value={year}
                style={{ width: 110 }}
                onChange={setYear}
                options={[
                  { value: 2025, label: "2025" },
                  { value: 2026, label: "2026" },
                  { value: 2027, label: "2027" },
                ]}
              />
            </Col>
            <Col>
              <Button
                icon={<ReloadOutlined />}
                onClick={refreshDashboard}
                loading={loading || aiLoading}
              >
                Refresh
              </Button>
            </Col>
          </Row>
        </Col>
      </Row>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: "center", padding: 40 }}>
          <Spin size="large" description="Loading financial data..." />
        </div>
      )}

      {/* Error */}
      {error && (
        <Alert
          message="Finance Dashboard Error"
          description={error}
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
        />
      )}

      {/* Financial Summary */}
      {!loading && !error && summary && (
        <>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Total Revenue"
                  value={Number(summary.total_income || 0)}
                  precision={2}
                  prefix={<DollarOutlined />}
                  formatter={(value) =>
                    `₹${Number(value).toLocaleString("en-IN")}`
                  }
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Total Expenses"
                  value={Number(summary.total_expenses || 0)}
                  precision={2}
                  prefix={<FallOutlined />}
                  formatter={(value) =>
                    `₹${Number(value).toLocaleString("en-IN")}`
                  }
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Net Profit"
                  value={Number(summary.net_balance || 0)}
                  precision={2}
                  prefix={<RiseOutlined />}
                  formatter={(value) =>
                    `₹${Number(value).toLocaleString("en-IN")}`
                  }
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Profit Margin"
                  value={Number(summary.net_profit_margin || 0)}
                  precision={2}
                  suffix="%"
                  prefix={<WalletOutlined />}
                />
              </Card>
            </Col>
          </Row>

          {/* Income and Expenses */}
          <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
            <Col xs={24} lg={16}>
              <Card title="Monthly Income vs Expenses">
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                    />
                    <Legend />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#1677ff"
                    />
                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="#faad14"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </Col>

            {/* Expense Categories */}
            <Col xs={24} lg={8}>
              <Card title="Expense Categories">
                {expenseChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={320}>
                    <PieChart>
                      <Pie
                        data={expenseChartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label
                      >
                        {expenseChartData.map((entry, index) => (
                          <Cell
                            key={`expense-${index}`}
                            fill={
                              expenseColors[
                                index % expenseColors.length
                              ]
                            }
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatCurrency(value)}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Text type="secondary">
                    No expense categories available.
                  </Text>
                )}
              </Card>
            </Col>
          </Row>

          {/* Profit Trend */}
          <Row style={{ marginTop: 20 }}>
            <Col span={24}>
              <Card title="Monthly Profit Trend">
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={profitChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="net_profit"
                      name="Net Profit"
                      stroke="#52c41a"
                      strokeWidth={3}
                      dot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </Col>
          </Row>

          {/* Additional Information */}
          <Card
            title="Financial Information"
            style={{ marginTop: 20 }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Text strong>Company ID: </Text>
                {financialData.company_id}
              </Col>

              <Col xs={24} md={12}>
                <Text strong>Selected Year: </Text>
                {financialData.year}
              </Col>

              <Col span={24}>
                <Text strong>Highest Expense Category: </Text>
                {financialData.highest_expense_category
                  ? financialData.highest_expense_category.category_name
                  : "No expenses recorded"}
              </Col>
            </Row>
          </Card>
        </>
      )}

      {!loading && !error && !summary && (
        <Alert
          message="No Financial Data"
          description="The API returned no financial summary for this company and year."
          type="info"
          showIcon
        />
      )}

      {/* AI Insights */}
      <Card
        title="AI-Powered Financial Insights"
        style={{ marginTop: 20 }}
      >
        {aiLoading && (
          <div style={{ textAlign: "center", padding: 30 }}>
            <Spin description="Loading AI insights..." />
          </div>
        )}

        {aiError && (
          <Alert
            message="AI Insights Error"
            description={aiError}
            type="warning"
            showIcon
          />
        )}

        {!aiLoading && aiInsights?.success && (
          <>
            <Title level={5}>Financial Summary</Title>

            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12} lg={6}>
                <Card>
                  <Statistic
                    title="Total Income"
                    value={Number(
                      aiInsights.financial_data?.total_income || 0
                    )}
                    precision={2}
                    prefix="₹"
                  />
                </Card>
              </Col>

              <Col xs={24} sm={12} lg={6}>
                <Card>
                  <Statistic
                    title="Total Expenses"
                    value={Number(
                      aiInsights.financial_data?.total_expenses || 0
                    )}
                    precision={2}
                    prefix="₹"
                  />
                </Card>
              </Col>

              <Col xs={24} sm={12} lg={6}>
                <Card>
                  <Statistic
                    title="Net Profit"
                    value={Number(
                      aiInsights.financial_data?.net_profit || 0
                    )}
                    precision={2}
                    prefix="₹"
                  />
                </Card>
              </Col>

              <Col xs={24} sm={12} lg={6}>
                <Card>
                  <Statistic
                    title="Profit Margin"
                    value={Number(
                      aiInsights.financial_data?.net_profit_margin || 0
                    )}
                    precision={2}
                    suffix="%"
                  />
                </Card>
              </Col>
            </Row>

            <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
              <Col>
                <Text strong>Income Records: </Text>
                {aiInsights.financial_data?.income_records ?? 0}
              </Col>
              <Col>
                <Text strong>Expense Records: </Text>
                {aiInsights.financial_data?.expense_records ?? 0}
              </Col>
            </Row>
          </>
        )}

        {!aiLoading && !aiError && !aiInsights && (
          <Alert
            message="No AI insights available"
            type="info"
            showIcon
          />
        )}
      </Card>

      {/* Financial AI Chat */}
      <div style={{ marginTop: 20 }}>
        <FinancialChat
          companyId={companyId}
          selectedYear={year}
        />
      </div>
    </div>
  );
}

export default FinanceDashboard;
