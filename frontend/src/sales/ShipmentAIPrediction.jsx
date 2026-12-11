
import React, { useState } from "react";

import {
  Alert,
  Button,
  Card,
  Col,
  InputNumber,
  Row,
  Spin,
  Statistic,
  Tag,
  Typography,
  Progress,
  Divider,
  Space,
  Descriptions,
  Empty,
  message,
} from "antd";

import {
  RobotOutlined,
  ThunderboltOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ReloadOutlined,
  ExperimentOutlined,
  TruckOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";

import api from "../services/api";

const { Title, Text } = Typography;

function ShipmentAIPrediction() {
  const [shipmentId, setShipmentId] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);

  // ---------------------------------------------
  // GENERATE SHIPMENT PREDICTION
  // ---------------------------------------------

  const predictDelay = async () => {
    if (!shipmentId || shipmentId < 1) {
      message.warning("Please enter a valid shipment ID.");
      return;
    }

    setLoading(true);
    setPrediction(null);

    try {
      const response = await api.get(
        `/shipments/${shipmentId}/delay-prediction/`
      );

      setPrediction(response.data);

      message.success("Shipment prediction generated successfully.");

    } catch (error) {
      console.error(
        "Shipment AI prediction error:",
        error.response?.data || error
      );

      message.error(
        error.response?.data?.detail ||
        error.response?.data?.error ||
        "Unable to generate shipment prediction."
      );

    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------
  // EXTRACT PREDICTION DATA
  // ---------------------------------------------

  const aiResult = prediction?.ai_prediction;

  const isDelayed = aiResult?.is_delayed === 1 ||
                    aiResult?.is_delayed === true;

  const delayProbability = Number(
    aiResult?.delay_probability
  );

  const validProbability = Number.isFinite(delayProbability)
    ? Math.min(100, Math.max(0, delayProbability))
    : 0;

  const predictionStatus = aiResult?.prediction || "Unknown";

  const statusColor = isDelayed ? "error" : "success";

  // ---------------------------------------------
  // UI
  // ---------------------------------------------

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
            <RobotOutlined /> Shipment AI Prediction
          </Title>

          <Text type="secondary">
            Predict shipment delivery delays using machine learning.
          </Text>
        </Col>

        <Col>
          <Tag color="processing">
            <ExperimentOutlined /> AI Powered
          </Tag>
        </Col>
      </Row>

      {/* SHIPMENT INPUT */}

      <Card
        title={
          <Space>
            <TruckOutlined />
            Generate Delivery Prediction
          </Space>
        }
        style={{ marginBottom: 24 }}
      >
        <Row gutter={[16, 16]} align="bottom">

          <Col xs={24} md={12}>
            <Text strong>Shipment ID</Text>

            <InputNumber
              min={1}
              precision={0}
              style={{ width: "100%", marginTop: 8 }}
              size="large"
              placeholder="Enter shipment ID"
              value={shipmentId}
              onChange={setShipmentId}
            />
          </Col>

          <Col xs={24} md={12}>
            <Button
              type="primary"
              size="large"
              icon={<ThunderboltOutlined />}
              loading={loading}
              onClick={predictDelay}
              block
            >
              Predict Delivery Delay
            </Button>
          </Col>

        </Row>
      </Card>

      {/* LOADING */}

      {loading && (
        <Card style={{ textAlign: "center", marginBottom: 24 }}>
          <Spin size="large" />

          <div style={{ marginTop: 16 }}>
            <Text type="secondary">
              AI model is analyzing shipment information...
            </Text>
          </div>
        </Card>
      )}

      {/* EMPTY STATE */}

      {!loading && !prediction && (
        <Card>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Enter a shipment ID to generate an AI delivery prediction."
          />
        </Card>
      )}

      {/* PREDICTION RESULTS */}

      {!loading && prediction && aiResult && (
        <>

          {/* SHIPMENT DETAILS */}

          <Card
            title="Shipment Information"
            style={{ marginBottom: 24 }}
          >
            <Descriptions bordered column={{ xs: 1, sm: 2, md: 2 }}>
              <Descriptions.Item label="Shipment ID">
                <Text strong>
                  {prediction.shipment_id}
                </Text>
              </Descriptions.Item>

              <Descriptions.Item label="Tracking Number">
                <Text strong copyable>
                  {prediction.tracking_number || "-"}
                </Text>
              </Descriptions.Item>

              <Descriptions.Item label="Prediction Model">
                <Tag color="blue">
                  {aiResult.model_type || "Unknown"}
                </Tag>
              </Descriptions.Item>

              <Descriptions.Item label="Prediction Status">
                <Tag
                  color={statusColor}
                  icon={
                    isDelayed
                      ? <WarningOutlined />
                      : <CheckCircleOutlined />
                  }
                >
                  {predictionStatus}
                </Tag>
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* KPI CARDS */}

          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>

            <Col xs={24} md={12}>
              <Card>
                <Statistic
                  title="Delay Probability"
                  value={validProbability}
                  precision={2}
                  suffix="%"
                  prefix={<WarningOutlined />}
                  valueStyle={{
                    color: isDelayed ? "#cf1322" : "#1677ff",
                  }}
                />

                <Progress
                  percent={validProbability}
                  status={isDelayed ? "exception" : "normal"}
                  showInfo={false}
                  style={{ marginTop: 16 }}
                />

                <Text type="secondary">
                  Model-estimated probability of delay
                </Text>
              </Card>
            </Col>

            <Col xs={24} md={12}>
              <Card>
                <Statistic
                  title="Delivery Prediction"
                  value={predictionStatus}
                  prefix={
                    isDelayed
                      ? <WarningOutlined />
                      : <CheckCircleOutlined />
                  }
                  valueStyle={{
                    color: isDelayed ? "#cf1322" : "#389e0d",
                    fontSize: 26,
                  }}
                />

                <div style={{ marginTop: 16 }}>
                  {isDelayed ? (
                    <Tag color="error">Potential Delay</Tag>
                  ) : (
                    <Tag color="success">Predicted On Time</Tag>
                  )}
                </div>
              </Card>
            </Col>

          </Row>

          {/* AI RESULT */}

          <Card
            title={
              <Space>
                <SafetyCertificateOutlined />
                AI Prediction Analysis
              </Space>
            }
            style={{ marginBottom: 24 }}
          >
            <Alert
              type={isDelayed ? "warning" : "success"}
              showIcon
              message={
                isDelayed
                  ? "Potential delivery delay detected"
                  : "Shipment predicted to arrive on time"
              }
              description={
                isDelayed
                  ? "The model predicts a potential delivery delay. Consider reviewing shipment progress."
                  : "The model currently predicts an on-time delivery. Continue monitoring shipment progress."
              }
            />

            <Divider />

            <Title level={5}>Prediction Summary</Title>

            <Descriptions column={1}>
              <Descriptions.Item label="Predicted Outcome">
                {predictionStatus}
              </Descriptions.Item>

              <Descriptions.Item label="Delay Classification">
                {isDelayed ? "Delayed" : "Not delayed"}
              </Descriptions.Item>

              <Descriptions.Item label="Delay Probability">
                {validProbability.toFixed(2)}%
              </Descriptions.Item>

              <Descriptions.Item label="Machine Learning Model">
                {aiResult.model_type || "-"}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* MODEL WARNING */}

          {aiResult.data_warning && (
            <Alert
              type="warning"
              showIcon
              message="AI Model Limitation"
              description={aiResult.data_warning}
              style={{ marginBottom: 24 }}
            />
          )}

          {/* ACTIONS */}

          <Row justify="end">
            <Button
              icon={<ReloadOutlined />}
              onClick={predictDelay}
              loading={loading}
            >
              Re-run Prediction
            </Button>
          </Row>

        </>
      )}

      {!loading && prediction && !aiResult && (
        <Alert
          type="warning"
          showIcon
          message="Unexpected API response"
          description="The API response did not contain the expected ai_prediction object."
        />
      )}

    </div>
  );
}

export default ShipmentAIPrediction;
