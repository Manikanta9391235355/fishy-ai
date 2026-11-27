import { Conversation, ArchivedConversation, Message, Classification, TokenUsage, AIModel } from '../types';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

export interface StreamCallbacks {
  onAnalysis?: (data: Classification & { session_id: string; model?: string }) => void;
  onToken?: (text: string) => void;
  onDone?: (data: { session_id: string; token_usage: TokenUsage; model?: string }) => void;
  onError?: (error: string) => void;
}

export const api = {
  async getHealth() {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
    return res.json();
  },

  async getModels(): Promise<{ default: string; classifier: string; response: string; models: AIModel[] }> {
    const res = await fetch(`${API_BASE}/api/models`);
    if (!res.ok) throw new Error('Failed to fetch models');
    return res.json();
  },

  async listConversations(): Promise<Conversation[]> {
    const res = await fetch(`${API_BASE}/api/conversations`);
    if (!res.ok) throw new Error('Failed to fetch conversations');
    const data = await res.json();
    return data.items || [];
  },

  async listArchived(): Promise<{ retention_days: number; items: ArchivedConversation[] }> {
    const res = await fetch(`${API_BASE}/api/conversations/archived`);
    if (!res.ok) throw new Error('Failed to fetch archived chats');
    return res.json();
  },

  async getMessages(sessionId: string): Promise<Message[]> {
    const res = await fetch(`${API_BASE}/api/conversations/${sessionId}/messages`);
    if (!res.ok) throw new Error('Failed to fetch conversation history');
    const data = await res.json();
    return data.items || [];
  },

  async renameConversation(sessionId: string, title: string): Promise<{ session_id: string; title: string }> {
    const res = await fetch(`${API_BASE}/api/conversations/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) throw new Error('Failed to rename conversation');
    return res.json();
  },

  async archiveConversation(sessionId: string): Promise<{ session_id: string; archived: boolean }> {
    const res = await fetch(`${API_BASE}/api/conversations/${sessionId}/archive`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to archive conversation');
    return res.json();
  },

  async restoreConversation(sessionId: string): Promise<{ session_id: string; restored: boolean }> {
    const res = await fetch(`${API_BASE}/api/conversations/${sessionId}/restore`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to restore conversation');
    return res.json();
  },

  async deleteConversation(sessionId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/conversations/${sessionId}`, {
      method: 'DELETE',
    });
    if (!res.ok && res.status !== 204) throw new Error('Failed to delete conversation');
  },

  async streamAnalyze(
    payload: {
      message: string;
      session_id?: string;
      incognito?: boolean;
      model?: string;
      history?: Array<{ role: string; content: string }>;
    },
    callbacks: StreamCallbacks,
    signal?: AbortSignal
  ): Promise<void> {
    const res = await fetch(`${API_BASE}/api/analyze/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });

    if (!res.ok) {
      let errDetail = 'Fishy AI could not complete your request.';
      try {
        const errorJson = await res.json();
        errDetail = errorJson.detail || errDetail;
      } catch {
        // fallback
      }
      throw new Error(errDetail);
    }

    const reader = res.body?.getReader();
    if (!reader) throw new Error('No readable stream available in response.');

    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const jsonStr = trimmed.slice(6);
        try {
          const event = JSON.parse(jsonStr);
          if (event.type === 'analysis') {
            callbacks.onAnalysis?.(event);
          } else if (event.type === 'token') {
            callbacks.onToken?.(event.text);
          } else if (event.type === 'done') {
            callbacks.onDone?.(event);
          } else if (event.type === 'error') {
            callbacks.onError?.(event.detail || 'Streaming encountered an error.');
          }
        } catch (e) {
          console.error('Failed to parse SSE line:', trimmed, e);
        }
      }
    }
  },
};
