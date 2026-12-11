import { useState } from "react";
import {
  Alert,
  Button,
  Card,
  Input,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import { RobotOutlined, SendOutlined, FileTextOutlined } from "@ant-design/icons";
import api from "../services/api";

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

function RAGChat() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendQuestion = async () => {
    const currentQuestion = question.trim();

    if (!currentQuestion || loading) {
      return;
    }

    setMessages((previous) => [
      ...previous,
      { id: `${Date.now()}-user`, role: "user", content: currentQuestion },
    ]);
    setQuestion("");
    setError("");
    setLoading(true);

    try {
      // Reuse the existing Axios client so its base URL and auth interceptors apply.
      const response = await api.post("/documents/chat/", {
        question: currentQuestion,
      });

      const data = response.data || {};

      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: data.answer || "The assistant returned an empty answer.",
          sources: Array.isArray(data.sources) ? data.sources : [],
        },
      ]);
    } catch (requestError) {
      const responseData = requestError.response?.data;
      const detail =
        responseData?.error ||
        responseData?.detail ||
        requestError.message ||
        "Unable to contact the document assistant.";

      setError(detail);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendQuestion();
    }
  };

  return (
    <Card
      title={
        <Space>
          <RobotOutlined />
          <span>IntelliERP Document Assistant</span>
          <Tag color="blue">RAG</Tag>
        </Space>
      }
      style={{ marginTop: 20 }}
    >
      <Paragraph type="secondary">
        Ask questions about information contained in your uploaded documents.
      </Paragraph>

      <div
        style={{
          minHeight: 180,
          maxHeight: 420,
          overflowY: "auto",
          padding: 12,
          marginBottom: 16,
          border: "1px solid #f0f0f0",
          borderRadius: 8,
          background: "#fafafa",
        }}
      >
        {messages.length === 0 && (
          <div style={{ padding: "28px 8px", textAlign: "center" }}>
            <RobotOutlined style={{ fontSize: 28, color: "#1677ff" }} />
            <Paragraph style={{ marginTop: 12, marginBottom: 4 }}>
              Ask your first question
            </Paragraph>
            <Text type="secondary">
              For example: “What was the total revenue in 2026?”
            </Text>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            style={{ display: "block", padding: "8px 0" }}
          >
              <div
                style={{
                  marginLeft: message.role === "user" ? "auto" : 0,
                  maxWidth: "90%",
                  padding: 12,
                  borderRadius: 8,
                  background:
                    message.role === "user" ? "#e6f4ff" : "#ffffff",
                  border: "1px solid #f0f0f0",
                }}
              >
                <Text strong>
                  {message.role === "user" ? "You" : "IntelliERP AI"}
                </Text>
                <Paragraph style={{ margin: "6px 0 0", whiteSpace: "pre-wrap" }}>
                  {message.content}
                </Paragraph>

                {message.sources?.length > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <Text type="secondary" strong>
                      Sources
                    </Text>
                    <div style={{ marginTop: 6 }}>
                      {message.sources.map((source, index) => (
                        <Tag
                          key={`${source.document_id}-${index}`}
                          icon={<FileTextOutlined />}
                          color="blue"
                          style={{ marginBottom: 4 }}
                        >
                          {source.document_name}
                        </Tag>
                      ))}
                    </div>
                  </div>
                )}
              </div>
          </div>
        ))}

        {loading && (
          <Space style={{ padding: "8px 0" }}>
            <Spin size="small" />
            <Text type="secondary">Searching documents and generating an answer...</Text>
          </Space>
        )}
      </div>

      {error && (
        <Alert
          type="error"
          showIcon
          title="Unable to get an answer"
          description={error}
          style={{ marginBottom: 12 }}
        />
      )}

      <Space.Compact style={{ width: "100%" }}>
        <TextArea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your uploaded financial documents..."
          autoSize={{ minRows: 1, maxRows: 4 }}
          disabled={loading}
          aria-label="Ask a question about uploaded documents"
        />
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={sendQuestion}
          loading={loading}
          disabled={!question.trim() || loading}
        >
          Send
        </Button>
      </Space.Compact>

      <Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 12 }}>
        Press Enter to send. Use Shift + Enter for a new line.
      </Text>
    </Card>
  );
}

export default RAGChat;
