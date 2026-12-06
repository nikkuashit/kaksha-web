/**
 * WhatsApp Template List Component
 *
 * List and manage WhatsApp message templates.
 * FR115: Template message support
 */

import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Badge,
  Input,
  Select,
  Card,
  Space,
  Tooltip,
  Modal,
  Tag,
  Form,
  Switch,
  message as antMessage,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import { whatsappApi, WhatsAppTemplate } from '../../../services/api/whatsappApi';

const { Search } = Input;

const WhatsAppTemplateList: React.FC = () => {
  const [form] = Form.useForm();
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>();
  const [statusFilter, setStatusFilter] = useState<string>();
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WhatsAppTemplate | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, [searchText, categoryFilter, statusFilter, pagination.current]);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const response = await whatsappApi.templates.list({
        search: searchText || undefined,
        category: categoryFilter,
        status: statusFilter,
        page: pagination.current,
      });

      setTemplates(response.data.results);
      setPagination((prev) => ({
        ...prev,
        total: response.data.count,
      }));
    } catch (error) {
      console.error('Error fetching templates:', error);
      antMessage.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: string, name: string) => {
    Modal.confirm({
      title: 'Delete Template',
      icon: <ExclamationCircleOutlined />,
      content: `Are you sure you want to delete template "${name}"?`,
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        try {
          await whatsappApi.templates.delete(id);
          antMessage.success('Template deleted successfully');
          fetchTemplates();
        } catch (error) {
          console.error('Error deleting template:', error);
          antMessage.error('Failed to delete template');
        }
      },
    });
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      approved: { color: 'success', icon: <CheckCircleOutlined /> },
      pending: { color: 'processing', icon: <ExclamationCircleOutlined /> },
      rejected: { color: 'error', icon: <CloseCircleOutlined /> },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;

    return (
      <Badge
        status={config.color as any}
        text={status.charAt(0).toUpperCase() + status.slice(1)}
      />
    );
  };

  const getCategoryTag = (category: string) => {
    const categoryColors = {
      marketing: 'blue',
      utility: 'green',
      authentication: 'orange',
    };

    return (
      <Tag color={categoryColors[category as keyof typeof categoryColors] || 'default'}>
        {category.toUpperCase()}
      </Tag>
    );
  };

  const columns = [
    {
      title: 'Template Name',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (category: string) => getCategoryTag(category),
      filters: [
        { text: 'Marketing', value: 'marketing' },
        { text: 'Utility', value: 'utility' },
        { text: 'Authentication', value: 'authentication' },
      ],
    },
    {
      title: 'Language',
      dataIndex: 'language_code',
      key: 'language_code',
      width: 100,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => getStatusBadge(status),
      filters: [
        { text: 'Approved', value: 'approved' },
        { text: 'Pending', value: 'pending' },
        { text: 'Rejected', value: 'rejected' },
      ],
    },
    {
      title: 'Messages Sent',
      dataIndex: 'message_count',
      key: 'message_count',
      sorter: true,
      width: 120,
    },
    {
      title: 'Active',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (isActive: boolean) => (
        isActive ? (
          <Badge status="success" text="Active" />
        ) : (
          <Badge status="default" text="Inactive" />
        )
      ),
      width: 100,
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_: any, record: WhatsAppTemplate) => (
        <Space>
          <Tooltip title="Edit">
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
          </Tooltip>
          <Tooltip title="Delete">
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDelete(record.id, record.name)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  const handleEdit = (template: WhatsAppTemplate) => {
    setEditingTemplate(template);
    form.setFieldsValue({
      ...template,
    });
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setEditingTemplate(null);
    form.resetFields();
    form.setFieldsValue({
      language_code: 'en_US',
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);

      if (editingTemplate) {
        await whatsappApi.templates.update(editingTemplate.id, values);
        antMessage.success('Template updated successfully');
      } else {
        await whatsappApi.templates.create(values);
        antMessage.success('Template created successfully');
      }

      setIsModalOpen(false);
      fetchTemplates();
    } catch (error) {
      console.error('Error saving template:', error);
      antMessage.error('Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card
        title="WhatsApp Message Templates"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleCreate}
          >
            New Template
          </Button>
        }
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          {/* Filters */}
          <Space>
            <Search
              placeholder="Search templates"
              allowClear
              style={{ width: 300 }}
              onSearch={setSearchText}
              onChange={(e) => !e.target.value && setSearchText('')}
            />
            <Select
              placeholder="Category"
              style={{ width: 150 }}
              allowClear
              onChange={setCategoryFilter}
            >
              <Select.Option value="marketing">Marketing</Select.Option>
              <Select.Option value="utility">Utility</Select.Option>
              <Select.Option value="authentication">Authentication</Select.Option>
            </Select>
            <Select
              placeholder="Status"
              style={{ width: 150 }}
              allowClear
              onChange={setStatusFilter}
            >
              <Select.Option value="approved">Approved</Select.Option>
              <Select.Option value="pending">Pending</Select.Option>
              <Select.Option value="rejected">Rejected</Select.Option>
            </Select>
          </Space>

          {/* Table */}
          <Table
            dataSource={templates}
            columns={columns}
            rowKey="id"
            loading={loading}
            pagination={pagination}
            onChange={(newPagination) => {
              setPagination((prev) => ({
                ...prev,
                current: newPagination.current || 1,
                pageSize: newPagination.pageSize || 20,
              }));
            }}
            expandable={{
              expandedRowRender: (record) => (
                <div style={{ padding: '16px 0' }}>
                  <p><strong>Body:</strong> {record.body}</p>
                  {record.header && <p><strong>Header:</strong> {record.header}</p>}
                  {record.footer && <p><strong>Footer:</strong> {record.footer}</p>}
                  {record.variables && record.variables.length > 0 && (
                    <p>
                      <strong>Variables:</strong>{' '}
                      {record.variables.map((v, i) => (
                        <Tag key={i}>{`{{${i + 1}}} = ${v}`}</Tag>
                      ))}
                    </p>
                  )}
                  {record.description && <p><strong>Description:</strong> {record.description}</p>}
                </div>
              ),
            }}
          />
        </Space>
      </Card>

      <Modal
        title={editingTemplate ? 'Edit Template' : 'New Template'}
        open={isModalOpen}
        onOk={handleModalOk}
        onCancel={() => setIsModalOpen(false)}
        confirmLoading={saving}
        width={700}
        okText={editingTemplate ? 'Update' : 'Create'}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ language_code: 'en_US', is_active: true }}
        >
          <Space style={{ width: '100%' }} direction="vertical">
            <Form.Item
              name="name"
              label="Template Name"
              rules={[{ required: true, message: 'Please enter template name' }]}
              extra="Unique name used by WhatsApp API (e.g. admission_alert)"
            >
              <Input placeholder="e.g. admission_alert" />
            </Form.Item>

            <Space style={{ width: '100%', display: 'flex' }} align="start">
              <Form.Item
                name="category"
                label="Category"
                rules={[{ required: true, message: 'Please select category' }]}
                style={{ flex: 1 }}
              >
                <Select placeholder="Select category">
                  <Select.Option value="marketing">Marketing</Select.Option>
                  <Select.Option value="utility">Utility</Select.Option>
                  <Select.Option value="authentication">Authentication</Select.Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="language_code"
                label="Language Code"
                rules={[{ required: true, message: 'Please enter language code' }]}
                style={{ flex: 1 }}
              >
                <Input placeholder="e.g. en_US" />
              </Form.Item>

              <Form.Item
                name="is_active"
                label="Active"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Space>

            <Form.Item
              name="header"
              label="Header (Optional)"
            >
              <Input placeholder="Text header" />
            </Form.Item>

            <Form.Item
              name="body"
              label="Body Text"
              rules={[{ required: true, message: 'Please enter body text' }]}
              extra="Use {{1}}, {{2}} for variables"
            >
              <Input.TextArea rows={4} placeholder="e.g. Hello {{1}}, your child is present today." />
            </Form.Item>

            <Form.Item
              name="footer"
              label="Footer (Optional)"
            >
              <Input placeholder="Footer text" />
            </Form.Item>

            <Form.Item
              name="description"
              label="Internal Description"
            >
              <Input.TextArea placeholder="Internal notes about this template" />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </>
  );
};

export default WhatsAppTemplateList;
