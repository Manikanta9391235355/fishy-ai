import React, { useState } from 'react';
import { Search, MessageSquare } from 'lucide-react';
import { Conversation } from '../../types';
import { Modal } from '../ui/Modal';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  onSelect: (sessionId: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  conversations,
  onSelect,
}) => {
  const [query, setQuery] = useState('');

  const filtered = conversations.filter((c) =>
    c.title.toLowerCase().includes(query.toLowerCase()) ||
    (c.preview && c.preview.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Search Conversations">
      <div className="space-y-4">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or preview message..."
            autoFocus
            className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-zinc-900 dark:text-zinc-100"
          />
        </div>

        <div className="max-h-64 overflow-y-auto space-y-1 divide-y divide-zinc-100 dark:divide-zinc-800/60">
          {filtered.length > 0 ? (
            filtered.map((c) => (
              <button
                key={c.session_id}
                type="button"
                onClick={() => {
                  onSelect(c.session_id);
                  onClose();
                }}
                className="w-full text-left p-2.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  <MessageSquare size={13} className="text-zinc-400" />
                  <span className="truncate">{c.title}</span>
                </div>
                {c.preview && (
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5 pl-5">
                    {c.preview}
                  </p>
                )}
              </button>
            ))
          ) : (
            <div className="py-8 text-center text-xs text-zinc-400">
              No conversations matching &ldquo;{query}&rdquo;
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
