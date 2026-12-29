
import { useEffect, useState } from "react";
import FinancialChat from "./components/FinancialChat";
import RAGChat from "./components/RAGChat";
import DocumentUpload from "./components/DocumentUpload";
import MicrosoftLogin from "./components/MicrosoftLogin";
import LoginPage from "./components/LoginPage";
import CustomerManagement from "./sales/CustomerManagement";
import SalesOrders from "./sales/SalesOrders";
// import SalesOrderItems from "./sales/SalesOrderItems";
import SalesForecasting from "./sales/SalesForecasting";
import ShipmentManagement from "./sales/ShipmentManagement";
import ShipmentTracking from "./sales/ShipmentTracking";
import ShipmentAnalytics from "./sales/ShipmentAnalytics";
import ShipmentAIPrediction from "./sales/ShipmentAIPrediction";
import SalesDashboard from "./sales/SalesDashboard";
import InventoryDashboard from "./inventory/InventoryDashboard";
import VendorManagement from "./vendors/VendorManagement";
import FinanceDashboard from "./finance/FinanceDashboard";
import ReportsDashboard from "./reports/ReportsDashboard";
import ProductManagement from "./inventory/ProductManagement";
import WarehouseManagement from "./inventory/WarehouseManagement";
import PurchaseManagement from "./purchase/PurchaseManagement";
import ShipmentList from "./sales/ShipmentList";
import Settings from "./settings/Settings";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import {
  App as AntdApp,
  ConfigProvider,
  Layout,
  Menu,
  Drawer,
  FloatButton,
  Typography,
  Card,
  Row,
  Col,
  Statistic,
  Tag,
  Spin,
  Alert,
  Select,
  Button,
  Space,
  Switch,
  theme as antdTheme,
} from "antd";

import {
  DashboardOutlined,
  ShoppingCartOutlined,
  ShoppingOutlined,
  TeamOutlined,
  DollarOutlined,
  BarChartOutlined,
  SettingOutlined,
  ReloadOutlined,
  MenuOutlined,
} from "@ant-design/icons";

import api from "./services/api";
import "./App.css";

const { Header, Content } = Layout;
const { Title, Text } = Typography;

function App({ microsoftRedirectAccount }) {
  const [isAuthenticated, setIsAuthenticated] = useState(
    !!localStorage.getItem("access_token")
);
  const [
    pendingMicrosoftRedirectAccount,
    setPendingMicrosoftRedirectAccount,
  ] = useState(microsoftRedirectAccount);
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem("app-theme") === "dark" ? "dark" : "light"
  );
  const [financialData, setFinancialData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [year, setYear] = useState(2026);
  const [aiInsights, setAiInsights] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
    
  const [companyId, setCompanyId] = useState(null);
  const [user, setUser] = useState(null);

  const role = user?.role?.toUpperCase();
  const isAdmin = role === "ADMIN";

  // Frontend tab visibility only. Django REST permissions must enforce
  // the same policy on every API endpoint.
  const ROLE_MODULE_ACCESS = {
    ADMIN: [
      "dashboard",
      "sales-dashboard", "sales-customers", "sales-orders",
      "sales-forecast", "sales-shipments", "sales-tracking",
      "sales-analytics", "inventory-dashboard", "products",
      "warehouses", "purchase", "vendors", "finance",
      "reports", "settings","sales-shipment-list",
    ],

    AUTHOR: [
      "sales-customers", "sales-orders", "sales-shipments",
      "products", "purchase", "vendors", "reports","sales-shipment-list",
    ],

    EDITOR: [
      "sales-dashboard", "sales-customers", "sales-orders",
      "sales-forecast", "sales-shipments", "sales-tracking",
      "sales-analytics", "inventory-dashboard", "products",
      "warehouses", "purchase", "vendors", "reports","sales-shipment-list",
    ],

    VIEWER: [
      "dashboard", "sales-dashboard", "inventory-dashboard",
      "sales-tracking", "reports","sales-shipment-list",
    ],
  };

  const allowedModules = ROLE_MODULE_ACCESS[role] || [];

  const canAccessModule = (key) =>
    allowedModules.includes(key);

  const isDarkMode = themeMode === "dark";
  const REDUCTION_PERCENT = 15;
  const [companyName, setCompanyName] = useState("");

  const appTheme = {
    algorithm: isDarkMode
      ? antdTheme.darkAlgorithm
      : antdTheme.defaultAlgorithm,
  };

  const handleThemeChange = (enabled) => {
    const nextTheme = enabled ? "dark" : "light";
    localStorage.setItem("app-theme", nextTheme);
    setThemeMode(nextTheme);
  };
  
const fetchProfile = async () => {
  try {
    const response = await api.get("users/me/");

    console.log("User profile:", response.data);

    setUser(response.data);
    setCompanyId(response.data.company_id);
    setCompanyName(response.data.company_name || "");

  } catch (error) {
    console.error("Unable to fetch user profile:", error);
    setError("Unable to load your company profile.");
  }
};


  const themeToggle = (
    <Switch
      checked={isDarkMode}
      checkedChildren="Dark"
      unCheckedChildren="Light"
      aria-label="Toggle dark or light theme"
      onChange={handleThemeChange}
    />
  );

  // Fetch financial dashboard data
  const fetchFinancialData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get("/financial-dashboard/", {
        params: {
          company_id: companyId,
          year: year,
          reduction_percent: REDUCTION_PERCENT,
        },
      });

      setFinancialData(response.data);

    } catch (error) {
      console.error("Financial Dashboard API Error:", error);
      console.error("Response:", error.response?.data);
      console.error("Status:", error.response?.status);

      setError(
        error.response?.data?.detail ||
        error.response?.data?.error ||
        error.message ||
        "Unable to load financial dashboard."
      );

    } finally {
      setLoading(false);
    }
  };
  const [activeModule, setActiveModule] = useState("dashboard");
  const fetchAIInsights = async () => {
    try {
        setAiLoading(true);
        setAiError(null);

        const response = await api.get(
            "/financial-ai-insights/",
            {
                params: {
                    company_id: companyId,
                },
            }
        );

        setAiInsights(response.data);

    } catch (error) {
        console.error("AI Insights Error:", error);
        setAiError(
            error.response?.data?.detail ||
            error.message ||
            "Unable to load AI insights."
        );

    } finally {
        setAiLoading(false);
    }
};

  // Load data when year changes
  // First: Load the logged-in user's company profile.
  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
    } else {
  setCompanyId(null);
  setUser(null);
}
  }, [isAuthenticated]);

  // Second: Load financial data only after company ID is available.
  useEffect(() => {
    if (!isAuthenticated || companyId == null) {
      return;
    }

    // The main financial overview and financial AI insights are ADMIN-only.
    if (isAdmin) {
      fetchFinancialData();
      fetchAIInsights();
    }

  }, [isAuthenticated, companyId, year, isAdmin]);

  // Move users away from a tab they are not allowed to open, including
  // when their role changes or they reload with an old selected tab.
  useEffect(() => {
    if (!user) return;
    if (!canAccessModule(activeModule)) {
      setActiveModule(allowedModules[0] || "");
    }
  }, [user, activeModule, role]);

  // Sidebar menu: only show modules allowed for the logged-in role.
  const allMenuItems = [
  {
    key: "dashboard",
    icon: <DashboardOutlined />,
    label: "Dashboard",
  },
  {
    key: "sales",
    icon: <ShoppingCartOutlined />,
    label: "Sales",
    children: [
      {
        key: "sales-dashboard",
        label: "Sales Dashboard",
      },
      {
        key: "sales-customers",
        label: "Customer Management",
      },
      {
        key: "sales-orders",
        label: "Sales Orders",
      },
      {
        key: "sales-forecast",
        label: "Sales Forecasting",
      },
      {
        key: "sales-shipments",
        label: "Shipment Management",
      },
      {
  key: "sales-shipment-list",
  label: "Shipment List",
},
      {
        key: "sales-tracking",
        label: "Shipment Tracking",
      },
      {
        key: "sales-analytics",
        label: "Shipment Analytics",
      },
    ],
  },
  {
    key: "inventory",
    label: "Inventory",
    children: [
      {
        key: "inventory-dashboard",
        label: "Inventory Dashboard",
      },
      {
        key: "products",
        label: "Products",
      },
      {
        key: "warehouses",
        label: "Warehouses",
      },
    ],
  },
  {
    key: "purchase",
    icon: <ShoppingOutlined />,
    label: "Purchase",
  },
  {
    key: "vendors",
    icon: <TeamOutlined />,
    label: "Vendors",
  },

  {
    key: "finance",
    icon: <DollarOutlined />,
    label: "Finance",
  },

  {
    key: "reports",
    icon: <BarChartOutlined />,
    label: "Reports",
  },
  {
    key: "settings",
    icon: <SettingOutlined />,
    label: "Settings",
  },
];

  const menuItems = allMenuItems.reduce((visibleItems, item) => {
    if (item.children) {
      const visibleChildren = item.children.filter((child) =>
        canAccessModule(child.key)
      );
      if (visibleChildren.length > 0) {
        visibleItems.push({ ...item, children: visibleChildren });
      }
    } else if (canAccessModule(item.key)) {
      visibleItems.push(item);
    }
    return visibleItems;
  }, []);

  // Financial summary
  const summary = financialData?.financial_summary;

  // Monthly income and expenses
  const monthlyChartData = (
    financialData?.monthly_report || []
  ).map((item) => ({
    month: item.month,
    income: Number(item.income),
    expenses: Number(item.expenses),
    net_balance: Number(item.net_balance),
  }));

  // Monthly profit trend
  const profitChartData = (
    financialData?.profit_trend || []
  ).map((item) => ({
    month: item.month,
    net_profit: Number(item.net_profit),
  }));

  // Expense category breakdown
  const expenseChartData = (
    financialData?.expense_categories || []
  ).map((item) => ({
    name: item.category_name,
    value: Number(item.total_expense),
  }));

  const expenseColors = [
    "#1677ff",
    "#52c41a",
    "#faad14",
    "#eb2f96",
    "#722ed1",
    "#13c2c2",
  ];
  if (!isAuthenticated) {
    return (
      <ConfigProvider theme={appTheme}>
        <AntdApp>
          <LoginPage
            redirectAccount={pendingMicrosoftRedirectAccount}
            onLoginSuccess={() => {
              setPendingMicrosoftRedirectAccount(null);
              setIsAuthenticated(true);
            }}
          />
        </AntdApp>
      </ConfigProvider>
    );
}
if (isAuthenticated && !user) {
  return (
    <ConfigProvider theme={appTheme}>
      <AntdApp>
        <div style={{
          minHeight: "100vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center"
        }}>
          <Spin size="large" description="Loading user profile..." />
        </div>
      </AntdApp>
    </ConfigProvider>
  );
}
//   if (!isAuthenticated) {
//     return (
//       <ConfigProvider theme={appTheme}>
//         <AntdApp>
//           <div className={`login-page theme-${themeMode}`}>
//             <div className="login-theme-toggle">{themeToggle}</div>
//             <Card title="Welcome to IntelliERP" style={{ width: 400 }}>
//               <p>Please sign in to access your company dashboard.</p>
//               <MicrosoftLogin
//                 redirectAccount={pendingMicrosoftRedirectAccount}
//                 onLoginSuccess={() => {
//                   setPendingMicrosoftRedirectAccount(null);
//                   setIsAuthenticated(true);
//                 }}
//               />
//             </Card>
//           </div>
//         </AntdApp>
//       </ConfigProvider>
//     );
// }
  return (
    <ConfigProvider theme={appTheme}>
    <AntdApp>
    <Layout className={`app-layout theme-${themeMode}`}>
      <Layout.Sider
        className="app-sidebar"
        width={240}
        theme={isDarkMode ? "dark" : "light"}
      >
        <div className="app-sidebar-brand">
          <Title level={4}>IntelliERP</Title>
          <Text type="secondary">Enterprise Management</Text>
        </div>
        <Menu
          mode="inline"
          theme={isDarkMode ? "dark" : "light"}
          selectedKeys={[activeModule]}
          defaultOpenKeys={["sales"]}
          items={menuItems}
          onClick={({ key }) => setActiveModule(key)}
        />
      </Layout.Sider>
      <FloatButton
        className="app-menu-toggle"
        icon={<MenuOutlined />}
        tooltip="Open navigation menu"
        aria-label="Open navigation menu"
        onClick={() => setMenuOpen(true)}
      />
      <Drawer
        className={`app-menu-drawer theme-${themeMode}`}
        title="IntelliERP"
        placement="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      >
        <Text type="secondary">Enterprise Management</Text>
        <Menu
          mode="inline"
          theme={isDarkMode ? "dark" : "light"}
          selectedKeys={[activeModule]}
          defaultOpenKeys={["sales"]}
          items={menuItems}
          onClick={({ key }) => {
            setActiveModule(key);
            setMenuOpen(false);
          }}
/>
      </Drawer> 

      <Layout>

        {/* Header */}
        <Header className="app-header">
          <Row align="middle" justify="space-between" wrap>
            <Col>
              <Title level={4}>Business Dashboard</Title>
              <Text>Welcome to IntelliERP</Text>
            </Col>
            <Col>
              <Space size="middle" wrap className="app-header-controls">
                <Space size="small">
                  <Text>Year</Text>
                  <Select
                    value={year}
                    style={{ width: 120 }}
                    onChange={setYear}
                    options={[
                      { value: 2025, label: "2025" },
                      { value: 2026, label: "2026" },
                      { value: 2027, label: "2027" },
                    ]}
                  />
                </Space>
                {themeToggle}
                <MicrosoftLogin
                  redirectAccount={pendingMicrosoftRedirectAccount}
                  onLoginSuccess={(user) => {
                    console.log("Logged-in IntelliERP user:", user);
                    setPendingMicrosoftRedirectAccount(null);
                    setIsAuthenticated(true);
                  }}
                  onLogout={() => setIsAuthenticated(false)}
                />
              </Space>
            </Col>
          </Row>
        </Header>

        
      {/* Main Dashboard */}
      <Content className="dashboard-content">
        {!canAccessModule(activeModule) ? (
          null
        ) : activeModule === "sales-customers" ? (
          <CustomerManagement companyId={companyId} />
        ): activeModule === "sales-orders" ? (
    <SalesOrders companyId={companyId} />
        // ) : activeModule === "sales-order-items" ? (
        //   <SalesOrderItems companyId={companyId} />
        ) : activeModule === "sales-forecast" ? (
          <SalesForecasting companyId={companyId} />
        ) : activeModule === "sales-shipments" ? (
          <ShipmentManagement />
          ) : activeModule === "sales-shipment-list" ? (
  <ShipmentList companyId={companyId} />
        ) : activeModule === "sales-tracking" ? (
          <ShipmentTracking />
        )  : activeModule === "warehouses" ? (
    <WarehouseManagement  companyId={companyId} />
        ) : activeModule === "sales-analytics" ? (
          <ShipmentAnalytics companyId={companyId} />
                ) : activeModule === "sales-ai" ? (
          <ShipmentAIPrediction />
        ) : activeModule === "purchase" ? (
          <PurchaseManagement companyId={companyId} />
        ) : activeModule === "sales-dashboard" ? (
          <SalesDashboard companyId={companyId} />
        ): activeModule === "products" ? (
    <ProductManagement companyId={companyId} />
        ) : activeModule === "inventory-dashboard" ? (
          <InventoryDashboard companyId={companyId} />
          ) : activeModule === "vendors" ? (
        <VendorManagement companyId={companyId} />
        ) : activeModule === "finance" ? (
          <FinanceDashboard companyId={companyId} />
          ) : activeModule === "reports" ? (
        <ReportsDashboard companyId={companyId} />
        ) : activeModule === "settings" ? (
  <Settings
    companyId={companyId}
    companyName={companyName}
    themeMode={themeMode}
    onThemeChange={handleThemeChange}
  />
        ) : activeModule.startsWith("sales-") ? (
          <Card style={{ margin: 24 }}>
            <Title level={3}>Sales Module</Title>
            <Text type="secondary">
              This Sales section will be implemented next.
            </Text>
          </Card>
        ) : (
          <>

          <Row justify="space-between" align="middle">
            <Col>
              <Title level={3}>Financial Overview</Title>

              <Text type="secondary">
                Monitor your company's financial performance.
              </Text>
            </Col>

            <Col>
              <Button
                icon={<ReloadOutlined />}
                onClick={fetchFinancialData}
                style={{ marginLeft: 10 }}
              >
                Refresh
              </Button>
            </Col>
          </Row>

          {/* Loading */}
          {loading && (
            <div style={{ textAlign: "center", padding: 50 }}>
              <Spin size="large" description="Loading financial data..." />
            </div>
          )}

          {/* Error */}
          {error && (
            <Alert
              title="Dashboard Error"
              description={error}
              type="error"
              showIcon
              style={{ marginTop: 20 }}
            />
          )}

          {/* Dashboard Data */}
          {!loading && !error && summary && (
            <>

              {/* 1. KPI Cards */}
              <Row
                gutter={[16, 16]}
                className="statistics-row"
                style={{ marginTop: 25 }}
              >

                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Total Revenue"
                      value={Number(summary.total_income)}
                      precision={2}
                      prefix="₹"
                    />
                    <Tag color="success">Income</Tag>
                  </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Total Expenses"
                      value={Number(summary.total_expenses)}
                      precision={2}
                      prefix="₹"
                    />
                    <Tag color="warning">Expenses</Tag>
                  </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Net Profit"
                      value={Number(summary.net_balance)}
                      precision={2}
                      prefix="₹"
                    />
                    <Tag color="success">Net Balance</Tag>
                  </Card>
                </Col>

                <Col xs={24} sm={12} lg={6}>
                  <Card>
                    <Statistic
                      title="Profit Margin"
                      value={Number(summary.net_profit_margin)}
                      precision={2}
                      suffix="%"
                    />
                    <Tag color="processing">Profitability</Tag>
                  </Card>
                </Col>

              </Row>

              {/* 2. Monthly Income vs Expenses */}
              <Row
                gutter={[16, 16]}
                style={{ marginTop: 25 }}
              >

                <Col xs={24} lg={16}>
                  <Card title="Monthly Income vs Expenses">
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={monthlyChartData}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis dataKey="month" />

                        <YAxis />

                        <Tooltip
                          formatter={(value) =>
                            `₹${Number(value).toLocaleString("en-IN")}`
                          }
                        />

                        <Legend />

                        <Bar
                          dataKey="income"
                          name="Income"
                          fill="#1677ff"
                          radius={[5, 5, 0, 0]}
                        />

                        <Bar
                          dataKey="expenses"
                          name="Expenses"
                          fill="#faad14"
                          radius={[5, 5, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>

                {/* Expense Categories */}
                <Col xs={24} lg={8}>
                  <Card title="Expense Categories">
                    {expenseChartData.length > 0 ? (
                      <ResponsiveContainer
                        width="100%"
                        height={320}
                      >
                        <PieChart>
                          <Pie
                            data={expenseChartData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="45%"
                            outerRadius={100}
                            label
                          >
                            {expenseChartData.map(
                              (entry, index) => (
                                <Cell
                                  key={`cell-${index}`}
                                  fill={
                                    expenseColors[
                                      index % expenseColors.length
                                    ]
                                  }
                                />
                              )
                            )}
                          </Pie>

                          <Tooltip
                            formatter={(value) =>
                              `₹${Number(value).toLocaleString("en-IN")}`
                            }
                          />

                          <Legend />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div
                        style={{
                          padding: 40,
                          textAlign: "center",
                        }}
                      >
                        No expense categories available
                      </div>
                    )}
                  </Card>
                </Col>

              </Row>

              {/* 3. Monthly Profit Trend */}
              <Row
                gutter={[16, 16]}
                style={{ marginTop: 20 }}
              >
                <Col xs={24}>
                  <Card title="Monthly Profit Trend">
                    <ResponsiveContainer width="100%" height={320}>
                      <LineChart data={profitChartData}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis dataKey="month" />

                        <YAxis />

                        <Tooltip
                          formatter={(value) =>
                            `₹${Number(value).toLocaleString("en-IN")}`
                          }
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

              {/* 4. Financial Information */}
              <Card
                className="welcome-card"
                style={{ marginTop: 20 }}
              >
                <Title level={4}>Financial Dashboard</Title>

                <Text>
                  Company ID: {financialData.company_id}
                </Text>

                <br />

                <Text>
                  Selected Year: {financialData.year}
                </Text>

                <br />

                <Text>
                  Highest Expense Category:{" "}
                  {financialData.highest_expense_category
                    ? financialData.highest_expense_category.category_name
                    : "No expenses recorded"}
                </Text>
              </Card>

            </>
          )}
          
          <Card
            title="AI-Powered Financial Insights"
            style={{ marginTop: 20 }}
          >
            {aiLoading && (
              <div style={{ textAlign: "center", padding: 30 }}>
                <Spin description="Loading financial insights..." />
              </div>
            )}

            {aiError && (
              <Alert
                title="AI Insights Error"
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
                        value={aiInsights.financial_data.total_income}
                        prefix="₹"
                        precision={2}
                      />
                    </Card>
                  </Col>

                  <Col xs={24} sm={12} lg={6}>
                    <Card>
                      <Statistic
                        title="Total Expenses"
                        value={aiInsights.financial_data.total_expenses}
                        prefix="₹"
                        precision={2}
                      />
                    </Card>
                  </Col>

                  <Col xs={24} sm={12} lg={6}>
                    <Card>
                      <Statistic
                        title="Net Profit"
                        value={aiInsights.financial_data.net_profit}
                        prefix="₹"
                        precision={2}
                      />
                    </Card>
                  </Col>

                  <Col xs={24} sm={12} lg={6}>
                    <Card>
                      <Statistic
                        title="Profit Margin"
                        value={aiInsights.financial_data.net_profit_margin}
                        suffix="%"
                        precision={2}
                      />
                    </Card>
                  </Col>
                </Row>

                <Title level={5} style={{ marginTop: 25 }}>
                  Financial Records
                </Title>

                <Row gutter={16}>
                  <Col span={12}>
                    <Tag color="success">
                      Income Records: {aiInsights.financial_data.income_records}
                    </Tag>
                  </Col>

                  <Col span={12}>
                    <Tag color="warning">
                      Expense Records: {aiInsights.financial_data.expense_records}
                    </Tag>
                  </Col>
                </Row>
              </>
            )}

            {!aiLoading && !aiError && !aiInsights && (
              <Alert
                title="No AI insights available"
                type="info"
                showIcon
              />
            )}
          </Card>
          <FinancialChat
    companyId={companyId}
    selectedYear={year}
/>

          {/* Document-based RAG assistant */}
          <DocumentUpload />
          <RAGChat />

          {/* No Data */}
          {!loading && !error && !summary && (
            <Alert
              title="No Financial Data"
              description="The API returned no financial summary for this company and year."
              type="info"
              showIcon
              style={{ marginTop: 20 }}
            />
          )}
          </>
)}
        </Content>
      </Layout>
    </Layout>
    </AntdApp>
    </ConfigProvider>
  );
}

export default App;
