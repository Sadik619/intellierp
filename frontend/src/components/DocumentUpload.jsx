import { useState } from "react";
import {
  App as AntdApp,
  Alert,
  Button,
  Card,
  Input,
  Space,
  Typography,
  Upload,
} from "antd";
import { InboxOutlined, FilePdfOutlined, UploadOutlined } from "@ant-design/icons";
import api from "../services/api";

const { Dragger } = Upload;
const { Text } = Typography;

function DocumentUpload() {
  const { message } = AntdApp.useApp();
  const [documentName, setDocumentName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const uploadProps = {
    accept: ".pdf,application/pdf",
    maxCount: 1,
    multiple: false,
    beforeUpload: (file) => {
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        message.error("Please select a PDF file.");
        return Upload.LIST_IGNORE;
      }

      setSelectedFile(file);
      if (!documentName.trim()) {
        setDocumentName(file.name.replace(/\.pdf$/i, ""));
      }
      setResult(null);
      setError("");
      return false; // Prevent Ant Design from uploading automatically.
    },
    onRemove: () => {
      setSelectedFile(null);
    },
    fileList: selectedFile
      ? [
          {
            uid: selectedFile.uid || selectedFile.name,
            name: selectedFile.name,
            status: "done",
            originFileObj: selectedFile,
          },
        ]
      : [],
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      message.warning("Please choose a PDF file first.");
      return;
    }

    if (!documentName.trim()) {
      message.warning("Please enter a document name.");
      return;
    }

    const formData = new FormData();
    formData.append("name", documentName.trim());
    formData.append("file", selectedFile);

    try {
      setUploading(true);
      setError("");
      setResult(null);

      const response = await api.post("/documents/upload/", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setResult(response.data);
      message.success("Document uploaded and processed successfully.");
      setSelectedFile(null);
      setDocumentName("");
    } catch (err) {
      const responseData = err.response?.data;
      const detail =
        responseData?.error ||
        responseData?.detail ||
        responseData?.file?.[0] ||
        responseData?.name?.[0] ||
        err.message ||
        "Unable to upload the document.";

      setError(typeof detail === "string" ? detail : JSON.stringify(detail));
      console.error("Document upload error:", responseData || err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card
      title={
        <Space>
          <FilePdfOutlined />
          Upload Financial Document
        </Space>
      }
      style={{ marginTop: 24 }}
    >
      <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
        <div>
          <Text strong>Document name</Text>
          <Input
            value={documentName}
            onChange={(event) => setDocumentName(event.target.value)}
            placeholder="Example: Financial Report 2026"
            maxLength={255}
            style={{ marginTop: 8 }}
          />
        </div>

        <Dragger {...uploadProps} style={{ padding: 12 }}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">
            Click or drag a PDF file into this area
          </p>
          <p className="ant-upload-hint">
            PDF files only. The document will be extracted, split into chunks,
            embedded, and stored for RAG search.
          </p>
        </Dragger>

        <Button
          type="primary"
          icon={<UploadOutlined />}
          onClick={handleUpload}
          loading={uploading}
          disabled={!selectedFile}
        >
          Upload and Process PDF
        </Button>

        {error && <Alert type="error" showIcon title="Upload failed" description={error} />}

        {result && (
          <Alert
            type="success"
            showIcon
            title="Document processed successfully"
            description={
              <div>
                <div>Document: {result.document_name || documentName}</div>
                <div>Chunks created: {result.total_chunks ?? "Not provided"}</div>
                <div>Status: {result.status || "Processed"}</div>
              </div>
            }
          />
        )}
      </Space>
    </Card>
  );
}

export default DocumentUpload;
