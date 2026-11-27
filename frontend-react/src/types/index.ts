export type IntentCategory =
  | 'General inquiry'
  | 'Payment issue'
  | 'Billing issue'
  | 'Order tracking'
  | 'Technical support'
  | 'Account access'
  | 'Refund request'
  | 'Complaint'
  | 'Feature request'
  | 'Greeting'
  | 'Other';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type PriorityLevel = 'Low' | 'Normal' | 'High' | 'Urgent';
export type Sentiment = 'Positive' | 'Neutral' | 'Negative' | 'Frustrated';

export interface Classification {
  intent: IntentCategory;
  confidence_score: number;
  risk_level: RiskLevel;
  priority: PriorityLevel;
  sentiment: Sentiment;
  requires_human_review: boolean;
  extracted_entities: Record<string, any>;
  classification_reason: string;
  model?: string;
}

export interface TokenDetail {
  input_tokens: number;
  output_tokens: number;
  estimated: boolean;
}

export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  estimated: boolean;
  classification: TokenDetail;
  reply: TokenDetail;
}

export interface Message {
  id?: number | string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at?: string;
  classification?: Classification | null;
  token_usage?: TokenUsage | null;
  model?: string;
}

export interface Conversation {
  session_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  preview?: string | null;
  message_count: number;
}

export interface ArchivedConversation {
  session_id: string;
  title: string;
  archived_at: string;
  delete_at: string;
}

export interface AIModel {
  id: string;
  name: string;
  description: string;
  context_length: number;
  is_free: boolean;
}

export interface BackendStatus {
  online: boolean;
  databaseOk: boolean;
  brand?: string;
  model?: string;
  checkedAt: number;
}
