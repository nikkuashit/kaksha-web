/**
 * Send WhatsApp Message Modal
 *
 * Modal for sending WhatsApp messages (template or media).
 * FR114: Send WhatsApp notifications
 * FR116: Media message support
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  Form,
  Input,
  Select,
  Button,
  Space,
  Alert,
  Tag,
  message as antMessage,
  Spin,
  Upload,
  Radio,
} from 'antd';
import {
  SendOutlined,
  PlusOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { whatsappApi, WhatsAppTemplate } from '../../../services/api/whatsappApi';

const { TextArea } = Input;

interface SendWhatsAppModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultPhone?: string;
  defaultName?: string;
}

type MessageType = 'template' | 'media';

const SendWhatsAppModal: React.FC<SendWhatsAppModalProps> = ({
  visible,
  onClose,
  onSuccess,
  defaultPhone,
  defaultName,
}) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsAppTemplate | null>(null);
  const [messageType, setMessageType] = useState<MessageType>('template');

  useEffect(() => {
    if (visible) {
      fetchApprovedTemplates();
      form.setFieldsValue({
        recipient_phone: defaultPhone || '',
        recipient_name: defaultName || '',
      });
    }
  }, [visible, defaultPhone, defaultName]);

  const fetchApprovedTemplates = async () => {
    try {
      const response = await whatsappApi.templates.getApproved();
      setTemplates(response.data);
    } catch (error) {
      console.error('Error fetching templates:', error);
      antMessage.error('Failed to load templates');
    }
  };

  const handleTemplateChange = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    setSelectedTemplate(template || null);

    // Reset parameters when template changes
    if (template && template.variables.length > 0) {
      const paramFields: any = {};
      template.variables.forEach((_, index) => {
        paramFields[`param_${index}`] = '';
      });
      form.setFieldsValue(paramFields);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      if (messageType === 'template') {
        // Build parameters array
        const parameters: string[] = [];
        if (selectedTemplate && selectedTemplate.variables.length > 0) {
          selectedTemplate.variables.forEach((_, index) => {
            const paramValue = values[`param_${index}`];
            if (paramValue) {
              parameters.push(paramValue);
            }
          });
        }

        await whatsappApi.send.sendTemplate({
          template_id: values.template_id,
          recipient_phone: values.recipient_phone,
          recipient_name: values.recipient_name || undefined,
          parameters,
          event_type: 'manual_send',
        });

        antMessage.success('WhatsApp template message sent successfully!');
      } else {
        // Send media message
        await whatsappApi.send.sendMedia({
          recipient_phone: values.recipient_phone,
          recipient_name: values.recipient_name || undefined,
          media_type: values.media_type,
          media_url: values.media_url,
          caption: values.caption || undefined,
          event_type: 'manual_send',
        });

        antMessage.success('WhatsApp media message sent successfully!');
      }

      form.resetFields();
      setSelectedTemplate(null);
      onSuccess?.();
      onClose();
    } catch (error: any) {
      console.error('Error sending WhatsApp message:', error);
      const errorMessage = error.response?.data?.error || 'Failed to send message';
      antMessage.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    setSelectedTemplate(null);
    setMessageType('template');
    onClose();
  };

  return (
    <Modal
      title="Send WhatsApp Message"
      visible={visible}
      onCancel={handleCancel}
      width={700}
      footer={[
        <Button key="cancel" onClick={handleCancel}>
          Cancel
        </Button>,
        <Button
          key="submit"
          type="primary"
          icon={<SendOutlined />}
          loading={loading}
          onClick={handleSubmit}
        >
          Send Message
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical">
        {/* Message Type Selector */}
        <Form.Item label="Message Type">
          <Radio.Group
            value={messageType}
            onChange={(e) => setMessageType(e.target.value)}
          >
            <Radio.Button value="template">Template Message</Radio.Button>
            <Radio.Button value="media">Media Message</Radio.Button>
          </Radio.Group>
        </Form.Item>

        {/* Recipient Information */}
        <Form.Item
          label="Recipient Phone Number"
          name="recipient_phone"
          rules={[
            { required: true, message: 'Please enter phone number' },
            {
              pattern: /^[1-9]\d{10,14}$/,
              message: 'Enter phone with country code (e.g., 919876543210)',
            },
          ]}
        >
          <Input placeholder="919876543210" />
        </Form.Item>

        <Form.Item label="Recipient Name" name="recipient_name">
          <Input placeholder="Optional - for reference" />
        </Form.Item>

        {/* Template Message Fields */}
        {messageType === 'template' && (
          <>
            <Form.Item
              label="Select Template"
              name="template_id"
              rules={[{ required: true, message: 'Please select a template' }]}
            >
              <Select
                placeholder="Choose a WhatsApp template"
                onChange={handleTemplateChange}
                loading={templates.length === 0}
              >
                {templates.map((template) => (
                  <Select.Option key={template.id} value={template.id}>
                    <Space>
                      <span>{template.name}</span>
                      <Tag color="green">{template.category}</Tag>
                    </Space>
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>

            {/* Template Preview */}
            {selectedTemplate && (
              <Alert
                message="Template Preview"
                description={
                  <div>
                    {selectedTemplate.header && (
                      <p>
                        <strong>Header:</strong> {selectedTemplate.header}
                      </p>
                    )}
                    <p>
                      <strong>Body:</strong> {selectedTemplate.body}
                    </p>
                    {selectedTemplate.footer && (
                      <p>
                        <strong>Footer:</strong> {selectedTemplate.footer}
                      </p>
                    )}
                  </div>
                }
                type="info"
                style={{ marginBottom: 16 }}
              />
            )}

            {/* Template Parameters */}
            {selectedTemplate && selectedTemplate.variables.length > 0 && (
              <div>
                <Alert
                  message="Template Variables"
                  description="Fill in the following values to replace template variables:"
                  type="warning"
                  style={{ marginBottom: 16 }}
                />

                {selectedTemplate.variables.map((variable, index) => (
                  <Form.Item
                    key={index}
                    label={`{{${index + 1}}} - ${variable}`}
                    name={`param_${index}`}
                    rules={[
                      { required: true, message: `Please enter value for ${variable}` },
                    ]}
                  >
                    <Input placeholder={`Enter ${variable}`} />
                  </Form.Item>
                ))}
              </div>
            )}
          </>
        )}

        {/* Media Message Fields */}
        {messageType === 'media' && (
          <>
            <Form.Item
              label="Media Type"
              name="media_type"
              rules={[{ required: true, message: 'Please select media type' }]}
            >
              <Select placeholder="Choose media type">
                <Select.Option value="image">Image</Select.Option>
                <Select.Option value="video">Video</Select.Option>
                <Select.Option value="document">Document</Select.Option>
                <Select.Option value="audio">Audio</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item
              label="Media URL"
              name="media_url"
              rules={[
                { required: true, message: 'Please enter media URL' },
                { type: 'url', message: 'Please enter a valid URL' },
              ]}
            >
              <Input placeholder="https://example.com/image.jpg" />
            </Form.Item>

            <Form.Item label="Caption" name="caption">
              <TextArea rows={3} placeholder="Optional caption for the media" />
            </Form.Item>

            <Alert
              message="Media Requirements"
              description={
                <ul>
                  <li>Image: Max 5MB, JPG/PNG</li>
                  <li>Video: Max 16MB, MP4/3GPP</li>
                  <li>Document: Max 100MB, PDF/DOC/DOCX/XLS/XLSX/PPT/PPTX</li>
                  <li>Audio: Max 16MB, MP3/AAC/AMR/OGG</li>
                </ul>
              }
              type="info"
            />
          </>
        )}
      </Form>
    </Modal>
  );
};

export default SendWhatsAppModal;
