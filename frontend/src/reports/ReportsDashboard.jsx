
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Row,
  Select,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";

import {
  ReloadOutlined,
  DownloadOutlined,
  DollarOutlined,
  ShoppingCartOutlined,
  InboxOutlined,
  ShopOutlined,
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

import dayjs from "dayjs";
import api from "../services/api";

const { Title, Text } = Typography;

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

const getStockQuantity = (record) =>
  Number(
    record.quantity ??
    record.stock_quantity ??
    record.available_quantity ??
    record.current_stock ??
    0
  ) || 0;

const getWarehouseName = (record) =>
  record.warehouse_name ??
  record.warehouse?.name ??
  record.warehouse?.warehouse_name ??
  `Warehouse ${record.warehouse_id ?? record.warehouse ?? ""}`;

function ReportsDashboard({ companyId }) {
  const [year, setYear] = useState(dayjs().year());
  const [dateRange, setDateRange] = useState(null);

  const [salesData, setSalesData] = useState(null);
  const [financeData, setFinanceData] = useState(null);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseStocks, setWarehouseStocks] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchReports = async () => {
    if (companyId == null) return;

    try {
      setLoading(true);
      setError(null);

      const [
        salesResponse,
        financeResponse,
        productsResponse,
        warehousesResponse,
        stocksResponse,
      ] = await Promise.all([
        api.get("/sales-dashboard/", {
          params: { company_id: companyId },
        }),
        api.get("/financial-dashboard/", {
          params: {
            company_id: companyId,
            year,
          },
        }),
        api.get("/products/"),
        api.get("/warehouses/"),
        api.get("/warehouse-stocks/"),
      ]);

      setSalesData(salesResponse.data);
      setFinanceData(financeResponse.data);
      setProducts(extractList(productsResponse.data));
      setWarehouses(extractList(warehousesResponse.data));
      setWarehouseStocks(extractList(stocksResponse.data));
    } catch (err) {
      console.error("Reports API Error:", err);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.message ||
        "Unable to load reports."
      );

      message.error("Failed to load reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId != null) {
      fetchReports();
    }
  }, [companyId, year]);

  const financialSummary = financeData?.financial_summary || {};

  const salesSummary = salesData?.summary || {};

  const monthlySales = useMemo(() => {
    const rows =
      salesData?.historical_sales ||
      salesData?.monthly_sales ||
      [];

    return rows.map((item) => ({
      month: item.month ?? item.period ?? item.date ?? "",
      revenue: Number(
        item.revenue ??
        item.total_revenue ??
        item.sales ??
        item.amount ??
        0
      ),
    }));
  }, [salesData]);

  const monthlyFinance = useMemo(() => {
    return (financeData?.monthly_report || []).map((item) => ({
      month: item.month,
      income: Number(item.income || 0),
      expenses: Number(item.expenses || 0),
      net_balance: Number(item.net_balance || 0),
    }));
  }, [financeData]);

  const totalStock = useMemo(
    () =>
      warehouseStocks.reduce(
        (total, item) => total + getStockQuantity(item),
        0
      ),
    [warehouseStocks]
  );

  const stockByWarehouse = useMemo(() => {
    const grouped = {};

    warehouseStocks.forEach((item) => {
      const name = getWarehouseName(item);
      grouped[name] =
        (grouped[name] || 0) + getStockQuantity(item);
    });

    return Object.entries(grouped).map(([warehouse, quantity]) => ({
      warehouse,
      quantity,
    }));
  }, [warehouseStocks]);

  const stockColumns = [
    {
      title: "Product",
      key: "product",
      render: (_, record) =>
        record.product_name ??
        record.product?.name ??
        record.name ??
        `Product ${record.product_id ?? record.product ?? record.id}`,
    },
    {
      title: "Warehouse",
      key: "warehouse",
      render: (_, record) => getWarehouseName(record),
    },
    {
      title: "Quantity",
      key: "quantity",
      render: (_, record) => getStockQuantity(record),
    },
    {
      title: "Status",
      key: "status",
      render: (_, record) => {
        const quantity = getStockQuantity(record);
        const reorderLevel = Number(
          record.reorder_level ??
          record.minimum_stock ??
          record.min_stock ??
          0
        );

        if (quantity <= 0) {
          return <Tag color="red">Out of Stock</Tag>;
        }

        if (reorderLevel > 0 && quantity <= reorderLevel) {
          return <Tag color="orange">Low Stock</Tag>;
        }

        return <Tag color="green">Available</Tag>;
      },
    },
  ];

  const exportCSV = () => {
    const rows = [
      ["Report", "Metric", "Value"],
      ["Sales", "Total Revenue", salesSummary.total_historical_revenue ?? ""],
      ["Sales", "Predicted Revenue", salesSummary.total_predicted_revenue ?? ""],
      ["Finance", "Total Income", financialSummary.total_income ?? ""],
      ["Finance", "Total Expenses", financialSummary.total_expenses ?? ""],
      ["Finance", "Net Balance", financialSummary.net_balance ?? ""],
      ["Inventory", "Total Products", products.length],
      ["Inventory", "Total Warehouses", warehouses.length],
      ["Inventory", "Total Stock Quantity", totalStock],
    ];

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `intellierp-report-${year}.csv`;
    link.click();

    URL.revokeObjectURL(url);
    message.success("Report exported successfully.");
  };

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
            Business Reports
          </Title>
          <Text type="secondary">
            Consolidated Sales, Finance and Inventory reports
          </Text>
        </Col>

        <Col>
          <Row gutter={[8, 8]}>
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
                onClick={fetchReports}
                loading={loading}
              >
                Refresh
              </Button>
            </Col>

            <Col>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                onClick={exportCSV}
                disabled={!salesData && !financeData}
              >
                Export CSV
              </Button>
            </Col>
          </Row>
        </Col>
      </Row>

      {error && (
        <Alert
          type="error"
          showIcon
          message="Reports Loading Error"
          description={error}
          style={{ marginBottom: 20 }}
        />
      )}

      {loading ? (
        <div style={{ textAlign: "center", padding: 60 }}>
          <Spin size="large" description="Generating reports..." />
        </div>
      ) : (
        <>
          {/* Overall Summary */}
          <Title level={4}>Business Overview</Title>

          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Total Revenue"
                  value={Number(
                    salesSummary.total_historical_revenue ??
                    financialSummary.total_income ??
                    0
                  )}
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
                  value={Number(financialSummary.total_expenses || 0)}
                  precision={2}
                  prefix={<ShoppingCartOutlined />}
                  formatter={(value) =>
                    `₹${Number(value).toLocaleString("en-IN")}`
                  }
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Total Products"
                  value={products.length}
                  prefix={<InboxOutlined />}
                />
              </Card>
            </Col>

            <Col xs={24} sm={12} lg={6}>
              <Card>
                <Statistic
                  title="Total Warehouses"
                  value={warehouses.length}
                  prefix={<ShopOutlined />}
                />
              </Card>
            </Col>
          </Row>

          {/* Sales Report */}
          <Card
            title="Sales Performance Report"
            style={{ marginTop: 24 }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <Statistic
                  title="Historical Revenue"
                  value={Number(
                    salesSummary.total_historical_revenue || 0
                  )}
                  precision={2}
                  prefix="₹"
                />
              </Col>

              <Col xs={24} sm={12}>
                <Statistic
                  title="Revenue Growth"
                  value={Number(
                    salesSummary.revenue_growth_percentage || 0
                  )}
                  precision={2}
                  suffix="%"
                />
              </Col>
            </Row>

            <div style={{ marginTop: 24 }}>
              {monthlySales.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={monthlySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      name="Monthly Revenue"
                      stroke="#1677ff"
                      strokeWidth={3}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <Empty description="No monthly sales data available" />
              )}
            </div>
          </Card>

          {/* Finance Report */}
          <Card
            title="Financial Performance Report"
            style={{ marginTop: 24 }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={8}>
                <Statistic
                  title="Income"
                  value={Number(financialSummary.total_income || 0)}
                  precision={2}
                  prefix="₹"
                />
              </Col>

              <Col xs={24} sm={8}>
                <Statistic
                  title="Expenses"
                  value={Number(financialSummary.total_expenses || 0)}
                  precision={2}
                  prefix="₹"
                />
              </Col>

              <Col xs={24} sm={8}>
                <Statistic
                  title="Net Balance"
                  value={Number(financialSummary.net_balance || 0)}
                  precision={2}
                  prefix="₹"
                />
              </Col>
            </Row>

            <div style={{ marginTop: 24 }}>
              {monthlyFinance.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyFinance}>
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
              ) : (
                <Empty description="No monthly financial data available" />
              )}
            </div>
          </Card>

          {/* Inventory Report */}
          <Card
            title="Inventory Report"
            style={{ marginTop: 24 }}
          >
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={8}>
                <Statistic
                  title="Products"
                  value={products.length}
                />
              </Col>

              <Col xs={24} sm={8}>
                <Statistic
                  title="Warehouses"
                  value={warehouses.length}
                />
              </Col>

              <Col xs={24} sm={8}>
                <Statistic
                  title="Total Stock Quantity"
                  value={totalStock}
                />
              </Col>
            </Row>

            <Title level={5} style={{ marginTop: 24 }}>
              Stock by Warehouse
            </Title>

            {stockByWarehouse.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stockByWarehouse}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="warehouse" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="quantity"
                    name="Stock Quantity"
                    fill="#52c41a"
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No warehouse stock data available" />
            )}

            <Title level={5} style={{ marginTop: 24 }}>
              Stock Details
            </Title>

            <Table
              columns={stockColumns}
              dataSource={warehouseStocks}
              rowKey={(record) => record.id}
              pagination={{ pageSize: 8 }}
              scroll={{ x: true }}
              locale={{
                emptyText: "No inventory records available",
              }}
            />
          </Card>

          <Card style={{ marginTop: 24 }}>
            <Text type="secondary">
              Reports generated for company ID: {companyId} | Year: {year}
            </Text>
          </Card>
        </>
      )}
    </div>
  );
}

export default ReportsDashboard;
