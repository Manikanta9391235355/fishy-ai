import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Square, EyeOff, Eye, ChevronDown, Sparkles } from 'lucide-react';
import { useChat } from '../../contexts/ChatContext';

interface MessageComposerProps {
  onSend: (message: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  incognito: boolean;
  onToggleIncognito: () => void;
  disabled?: boolean;
}

export const MessageComposer: React.FC<MessageComposerProps> = ({
  onSend,
  onStop,
  isStreaming,
  incognito,
  onToggleIncognito,
  disabled = false,
}) => {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { selectedModel, availableModels, setSelectedModel } = useChat();
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);

  // Auto-grow height up to 200px
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, 24), 180)}px`;
    }
  }, [input]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isStreaming) {
      onStop();
      return;
    }
    const trimmed = input.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const currentModelName =
    availableModels.find((m) => m.id === selectedModel)?.name ||
    selectedModel.split('/').pop() ||
    'Fishy AI';

  return (
    <div className="w-full max-w-chat mx-auto px-4 pb-4 pt-1">
      {/* Model & Incognito Controls Bar */}
      <div className="flex items-center justify-between mb-2 px-1 text-xs">
        {/* Model Selector Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setModelDropdownOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 py-1 px-2 rounded-lg text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030] transition-colors"
          >
            <Sparkles size={12} className="text-ocean-500" />
            <span className="truncate max-w-[180px]">{currentModelName}</span>
            <ChevronDown size={12} className="opacity-70" />
          </button>

          {modelDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setModelDropdownOpen(false)}
              />
              <div className="absolute left-0 bottom-full mb-1.5 w-64 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-white dark:bg-[#212121] shadow-xl py-1.5 z-40 text-xs">
                <div className="px-3 py-1 font-semibold text-[11px] uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                  Select Model
                </div>
                {availableModels.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m.id);
                      setModelDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 flex flex-col transition-colors ${
                      m.id === selectedModel
                        ? 'bg-ocean-50 dark:bg-ocean-950/40 text-ocean-700 dark:text-ocean-300 font-medium'
                        : 'hover:bg-[#F4F4F4] dark:hover:bg-[#303030] text-[#202123] dark:text-[#ECECEC]'
                    }`}
                  >
                    <span className="font-medium text-xs">{m.name}</span>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] line-clamp-1">
                      {m.description}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Incognito Mode Pill */}
        <button
          type="button"
          onClick={onToggleIncognito}
          className={`inline-flex items-center gap-1.5 py-1 px-2.5 rounded-lg text-xs font-medium transition-colors ${
            incognito
              ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
              : 'text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030]'
          }`}
          title="Incognito conversations are never saved to the database"
        >
          {incognito ? <EyeOff size={13} /> : <Eye size={13} />}
          <span>{incognito ? 'Incognito' : 'Normal'}</span>
        </button>
      </div>

      {/* Main Composer Box */}
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-end gap-2 p-2 rounded-3xl border transition-all ${
          incognito
            ? 'border-purple-300 dark:border-purple-800 bg-[#F4F4F4] dark:bg-[#303030]'
            : 'border-[#E5E7EB] dark:border-[#353535] bg-[#F4F4F4] dark:bg-[#303030] focus-within:border-ocean-500/60 focus-within:ring-2 focus-within:ring-ocean-500/20'
        }`}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message Fishy AI..."
          disabled={disabled}
          className="flex-1 resize-none bg-transparent px-3 py-1.5 text-[14px] text-[#202123] dark:text-[#ECECEC] placeholder-[#6B7280] dark:placeholder-[#A1A1AA] focus:outline-none max-h-44"
        />

        {/* Action Button: Send or Stop */}
        <div className="flex-shrink-0 self-end pb-0.5">
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="w-8 h-8 rounded-full bg-[#202123] text-white dark:bg-[#ECECEC] dark:text-[#212121] flex items-center justify-center hover:opacity-90 transition-opacity"
              title="Stop generating"
            >
              <Square size={13} className="fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || disabled}
              className="w-8 h-8 rounded-full bg-[#202123] text-white dark:bg-[#ECECEC] dark:text-[#212121] flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none hover:opacity-90 transition-opacity"
              title="Send message"
            >
              <ArrowUp size={16} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </form>

      {/* Disclaimer */}
      <p className="text-center text-[11px] text-[#6B7280] dark:text-[#A1A1AA] mt-2 select-none">
        Fishy AI can make mistakes. Verify important information.
      </p>
    </div>
  );
};
