/**
 * WhatsApp Business API Service
 *
 * Service for managing WhatsApp templates and sending messages.
 * FR114-FR117: WhatsApp Business API integration
 */

import api from './apiClient';

// ==============================================================================
// TYPES
// ==============================================================================

export interface WhatsAppTemplate {
  id: string;
  name: string;
  template_id: string;
  category: 'marketing' | 'utility' | 'authentication';
  category_display: string;
  language_code: string;
  header: string;
  body: string;
  footer: string;
  variables: string[];
  buttons: any[];
  status: 'pending' | 'approved' | 'rejected';
  status_display: string;
  description: string;
  is_active: boolean;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppMessage {
  id: string;
  recipient_phone: string;
  recipient_name: string;
  user?: number;
  user_name?: string;
  message_type: 'template' | 'text' | 'image' | 'video' | 'document' | 'audio';
  message_type_display: string;
  template?: string;
  template_name?: string;
  message_content: string;
  media_url?: string;
  media_id?: string;
  media_caption?: string;
  status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
  status_display: string;
  whatsapp_message_id: string;
  sent_at?: string;
  delivered_at?: string;
  read_at?: string;
  failed_at?: string;
  error_message?: string;
  error_code?: string;
  retry_count: number;
  api_response: any;
  event_type: string;
  metadata: any;
  created_at: string;
  updated_at: string;
}

export interface SendTemplateRequest {
  template_id: string;
  recipient_phone: string;
  recipient_name?: string;
  parameters?: string[];
  event_type?: string;
  metadata?: any;
}

export interface SendMediaRequest {
  recipient_phone: string;
  recipient_name?: string;
  media_type: 'image' | 'video' | 'document' | 'audio';
  media_url?: string;
  media_id?: string;
  caption?: string;
  filename?: string;
  event_type?: string;
  metadata?: any;
}

export interface SendBulkRequest {
  template_id: string;
  recipients: {
    phone: string;
    name?: string;
    parameters?: string[];
  }[];
  event_type?: string;
}

export interface WhatsAppStats {
  total_messages: number;
  today: number;
  this_week: number;
  this_month: number;
  by_status: {
    [status: string]: number;
  };
  delivery_rate: number;
  whatsapp_api_status: boolean;
}

// ==============================================================================
// API ENDPOINTS
// ==============================================================================

const WHATSAPP_BASE = '/notifications/whatsapp';

/**
 * WhatsApp Templates API
 */
export const whatsappTemplatesApi = {
  /**
   * List all WhatsApp templates
   */
  list: (params?: {
    category?: string;
    status?: string;
    is_active?: boolean;
    search?: string;
    ordering?: string;
    page?: number;
  }) => {
    return api.get<{ results: WhatsAppTemplate[]; count: number; next: string | null; previous: string | null }>(
      `${WHATSAPP_BASE}/templates/`,
      { params }
    );
  },

  /**
   * Get approved templates only
   */
  getApproved: () => {
    return api.get<WhatsAppTemplate[]>(`${WHATSAPP_BASE}/templates/approved/`);
  },

  /**
   * Get a specific template
   */
  get: (id: string) => {
    return api.get<WhatsAppTemplate>(`${WHATSAPP_BASE}/templates/${id}/`);
  },

  /**
   * Create a new template
   */
  create: (data: Partial<WhatsAppTemplate>) => {
    return api.post<WhatsAppTemplate>(`${WHATSAPP_BASE}/templates/`, data);
  },

  /**
   * Update a template
   */
  update: (id: string, data: Partial<WhatsAppTemplate>) => {
    return api.put<WhatsAppTemplate>(`${WHATSAPP_BASE}/templates/${id}/`, data);
  },

  /**
   * Partially update a template
   */
  patch: (id: string, data: Partial<WhatsAppTemplate>) => {
    return api.patch<WhatsAppTemplate>(`${WHATSAPP_BASE}/templates/${id}/`, data);
  },

  /**
   * Delete a template
   */
  delete: (id: string) => {
    return api.delete(`${WHATSAPP_BASE}/templates/${id}/`);
  },
};

/**
 * WhatsApp Messages API
 */
export const whatsappMessagesApi = {
  /**
   * List all WhatsApp messages
   */
  list: (params?: {
    status?: string;
    message_type?: string;
    event_type?: string;
    phone?: string;
    from_date?: string;
    to_date?: string;
    search?: string;
    ordering?: string;
    page?: number;
  }) => {
    return api.get<{ results: WhatsAppMessage[]; count: number; next: string | null; previous: string | null }>(
      `${WHATSAPP_BASE}/messages/`,
      { params }
    );
  },

  /**
   * Get a specific message
   */
  get: (id: string) => {
    return api.get<WhatsAppMessage>(`${WHATSAPP_BASE}/messages/${id}/`);
  },

  /**
   * Get WhatsApp messaging statistics
   */
  getStats: () => {
    return api.get<WhatsAppStats>(`${WHATSAPP_BASE}/messages/stats/`);
  },
};

/**
 * Send WhatsApp Messages API
 */
export const whatsappSendApi = {
  /**
   * Send a template message
   */
  sendTemplate: (data: SendTemplateRequest) => {
    return api.post<WhatsAppMessage>(`${WHATSAPP_BASE}/send/template/`, data);
  },

  /**
   * Send a media message
   */
  sendMedia: (data: SendMediaRequest) => {
    return api.post<WhatsAppMessage>(`${WHATSAPP_BASE}/send/media/`, data);
  },

  /**
   * Send bulk template messages
   */
  sendBulk: (data: SendBulkRequest) => {
    return api.post<{
      total: number;
      success_count: number;
      failed_count: number;
      results: {
        phone: string;
        success: boolean;
        message_id?: string;
        error?: string;
      }[];
    }>(`${WHATSAPP_BASE}/send/bulk/`, data);
  },
};

/**
 * Composite API object for all WhatsApp operations
 */
export const whatsappApi = {
  templates: whatsappTemplatesApi,
  messages: whatsappMessagesApi,
  send: whatsappSendApi,
};

export default whatsappApi;
