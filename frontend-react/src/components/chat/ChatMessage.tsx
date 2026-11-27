import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check, RotateCcw, ShieldCheck } from 'lucide-react';
import { Message, Classification, TokenUsage } from '../../types';
import { CodeBlock } from './CodeBlock';
import { FishyLogo } from '../ui/FishyLogo';

interface ChatMessageProps {
  message: Message;
  isLatestAssistant?: boolean;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onOpenDetails?: (cls: Classification | null, tokens?: TokenUsage | null) => void;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  isLatestAssistant = false,
  isStreaming = false,
  onRegenerate,
  onOpenDetails,
}) => {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('Failed to copy text:', e);
    }
  };

  const formattedTime = message.created_at
    ? new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div
      className={`group w-full max-w-chat mx-auto px-4 py-3.5 flex ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
    >
      <div
        className={`flex gap-3 max-w-full ${
          isUser ? 'flex-row-reverse max-w-[85%]' : 'w-full'
        }`}
      >
        {/* Avatar */}
        {!isUser && (
          <div className="flex-shrink-0 mt-0.5">
            <FishyLogo size="xs" />
          </div>
        )}

        {/* Message Content Container */}
        <div className={`min-w-0 ${isUser ? 'w-auto' : 'flex-1'}`}>
          {/* Header Row for Assistant */}
          {!isUser && (
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold text-[#202123] dark:text-[#ECECEC]">
                Fishy AI
              </span>
              {message.model && (
                <span className="text-[10px] text-[#6B7280] dark:text-[#A1A1AA] font-mono">
                  {message.model.split('/').pop()}
                </span>
              )}
              {formattedTime && (
                <span className="text-[10px] text-[#6B7280] dark:text-[#A1A1AA]">{formattedTime}</span>
              )}
            </div>
          )}

          {/* Body */}
          <div
            className={`text-[14px] leading-relaxed break-words ${
              isUser
                ? 'px-4 py-2.5 rounded-3xl bg-[#F4F4F4] dark:bg-[#303030] text-[#202123] dark:text-[#ECECEC] whitespace-pre-wrap'
                : 'text-[#202123] dark:text-[#ECECEC]'
            }`}
          >
            {isUser ? (
              message.content
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ node, inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || '');
                    const codeText = String(children).replace(/\n$/, '');
                    if (!inline && match) {
                      return <CodeBlock language={match[1]} value={codeText} />;
                    }
                    if (!inline && codeText.includes('\n')) {
                      return <CodeBlock language="text" value={codeText} />;
                    }
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  },
                  table({ children }) {
                    return (
                      <div className="overflow-x-auto my-3 border border-[#E5E7EB] dark:border-[#353535] rounded-xl">
                        <table className="min-w-full divide-y divide-[#E5E7EB] dark:divide-[#353535] text-xs">
                          {children}
                        </table>
                      </div>
                    );
                  },
                  th({ children }) {
                    return (
                      <th className="px-3.5 py-2 text-left font-semibold bg-[#F9F9F9] dark:bg-[#171717] text-[#202123] dark:text-[#ECECEC]">
                        {children}
                      </th>
                    );
                  },
                  td({ children }) {
                    return (
                      <td className="px-3.5 py-2 border-t border-[#E5E7EB] dark:border-[#353535] text-[#202123] dark:text-[#ECECEC]">
                        {children}
                      </td>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}

            {isLatestAssistant && isStreaming && (
              <span className="inline-block w-1.5 h-4 ml-1 bg-ocean-500 animate-pulse align-middle" />
            )}
          </div>

          {/* Action Footer for Assistant */}
          {!isUser && message.content && (
            <div className="flex items-center gap-1.5 mt-2.5 text-xs text-[#6B7280] dark:text-[#A1A1AA] opacity-80 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-[#F4F4F4] dark:hover:bg-[#303030] text-[#6B7280] hover:text-[#202123] dark:text-[#A1A1AA] dark:hover:text-[#ECECEC] transition-colors"
                title="Copy response"
              >
                {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                <span className="text-[11px]">{copied ? 'Copied' : 'Copy'}</span>
              </button>

              {isLatestAssistant && !isStreaming && onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-[#F4F4F4] dark:hover:bg-[#303030] text-[#6B7280] hover:text-[#202123] dark:text-[#A1A1AA] dark:hover:text-[#ECECEC] transition-colors"
                  title="Regenerate response"
                >
                  <RotateCcw size={13} />
                  <span className="text-[11px]">Regenerate</span>
                </button>
              )}

              {/* Optional Intelligence Details trigger */}
              {message.classification && onOpenDetails && (
                <button
                  type="button"
                  onClick={() => onOpenDetails(message.classification || null, message.token_usage || null)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-ocean-50 dark:hover:bg-ocean-950/40 text-ocean-700 dark:text-ocean-400 transition-colors ml-auto text-[11px] font-medium"
                  title="View Stage 1 firewall inspection details"
                >
                  <ShieldCheck size={13} />
                  <span>Intelligence Details</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
