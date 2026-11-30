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
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>();
  const [statusFilter, setStatusFilter] = useState<string>();
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  });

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
    // TODO: Open edit modal or navigate to edit page
    console.log('Edit template:', template);
  };

  const handleCreate = () => {
    // TODO: Open create modal or navigate to create page
    console.log('Create new template');
  };

  return (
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
  );
};

export default WhatsAppTemplateList;
