
import React, { useEffect, useState } from "react";
import { Button, Input, Modal, Table, Space, Popconfirm, message } from "antd";
import api from "../services/api";

const WarehouseManagement = () => {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [form, setForm] = useState({
    name: "",
    location: "",
  });

  const fetchWarehouses = async () => {
    setLoading(true);
    try {
      const response = await api.get("warehouses/");
      setWarehouses(response.data.results || response.data);
    } catch (error) {
      message.error("Unable to load warehouses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const openModal = (warehouse = null) => {
    setEditingWarehouse(warehouse);
    setForm({
      name: warehouse?.name || "",
      location: warehouse?.location || "",
    });
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.location.trim()) {
      message.warning("Please enter warehouse name and location");
      return;
    }

    try {
      if (editingWarehouse) {
        await api.patch(
          `warehouses/${editingWarehouse.id}/`,
          form
        );
        message.success("Warehouse updated");
      } else {
        await api.post("warehouses/", form);
        message.success("Warehouse created");
      }

      setOpen(false);
      fetchWarehouses();
    } catch (error) {
      message.error(
        error.response?.data?.detail || "Unable to save warehouse"
      );
    }
  };

  const deleteWarehouse = async (id) => {
    try {
      await api.delete(`warehouses/${id}/`);
      message.success("Warehouse deleted");
      fetchWarehouses();
    } catch (error) {
      message.error("Unable to delete warehouse");
    }
  };

  const columns = [
    {
      title: "Warehouse Name",
      dataIndex: "name",
    },
    {
      title: "Location",
      dataIndex: "location",
    },
    {
      title: "Actions",
      render: (_, record) => (
        <Space>
          <Button onClick={() => openModal(record)}>
            Edit
          </Button>
          <Popconfirm
            title="Delete this warehouse?"
            onConfirm={() => deleteWarehouse(record.id)}
          >
            <Button danger>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <h2>Warehouse Management</h2>

      <Button
        type="primary"
        onClick={() => openModal()}
        style={{ marginBottom: 16 }}
      >
        + Add Warehouse
      </Button>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={warehouses}
        loading={loading}
      />

      <Modal
        title={editingWarehouse ? "Edit Warehouse" : "Add Warehouse"}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={handleSubmit}
        okText="Save"
      >
        <Input
          placeholder="Warehouse Name"
          value={form.name}
          onChange={(e) =>
            setForm({ ...form, name: e.target.value })
          }
          style={{ marginBottom: 12 }}
        />

        <Input
          placeholder="Location"
          value={form.location}
          onChange={(e) =>
            setForm({ ...form, location: e.target.value })
          }
        />
      </Modal>
    </div>
  );
};

export default WarehouseManagement;
