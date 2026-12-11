
import { useState } from "react";

import {
  Card,
  Input,
  Button,
  Typography,
  Space,
  Spin,
  Alert,
  Tag,
} from "antd";

import {
  SendOutlined,
  RobotOutlined,
  UserOutlined,
} from "@ant-design/icons";

import api from "../services/api";

const { Text, Title } = Typography;
const { TextArea } = Input;

function FinancialChat({ companyId = 1, selectedYear = 2026 }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);


  const suggestions = [
    "How can I improve my profit margin?",
    "Why are my expenses high?",
    "How can I reduce expenses by 15%?",
    "Explain my financial performance.",
  ];

  const sendMessage = async (text) => {
    const userQuestion = text.trim();

    if (!userQuestion || loading) return;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userQuestion,
      },
    ]);

    setQuestion("");
    setError(null);
    setLoading(true);

    try {
      const response = await api.post("/financial-chat/", {
            company_id: companyId,
            year: selectedYear,
            question: userQuestion,
        });

      const data = response.data;

      // Read the answer from common API response formats.
      const answer =
        data.answer ||
        data.response ||
        data.message ||
        data.reply ||
        data.ai_response ||
        data.data?.answer ||
        data.data?.response;

      if (!answer) {
        console.error("Unexpected chatbot response:", data);
        throw new Error(
          "The API response does not contain a recognized answer field."
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            typeof answer === "string"
              ? answer
              : JSON.stringify(answer, null, 2),
        },
      ]);

    } catch (err) {
      console.error("Financial Chat Error:", err);
      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.message ||
        "Unable to get an AI response."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      title={
        <Space>
          <RobotOutlined />
          AI Financial Assistant
          <Tag color="purple">Llama AI</Tag>
        </Space>
      }
      style={{ marginTop: 24 }}
    >
      <div
        style={{
          minHeight: 250,
          maxHeight: 400,
          overflowY: "auto",
          padding: 12,
          background: "#f5f7fa",
          borderRadius: 8,
          marginBottom: 16,
        }}
      >
        {messages.length === 0 && (
          <div style={{ textAlign: "center", padding: 30 }}>
            <RobotOutlined
              style={{ fontSize: 35, color: "#722ed1" }}
            />

            <Title level={5}>
              Welcome to IntelliERP AI
            </Title>

            <Text type="secondary">
              Ask me questions about your company's financial performance.
            </Text>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            style={{
              display: "flex",
              justifyContent:
                message.role === "user"
                  ? "flex-end"
                  : "flex-start",
              marginBottom: 14,
            }}
          >
            <div
              style={{
                maxWidth: "80%",
                padding: 12,
                borderRadius: 10,
                background:
                  message.role === "user"
                    ? "#1677ff"
                    : "#ffffff",
                color:
                  message.role === "user"
                    ? "#ffffff"
                    : "#262626",
              }}
            >
              <Space align="start">
                {message.role === "assistant" ? (
                  <RobotOutlined />
                ) : (
                  <UserOutlined />
                )}

                <Text
                  style={{
                    color:
                      message.role === "user"
                        ? "#ffffff"
                        : "#262626",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {message.content}
                </Text>
              </Space>
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ padding: 12 }}>
            <Spin size="small" />
            <Text type="secondary" style={{ marginLeft: 10 }}>
              AI is preparing your answer...
            </Text>
          </div>
        )}
      </div>

      {error && (
        <Alert
          title="Chatbot Error"
          description={error}
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Text strong>Suggested questions</Text>

      <div style={{ marginTop: 10, marginBottom: 16 }}>
        <Space wrap>
          {suggestions.map((item, index) => (
            <Button
              key={index}
              size="small"
              onClick={() => sendMessage(item)}
              disabled={loading}
            >
              {item}
            </Button>
          ))}
        </Space>
      </div>

      <Space.Compact style={{ width: "100%" }}>
        <TextArea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about revenue, expenses or profitability..."
          autoSize={{ minRows: 1, maxRows: 3 }}
          onPressEnter={(e) => {
            if (!e.shiftKey) {
              e.preventDefault();
              sendMessage(question);
            }
          }}
          disabled={loading}
        />

        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={() => sendMessage(question)}
          loading={loading}
          disabled={!question.trim()}
        >
          Send
        </Button>
      </Space.Compact>
    </Card>
  );
}

export default FinancialChat;
