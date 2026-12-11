
import { useState } from "react";
import { Form, Input, Button, Card, Typography, message } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import api from "../services/api";

const { Title, Text } = Typography;

function EmployeeLogin({ onLoginSuccess, compact = false }) {
  const [loading, setLoading] = useState(false);

  const handleLogin = async (values) => {
    try {
      setLoading(true);

      const response = await api.post("/token/", {
        username: values.username,
        password: values.password,
      });

      localStorage.setItem("access_token", response.data.access);
      localStorage.setItem("refresh_token", response.data.refresh);

      api.defaults.headers.common.Authorization =
        `Bearer ${response.data.access}`;

      const userResponse = await api.get("/users/me/");

      if (userResponse.data.role !== "EMPLOYEE") {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        delete api.defaults.headers.common.Authorization;

        message.error("This login is only for employees.");
        return;
      }

      message.success("Employee login successful!");
      onLoginSuccess?.(userResponse.data);
    } catch (error) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");

      message.error(
        error.response?.data?.detail ||
        error.response?.data?.error ||
        "Invalid username or password."
      );
    } finally {
      setLoading(false);
    }
  };
  const form = (
    <Form
      layout="vertical"
      onFinish={handleLogin}
      style={{ marginTop: compact ? 0 : 25 }}
    >
      <Form.Item
        name="username"
        rules={[{ required: true, message: "Enter username" }]}
      >
        <Input
          prefix={<UserOutlined />}
          placeholder="Username"
          size="large"
        />
      </Form.Item>

      <Form.Item
        name="password"
        rules={[{ required: true, message: "Enter password" }]}
      >
        <Input.Password
          prefix={<LockOutlined />}
          placeholder="Password"
          size="large"
        />
      </Form.Item>

      <Button
        type="primary"
        htmlType="submit"
        block
        size="large"
        loading={loading}
      >
        Login
      </Button>
    </Form>
  );

  if (compact) {
    return form;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f0f2f5",
      }}
    >
      <Card style={{ width: 380, borderRadius: 12 }}>
        <Title level={3} style={{ textAlign: "center" }}>
          Employee Login
        </Title>
        <Text type="secondary">
          Sign in using your IntelliERP employee credentials.
        </Text>
        {form}
      </Card>
    </div>
  );
}

export default EmployeeLogin;
