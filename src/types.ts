export interface Message {
  id: string;
  sender: 'customer' | 'bot' | 'system';
  text: string;
  timestamp: string;
}

export interface CustomerInfo {
  name: string;
  email: string;
  inquiryType: 'service' | 'complaint' | 'info' | 'general';
  additionalNotes?: string;
}

export interface ChatSession {
  id: string;
  customer: CustomerInfo;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
  lastPayloadSent?: string;
  lastReplyReceived?: string;
  webhookStatus?: 'idle' | 'pending' | 'success' | 'failed';
  errorDetails?: string;
}

export interface WebhookConfig {
  webhookUrl: string;
  isActive: boolean;
}

export interface AdminStats {
  totalChats: number;
  totalMessages: number;
  activeChatsCount: number;
  successfulWebhooksCount: number;
  failedWebhooksCount: number;
}
