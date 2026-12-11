
import React from "react";
import {
  Card,
  Col,
  Row,
  Switch,
  Typography,
  Tag,
  Descriptions,
  Divider,
  Alert,
} from "antd";

import {
  SettingOutlined,
  BulbOutlined,
  UserOutlined,
  SafetyCertificateOutlined,
  BankOutlined,
} from "@ant-design/icons";

const { Title, Text } = Typography;

function Settings({
  companyId,
  companyName,
  themeMode,
  onThemeChange,
}) {
  const isDarkMode = themeMode === "dark";

  return (
    <div style={{ padding: 24 }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2}>
          <SettingOutlined /> Settings
        </Title>
        <Text type="secondary">
          Manage your IntelliERP application preferences and account settings.
        </Text>
      </div>

      {/* Appearance Settings */}
      <Card
        title={
          <>
            <BulbOutlined /> Appearance Settings
          </>
        }
        style={{ marginBottom: 20 }}
      >
        <Row justify="space-between" align="middle">
          <Col>
            <Text strong>Dark Mode</Text>
            <br />
            <Text type="secondary">
              Switch between light and dark application themes.
            </Text>
          </Col>

          <Col>
            <Switch
              checked={isDarkMode}
              checkedChildren="Dark"
              unCheckedChildren="Light"
              onChange={onThemeChange}
            />
          </Col>
        </Row>

        <Divider />

        <Row justify="space-between" align="middle">
          <Col>
            <Text strong>Current Theme</Text>
          </Col>

          <Col>
            <Tag color={isDarkMode ? "blue" : "gold"}>
              {isDarkMode ? "Dark Mode" : "Light Mode"}
            </Tag>
          </Col>
        </Row>
      </Card>

      {/* Account Information */}
      <Card
        title={
          <>
            <UserOutlined /> Account Information
          </>
        }
        style={{ marginBottom: 20 }}
      >
        <Descriptions bordered column={{ xs: 1, sm: 2 }}>
          <Descriptions.Item label="Company ID">
            {companyId ?? "-"}
          </Descriptions.Item>

          <Descriptions.Item label="Company Name">
            {companyName || "Not available"}
          </Descriptions.Item>

          <Descriptions.Item label="Application">
            IntelliERP
          </Descriptions.Item>

          <Descriptions.Item label="Authentication">
            <Tag color="green">Microsoft / JWT Authentication</Tag>
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {/* Company Settings */}
      <Card
        title={
          <>
            <BankOutlined /> Company Settings
          </>
        }
        style={{ marginBottom: 20 }}
      >
        <Alert
          type="info"
          showIcon
          message="Company configuration"
          description="Company profile, business details, and organization-level preferences can be managed here in a future update."
        />
      </Card>

      {/* Security Settings */}
      <Card
        title={
          <>
            <SafetyCertificateOutlined /> Security
          </>
        }
      >
        <Row justify="space-between" align="middle">
          <Col>
            <Text strong>Authentication</Text>
            <br />
            <Text type="secondary">
              IntelliERP uses the configured authentication system.
            </Text>
          </Col>

          <Col>
            <Tag color="success">Enabled</Tag>
          </Col>
        </Row>

        <Divider />

        <Text type="secondary">
          Password management and session controls should be connected
          to your authentication backend before enabling changes here.
        </Text>
      </Card>
    </div>
  );
}

 export default Settings;
