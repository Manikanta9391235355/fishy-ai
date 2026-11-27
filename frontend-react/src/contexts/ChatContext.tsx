import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Conversation, Message, Classification, TokenUsage, BackendStatus, AIModel } from '../types';
import { api } from '../services/api';

export interface ConversationGroups {
  today: Conversation[];
  yesterday: Conversation[];
  lastWeek: Conversation[];
  older: Conversation[];
}

interface ChatContextType {
  conversations: Conversation[];
  conversationGroups: ConversationGroups;
  activeSessionId: string | null;
  messages: Message[];
  loadingMessages: boolean;
  isStreaming: boolean;
  error: string | null;
  incognito: boolean;
  backendStatus: BackendStatus;
  availableModels: AIModel[];
  selectedModel: string;
  inspectingClassification: Classification | null;
  inspectingTokenUsage: TokenUsage | null;
  isDetailsOpen: boolean;
  isSettingsOpen: boolean;
  sidebarCollapsed: boolean;
  setSelectedModel: (modelId: string) => void;
  setIncognito: (value: boolean) => void;
  setIsDetailsOpen: (open: boolean) => void;
  setIsSettingsOpen: (open: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  openIntelligenceDetails: (cls: Classification | null, tokens?: TokenUsage | null) => void;
  selectConversation: (sessionId: string) => void;
  startNewChat: () => void;
  sendMessage: (text: string) => Promise<void>;
  stopStreaming: () => void;
  regenerateResponse: () => Promise<void>;
  renameConversation: (sessionId: string, newTitle: string) => Promise<void>;
  archiveConversation: (sessionId: string) => Promise<void>;
  restoreConversation: (sessionId: string) => Promise<void>;
  deleteConversation: (sessionId: string) => Promise<void>;
  refreshConversations: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const { sessionId: routeSessionId } = useParams<{ sessionId?: string }>();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(routeSessionId || null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [incognito, setIncognito] = useState<boolean>(false);

  // Model selection state
  const [availableModels, setAvailableModels] = useState<AIModel[]>([]);
  const [selectedModel, setSelectedModelState] = useState<string>(() => {
    return localStorage.getItem('fishy_model') || 'nvidia/nemotron-3-ultra-550b-a55b:free';
  });

  // Sidebar persistence
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() => {
    return localStorage.getItem('fishy_sidebar_collapsed') === 'true';
  });

  const setSidebarCollapsed = (value: boolean | ((prev: boolean) => boolean)) => {
    setSidebarCollapsedState((prev) => {
      const next = typeof value === 'function' ? value(prev) : value;
      localStorage.setItem('fishy_sidebar_collapsed', String(next));
      return next;
    });
  };

  const setSelectedModel = (modelId: string) => {
    setSelectedModelState(modelId);
    localStorage.setItem('fishy_model', modelId);
  };

  // Intelligence Details Drawer state
  const [inspectingClassification, setInspectingClassification] = useState<Classification | null>(null);
  const [inspectingTokenUsage, setInspectingTokenUsage] = useState<TokenUsage | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    online: false,
    databaseOk: false,
    checkedAt: 0,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  // Health check & model list
  const checkHealthAndModels = useCallback(async () => {
    try {
      const [health, modelsData] = await Promise.all([
        api.getHealth(),
        api.getModels().catch(() => null),
      ]);

      setBackendStatus({
        online: health.status === 'healthy',
        databaseOk: !!health.database_ok,
        brand: health.brand || 'Fishy AI',
        model: health.models?.default,
        checkedAt: Date.now(),
      });

      if (modelsData?.models) {
        setAvailableModels(modelsData.models);
        // If current model is not set or invalid, sync default
        if (!localStorage.getItem('fishy_model') && modelsData.default) {
          setSelectedModelState(modelsData.default);
        }
      }
    } catch {
      setBackendStatus({
        online: false,
        databaseOk: false,
        checkedAt: Date.now(),
      });
    }
  }, []);

  useEffect(() => {
    checkHealthAndModels();
    const timer = setInterval(checkHealthAndModels, 30000);
    return () => clearInterval(timer);
  }, [checkHealthAndModels]);

  // Load conversations
  const refreshConversations = useCallback(async () => {
    try {
      const list = await api.listConversations();
      setConversations(list);
    } catch (err) {
      console.warn('Could not load conversations:', err);
    }
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  // Sync route
  useEffect(() => {
    if (routeSessionId && routeSessionId !== activeSessionId) {
      setActiveSessionId(routeSessionId);
    }
  }, [routeSessionId, activeSessionId]);

  // Load conversation messages
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      setInspectingClassification(null);
      setInspectingTokenUsage(null);
      return;
    }

    if (incognito) return;

    let isMounted = true;
    setLoadingMessages(true);
    setError(null);

    api
      .getMessages(activeSessionId)
      .then((history) => {
        if (!isMounted) return;
        setMessages(history);
        const lastWithCls = [...history].reverse().find((m) => m.classification);
        if (lastWithCls?.classification) {
          setInspectingClassification(lastWithCls.classification);
        }
      })
      .catch((err) => {
        if (isMounted) setError(err.message || 'Failed to load messages');
      })
      .finally(() => {
        if (isMounted) setLoadingMessages(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeSessionId, incognito]);

  // Group conversations into Today, Yesterday, Previous 7 Days, Older
  const conversationGroups = useMemo<ConversationGroups>(() => {
    const today: Conversation[] = [];
    const yesterday: Conversation[] = [];
    const lastWeek: Conversation[] = [];
    const older: Conversation[] = [];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const weekStart = todayStart - 7 * 86400000;

    for (const conv of conversations) {
      const updatedTime = new Date(conv.updated_at).getTime();
      if (updatedTime >= todayStart) {
        today.push(conv);
      } else if (updatedTime >= yesterdayStart) {
        yesterday.push(conv);
      } else if (updatedTime >= weekStart) {
        lastWeek.push(conv);
      } else {
        older.push(conv);
      }
    }

    return { today, yesterday, lastWeek, older };
  }, [conversations]);

  const openIntelligenceDetails = (cls: Classification | null, tokens?: TokenUsage | null) => {
    if (cls) setInspectingClassification(cls);
    if (tokens) setInspectingTokenUsage(tokens);
    setIsDetailsOpen(true);
  };

  const selectConversation = (id: string) => {
    if (isStreaming) stopStreaming();
    setActiveSessionId(id);
    navigate(`/c/${id}`);
  };

  const startNewChat = () => {
    if (isStreaming) stopStreaming();
    setActiveSessionId(null);
    setMessages([]);
    setInspectingClassification(null);
    setInspectingTokenUsage(null);
    navigate('/');
  };

  const stopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;

    setError(null);

    const userMessage: Message = {
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);

    const assistantPlaceholder: Message = {
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
      model: selectedModel,
    };
    setMessages((prev) => [...prev, assistantPlaceholder]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const payload = {
      message: trimmed,
      session_id: activeSessionId || undefined,
      incognito,
      model: selectedModel,
      history: incognito
        ? messages.slice(-12).map((m) => ({ role: m.role, content: m.content }))
        : undefined,
    };

    try {
      await api.streamAnalyze(
        payload,
        {
          onAnalysis: (data) => {
            setInspectingClassification(data);
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                updated[lastIdx] = {
                  ...updated[lastIdx],
                  classification: data,
                };
              }
              return updated;
            });

            if (!activeSessionId && data.session_id && !incognito) {
              setActiveSessionId(data.session_id);
              navigate(`/c/${data.session_id}`, { replace: true });
            }
          },
          onToken: (token) => {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                updated[lastIdx] = {
                  ...updated[lastIdx],
                  content: updated[lastIdx].content + token,
                };
              }
              return updated;
            });
          },
          onDone: (doneData) => {
            setInspectingTokenUsage(doneData.token_usage);
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                updated[lastIdx] = {
                  ...updated[lastIdx],
                  token_usage: doneData.token_usage,
                  model: doneData.model || selectedModel,
                };
              }
              return updated;
            });
            if (!incognito) {
              refreshConversations();
            }
          },
          onError: (errMsg) => {
            setError(errMsg);
          },
        },
        controller.signal
      );
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'An error occurred during response generation.');
        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (lastIdx >= 0 && updated[lastIdx].role === 'assistant' && !updated[lastIdx].content) {
            updated[lastIdx] = {
              ...updated[lastIdx],
              content: 'Fishy AI could not complete this response. Please try again.',
            };
          }
          return updated;
        });
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  const regenerateResponse = async () => {
    if (messages.length < 2 || isStreaming) return;
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg) return;

    setMessages((prev) => {
      const idx = [...prev].reverse().findIndex((m) => m.role === 'assistant');
      if (idx !== -1) {
        const actualIdx = prev.length - 1 - idx;
        return prev.slice(0, actualIdx);
      }
      return prev;
    });

    await sendMessage(lastUserMsg.content);
  };

  const renameConversation = async (sessionId: string, newTitle: string) => {
    await api.renameConversation(sessionId, newTitle);
    await refreshConversations();
  };

  const archiveConversation = async (sessionId: string) => {
    await api.archiveConversation(sessionId);
    await refreshConversations();
    if (activeSessionId === sessionId) {
      startNewChat();
    }
  };

  const restoreConversation = async (sessionId: string) => {
    await api.restoreConversation(sessionId);
    await refreshConversations();
  };

  const deleteConversation = async (sessionId: string) => {
    await api.deleteConversation(sessionId);
    await refreshConversations();
    if (activeSessionId === sessionId) {
      startNewChat();
    }
  };

  return (
    <ChatContext.Provider
      value={{
        conversations,
        conversationGroups,
        activeSessionId,
        messages,
        loadingMessages,
        isStreaming,
        error,
        incognito,
        backendStatus,
        availableModels,
        selectedModel,
        inspectingClassification,
        inspectingTokenUsage,
        isDetailsOpen,
        isSettingsOpen,
        sidebarCollapsed,
        setSelectedModel,
        setIncognito,
        setIsDetailsOpen,
        setIsSettingsOpen,
        setSidebarCollapsed,
        openIntelligenceDetails,
        selectConversation,
        startNewChat,
        sendMessage,
        stopStreaming,
        regenerateResponse,
        renameConversation,
        archiveConversation,
        restoreConversation,
        deleteConversation,
        refreshConversations,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within ChatProvider');
  return context;
};
