import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../contexts/ChatContext';
import { AppSidebar } from '../components/sidebar/AppSidebar';
import { WelcomeScreen } from '../components/chat/WelcomeScreen';
import { ChatMessage } from '../components/chat/ChatMessage';
import { MessageComposer } from '../components/chat/MessageComposer';
import { IntelligenceDetails } from '../components/intelligence/IntelligenceDetails';
import { SettingsDialog } from '../components/settings/SettingsDialog';
import {
  Menu,
  ShieldCheck,
  Settings,
  EyeOff,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { FishyLogo } from '../components/ui/FishyLogo';

export const ChatPage: React.FC = () => {
  const {
    conversations,
    activeSessionId,
    messages,
    loadingMessages,
    isStreaming,
    error,
    incognito,
    setIncognito,
    availableModels,
    selectedModel,
    setSelectedModel,
    inspectingClassification,
    inspectingTokenUsage,
    isDetailsOpen,
    setIsDetailsOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    openIntelligenceDetails,
    sendMessage,
    stopStreaming,
    regenerateResponse,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useChat();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const scrollBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll when new messages arrive or while streaming
  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const activeConv = conversations.find((c) => c.session_id === activeSessionId);
  const title = activeConv?.title || (incognito ? 'Incognito Session' : 'Fishy AI');

  const currentModelName =
    availableModels.find((m) => m.id === selectedModel)?.name ||
    selectedModel.split('/').pop() ||
    'Fishy AI';

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white text-[#202123] dark:bg-[#212121] dark:text-[#ECECEC] font-sans antialiased">
      {/* Desktop Collapsible Sidebar */}
      <div className="hidden md:block h-full flex-shrink-0">
        <AppSidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-50 h-full w-64 shadow-2xl animate-in slide-in-from-left duration-200">
            <AppSidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Chat Canvas */}
      <div className="flex-1 flex flex-col h-full min-w-0 bg-white dark:bg-[#212121] relative">
        {/* Top Header */}
        <header className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5E7EB] dark:border-[#353535] bg-white/95 dark:bg-[#212121]/95 backdrop-blur z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile menu trigger */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030]"
            >
              <Menu size={18} />
            </button>

            {/* Sidebar toggle button on desktop when collapsed */}
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                className="hidden md:flex p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030]"
                title="Open sidebar"
              >
                <Menu size={18} />
              </button>
            )}

            {/* Chat Title & Incognito Pill */}
            <div className="flex items-center gap-2 truncate">
              <h2 className="text-xs sm:text-sm font-semibold truncate text-[#202123] dark:text-[#ECECEC]">
                {title}
              </h2>
              {incognito && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/40 px-1.5 py-0.2 rounded-md">
                  <EyeOff size={11} /> Incognito
                </span>
              )}
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-1.5">
            {/* Header Model Selector */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setModelDropdownOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030] transition-colors border border-transparent hover:border-[#E5E7EB] dark:hover:border-[#353535]"
              >
                <Sparkles size={13} className="text-ocean-500" />
                <span className="truncate max-w-[150px]">{currentModelName}</span>
                <ChevronDown size={12} className="opacity-60" />
              </button>

              {modelDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setModelDropdownOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-1.5 w-64 rounded-2xl border border-[#E5E7EB] dark:border-[#353535] bg-white dark:bg-[#212121] shadow-2xl py-1.5 z-40 text-xs">
                    <div className="px-3.5 py-1.5 font-semibold text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                      Switch Model
                    </div>
                    {availableModels.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedModel(m.id);
                          setModelDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3.5 py-2 flex flex-col transition-colors ${
                          m.id === selectedModel
                            ? 'bg-ocean-50 dark:bg-ocean-950/40 text-ocean-700 dark:text-ocean-300 font-medium'
                            : 'hover:bg-[#F4F4F4] dark:hover:bg-[#303030] text-[#202123] dark:text-[#ECECEC]'
                        }`}
                      >
                        <span className="font-medium">{m.name}</span>
                        <span className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] line-clamp-1">
                          {m.description}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Intelligence Details Button */}
            <button
              type="button"
              onClick={() => setIsDetailsOpen(!isDetailsOpen)}
              className={`p-1.5 rounded-lg transition-colors ${
                isDetailsOpen || inspectingClassification
                  ? 'text-ocean-600 dark:text-ocean-400 bg-ocean-50 dark:bg-ocean-950/50'
                  : 'text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030]'
              }`}
              title="Intelligence Details"
            >
              <ShieldCheck size={18} />
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030] transition-colors"
              title="Settings"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        {/* Error notification banner if any */}
        {error && (
          <div className="px-4 py-2 bg-red-50 dark:bg-red-950/50 border-b border-red-200 dark:border-red-900/40 text-xs text-red-600 dark:text-red-400 text-center">
            {error}
          </div>
        )}

        {/* Scrollable Chat Area */}
        <div className="flex-1 overflow-y-auto flex flex-col">
          {messages.length === 0 && !loadingMessages ? (
            <WelcomeScreen onSelectPrompt={(prompt) => sendMessage(prompt)} />
          ) : (
            <div className="py-6 space-y-1">
              {messages.map((msg, idx) => (
                <ChatMessage
                  key={msg.id || idx}
                  message={msg}
                  isLatestAssistant={idx === messages.length - 1 && msg.role === 'assistant'}
                  isStreaming={isStreaming && idx === messages.length - 1}
                  onRegenerate={regenerateResponse}
                  onOpenDetails={openIntelligenceDetails}
                />
              ))}
              <div ref={scrollBottomRef} />
            </div>
          )}
        </div>

        {/* Composer */}
        <MessageComposer
          onSend={sendMessage}
          onStop={stopStreaming}
          isStreaming={isStreaming}
          incognito={incognito}
          onToggleIncognito={() => setIncognito(!incognito)}
        />
      </div>

      {/* Optional Intelligence Details Sheet / Drawer */}
      <IntelligenceDetails
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        classification={inspectingClassification}
        tokenUsage={inspectingTokenUsage}
        activeModel={selectedModel}
      />

      {/* Settings Modal */}
      <SettingsDialog
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
};
