/**
 * WhatsApp Message Log Component
 *
 * View delivery status and message history.
 * FR117: Delivery status tracking
 */

import React, { useState, useEffect } from 'react';
import {
  Card,
  Table,
  Badge,
  Tag,
  Space,
  Input,
  Select,
  DatePicker,
  Button,
  Tooltip,
  Modal,
  Descriptions,
  Statistic,
  Row,
  Col,
  message as antMessage,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  SyncOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { whatsappApi, WhatsAppMessage, WhatsAppStats } from '../../../services/api/whatsappApi';

const { Search } = Input;
const { RangePicker } = DatePicker;

const WhatsAppMessageLog: React.FC = () => {
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<WhatsAppStats | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<WhatsAppMessage | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>();
  const [messageTypeFilter, setMessageTypeFilter] = useState<string>();
  const [dateRange, setDateRange] = useState<[string, string] | null>(null);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  });

  useEffect(() => {
    fetchMessages();
    fetchStats();
  }, [searchText, statusFilter, messageTypeFilter, dateRange, pagination.current]);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const response = await whatsappApi.messages.list({
        search: searchText || undefined,
        status: statusFilter,
        message_type: messageTypeFilter,
        from_date: dateRange?.[0],
        to_date: dateRange?.[1],
        page: pagination.current,
      });

      setMessages(response.data.results);
      setPagination((prev) => ({
        ...prev,
        total: response.data.count,
      }));
    } catch (error) {
      console.error('Error fetching messages:', error);
      antMessage.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await whatsappApi.messages.getStats();
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const getStatusBadge = (status: string, record: WhatsAppMessage) => {
    const statusConfig: Record<string, any> = {
      sent: { status: 'processing', icon: <SyncOutlined spin />, text: 'Sent' },
      delivered: { status: 'success', icon: <CheckCircleOutlined />, text: 'Delivered' },
      read: { status: 'success', icon: <CheckCircleOutlined />, text: 'Read' },
      failed: { status: 'error', icon: <CloseCircleOutlined />, text: 'Failed' },
      pending: { status: 'default', icon: <ClockCircleOutlined />, text: 'Pending' },
    };

    const config = statusConfig[status] || statusConfig.pending;

    return (
      <Tooltip title={record.error_message || ''}>
        <Badge status={config.status} text={config.text} />
      </Tooltip>
    );
  };

  const getMessageTypeTag = (type: string) => {
    const typeColors: Record<string, string> = {
      template: 'blue',
      text: 'default',
      image: 'green',
      video: 'purple',
      document: 'orange',
      audio: 'cyan',
    };

    return <Tag color={typeColors[type] || 'default'}>{type.toUpperCase()}</Tag>;
  };

  const columns: ColumnsType<WhatsAppMessage> = [
    {
      title: 'Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 180,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
      sorter: true,
    },
    {
      title: 'Recipient',
      key: 'recipient',
      render: (_, record) => (
        <div>
          <div>{record.recipient_name || 'N/A'}</div>
          <div style={{ fontSize: '12px', color: '#999' }}>{record.recipient_phone}</div>
        </div>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'message_type',
      key: 'message_type',
      render: (type: string) => getMessageTypeTag(type),
      filters: [
        { text: 'Template', value: 'template' },
        { text: 'Image', value: 'image' },
        { text: 'Video', value: 'video' },
        { text: 'Document', value: 'document' },
        { text: 'Audio', value: 'audio' },
      ],
      width: 120,
    },
    {
      title: 'Template',
      dataIndex: 'template_name',
      key: 'template_name',
      render: (name: string) => name || '-',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string, record) => getStatusBadge(status, record),
      filters: [
        { text: 'Pending', value: 'pending' },
        { text: 'Sent', value: 'sent' },
        { text: 'Delivered', value: 'delivered' },
        { text: 'Read', value: 'read' },
        { text: 'Failed', value: 'failed' },
      ],
      width: 120,
    },
    {
      title: 'Event Type',
      dataIndex: 'event_type',
      key: 'event_type',
      render: (eventType: string) => eventType ? <Tag>{eventType}</Tag> : '-',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 80,
      render: (_, record) => (
        <Tooltip title="View Details">
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => showDetails(record)}
          />
        </Tooltip>
      ),
    },
  ];

  const showDetails = (message: WhatsAppMessage) => {
    setSelectedMessage(message);
    setDetailModalVisible(true);
  };

  const handleDateRangeChange = (dates: any) => {
    if (dates && dates[0] && dates[1]) {
      setDateRange([
        dates[0].format('YYYY-MM-DD'),
        dates[1].format('YYYY-MM-DD'),
      ]);
    } else {
      setDateRange(null);
    }
  };

  return (
    <div>
      {/* Statistics Cards */}
      {stats && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Card>
              <Statistic
                title="Total Messages"
                value={stats.total_messages}
                prefix={<SyncOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="Today"
                value={stats.today}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="This Week"
                value={stats.this_week}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card>
              <Statistic
                title="Delivery Rate"
                value={stats.delivery_rate}
                suffix="%"
                valueStyle={{ color: stats.delivery_rate > 90 ? '#3f8600' : '#cf1322' }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Main Table */}
      <Card
        title="WhatsApp Message Log"
        extra={
          <Button icon={<ReloadOutlined />} onClick={fetchMessages}>
            Refresh
          </Button>
        }
      >
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          {/* Filters */}
          <Space wrap>
            <Search
              placeholder="Search phone or name"
              allowClear
              style={{ width: 250 }}
              onSearch={setSearchText}
              onChange={(e) => !e.target.value && setSearchText('')}
            />
            <Select
              placeholder="Status"
              style={{ width: 150 }}
              allowClear
              onChange={setStatusFilter}
            >
              <Select.Option value="pending">Pending</Select.Option>
              <Select.Option value="sent">Sent</Select.Option>
              <Select.Option value="delivered">Delivered</Select.Option>
              <Select.Option value="read">Read</Select.Option>
              <Select.Option value="failed">Failed</Select.Option>
            </Select>
            <Select
              placeholder="Message Type"
              style={{ width: 150 }}
              allowClear
              onChange={setMessageTypeFilter}
            >
              <Select.Option value="template">Template</Select.Option>
              <Select.Option value="image">Image</Select.Option>
              <Select.Option value="video">Video</Select.Option>
              <Select.Option value="document">Document</Select.Option>
              <Select.Option value="audio">Audio</Select.Option>
            </Select>
            <RangePicker onChange={handleDateRangeChange} />
          </Space>

          {/* Table */}
          <Table
            dataSource={messages}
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
          />
        </Space>
      </Card>

      {/* Detail Modal */}
      <Modal
        title="Message Details"
        visible={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={800}
      >
        {selectedMessage && (
          <Descriptions bordered column={2}>
            <Descriptions.Item label="Message ID" span={2}>
              {selectedMessage.id}
            </Descriptions.Item>
            <Descriptions.Item label="WhatsApp Message ID" span={2}>
              {selectedMessage.whatsapp_message_id || 'N/A'}
            </Descriptions.Item>
            <Descriptions.Item label="Recipient Name">
              {selectedMessage.recipient_name || 'N/A'}
            </Descriptions.Item>
            <Descriptions.Item label="Recipient Phone">
              {selectedMessage.recipient_phone}
            </Descriptions.Item>
            <Descriptions.Item label="Message Type">
              {getMessageTypeTag(selectedMessage.message_type)}
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              {getStatusBadge(selectedMessage.status, selectedMessage)}
            </Descriptions.Item>
            <Descriptions.Item label="Template">
              {selectedMessage.template_name || 'N/A'}
            </Descriptions.Item>
            <Descriptions.Item label="Event Type">
              {selectedMessage.event_type || 'N/A'}
            </Descriptions.Item>
            <Descriptions.Item label="Created At" span={2}>
              {dayjs(selectedMessage.created_at).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            {selectedMessage.sent_at && (
              <Descriptions.Item label="Sent At" span={2}>
                {dayjs(selectedMessage.sent_at).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            )}
            {selectedMessage.delivered_at && (
              <Descriptions.Item label="Delivered At" span={2}>
                {dayjs(selectedMessage.delivered_at).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            )}
            {selectedMessage.read_at && (
              <Descriptions.Item label="Read At" span={2}>
                {dayjs(selectedMessage.read_at).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            )}
            {selectedMessage.error_message && (
              <Descriptions.Item label="Error Message" span={2}>
                <span style={{ color: 'red' }}>{selectedMessage.error_message}</span>
              </Descriptions.Item>
            )}
            {selectedMessage.message_content && (
              <Descriptions.Item label="Message Content" span={2}>
                {selectedMessage.message_content}
              </Descriptions.Item>
            )}
            {selectedMessage.media_url && (
              <Descriptions.Item label="Media URL" span={2}>
                <a href={selectedMessage.media_url} target="_blank" rel="noopener noreferrer">
                  {selectedMessage.media_url}
                </a>
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default WhatsAppMessageLog;
