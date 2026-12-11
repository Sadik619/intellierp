
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Card,
  Col,
  Empty,
  Row,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  AppstoreOutlined,
  ShopOutlined,
  InboxOutlined,
  WarningOutlined,
  SwapOutlined,
} from "@ant-design/icons";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import api from "../services/api";

const { Title, Text } = Typography;

const extractList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const getNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getStockQuantity = (record) =>
  getNumber(
    record.quantity ??
    record.stock_quantity ??
    record.available_quantity ??
    record.current_stock ??
    record.quantity_available
  );

const getProductName = (record) =>
  record.product_name ??
  record.product?.name ??
  record.product?.product_name ??
  record.name ??
  `Product ${record.product ?? record.product_id ?? record.id}`;

const getWarehouseName = (record) =>
  record.warehouse_name ??
  record.warehouse?.name ??
  record.warehouse?.warehouse_name ??
  `Warehouse ${record.warehouse ?? record.warehouse_id ?? ""}`;

function InventoryDashboard() {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseStocks, setWarehouseStocks] = useState([]);
  const [stockMovements, setStockMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchInventoryData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        productsResponse,
        warehousesResponse,
        stocksResponse,
        movementsResponse,
      ] = await Promise.all([
        api.get("/products/"),
        api.get("/warehouses/"),
        api.get("/warehouse-stocks/"),
        api.get("/stock-movements/"),
      ]);

      setProducts(extractList(productsResponse.data));
      setWarehouses(extractList(warehousesResponse.data));
      setWarehouseStocks(extractList(stocksResponse.data));
      setStockMovements(extractList(movementsResponse.data));
    } catch (err) {
      console.error("Inventory dashboard error:", err);
      setError(
        err.response?.data?.detail ||
        "Unable to load inventory dashboard data."
      );
      message.error("Failed to load inventory dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const summary = useMemo(() => {
    const totalStock = warehouseStocks.reduce(
      (total, item) => total + getStockQuantity(item),
      0
    );

    const lowStockItems = warehouseStocks.filter((item) => {
      const quantity = getStockQuantity(item);
      const reorderLevel = getNumber(
        item.reorder_level ??
        item.minimum_stock ??
        item.min_stock ??
        item.reorder_point
      );

      return reorderLevel > 0 && quantity <= reorderLevel;
    });

    const outOfStockItems = warehouseStocks.filter(
      (item) => getStockQuantity(item) <= 0
    );

    return {
      totalProducts: products.length,
      totalWarehouses: warehouses.length,
      totalStock,
      lowStock: lowStockItems.length,
      outOfStock: outOfStockItems.length,
      totalMovements: stockMovements.length,
    };
  }, [products, warehouses, warehouseStocks, stockMovements]);

  const warehouseChartData = useMemo(() => {
    const grouped = {};

    warehouseStocks.forEach((item) => {
      const warehouse = getWarehouseName(item);

      grouped[warehouse] =
        (grouped[warehouse] || 0) + getStockQuantity(item);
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
      render: (_, record) => getProductName(record),
    },
    {
      title: "Warehouse",
      key: "warehouse",
      render: (_, record) => getWarehouseName(record),
    },
    {
      title: "Available Quantity",
      key: "quantity",
      render: (_, record) => getStockQuantity(record),
    },
    {
      title: "Reorder Level",
      key: "reorder_level",
      render: (_, record) =>
        record.reorder_level ??
        record.minimum_stock ??
        record.min_stock ??
        "-",
    },
    {
      title: "Stock Status",
      key: "status",
      render: (_, record) => {
        const quantity = getStockQuantity(record);
        const reorderLevel = getNumber(
          record.reorder_level ??
          record.minimum_stock ??
          record.min_stock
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

  const movementColumns = [
    {
      title: "Product",
      key: "product",
      render: (_, record) => getProductName(record),
    },
    {
      title: "Warehouse",
      key: "warehouse",
      render: (_, record) => getWarehouseName(record),
    },
    {
      title: "Movement Type",
      dataIndex: "movement_type",
      key: "movement_type",
      render: (value) => (
        <Tag color={String(value).toLowerCase().includes("in") ? "green" : "blue"}>
          {value || "N/A"}
        </Tag>
      ),
    },
    {
      title: "Quantity",
      dataIndex: "quantity",
      key: "quantity",
    },
    {
      title: "Date",
      key: "date",
      render: (_, record) => {
        const date =
          record.created_at ??
          record.movement_date ??
          record.date;

        return date ? new Date(date).toLocaleDateString() : "-";
      },
    },
  ];

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 16 }}>
          Loading Inventory Dashboard...
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <Row
        justify="space-between"
        align="middle"
        style={{ marginBottom: 24 }}
      >
        <Col>
          <Title level={2} style={{ marginBottom: 4 }}>
            Inventory Dashboard
          </Title>
          <Text type="secondary">
            Overview of products, warehouses and stock movements
          </Text>
        </Col>

        <Col>
          <button
            onClick={fetchInventoryData}
            style={{
              padding: "8px 16px",
              borderRadius: 6,
              border: "1px solid #d9d9d9",
              background: "#fff",
              cursor: "pointer",
            }}
          >
            Refresh
          </button>
        </Col>
      </Row>

      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          style={{ marginBottom: 20 }}
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Products"
              value={summary.totalProducts}
              prefix={<AppstoreOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Warehouses"
              value={summary.totalWarehouses}
              prefix={<ShopOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Stock Quantity"
              value={summary.totalStock}
              prefix={<InboxOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Low Stock Items"
              value={summary.lowStock}
              valueStyle={{ color: "#fa8c16" }}
              prefix={<WarningOutlined />}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Out of Stock"
              value={summary.outOfStock}
              valueStyle={{ color: "#cf1322" }}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Stock Movements"
              value={summary.totalMovements}
              prefix={<SwapOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={24}>
          <Card title="Warehouse Stock Overview">
            {warehouseChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={warehouseChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="warehouse" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="quantity" name="Stock Quantity" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Empty description="No warehouse stock data available" />
            )}
          </Card>
        </Col>
      </Row>

      <Card
        title="Warehouse Stock Details"
        style={{ marginTop: 16 }}
      >
        <Table
          rowKey={(record) => record.id}
          columns={stockColumns}
          dataSource={warehouseStocks}
          pagination={{ pageSize: 8 }}
          scroll={{ x: true }}
          locale={{ emptyText: "No stock records found" }}
        />
      </Card>

      <Card
        title="Recent Stock Movements"
        style={{ marginTop: 16 }}
      >
        <Table
          rowKey={(record) => record.id}
          columns={movementColumns}
          dataSource={[...stockMovements].sort((a, b) => {
            const dateA = new Date(
              a.created_at ?? a.movement_date ?? a.date ?? 0
            );
            const dateB = new Date(
              b.created_at ?? b.movement_date ?? b.date ?? 0
            );
            return dateB - dateA;
          })}
          pagination={{ pageSize: 8 }}
          scroll={{ x: true }}
          locale={{ emptyText: "No stock movements found" }}
        />
      </Card>
    </div>
  );
}

export default InventoryDashboard;
