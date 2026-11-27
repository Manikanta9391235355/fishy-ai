import React, { useEffect, useState } from 'react';
import { Archive, RotateCcw, Trash2 } from 'lucide-react';
import { ArchivedConversation } from '../../types';
import { api } from '../../services/api';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface ArchivedChatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestored: () => void;
}

export const ArchivedChatsModal: React.FC<ArchivedChatsModalProps> = ({
  isOpen,
  onClose,
  onRestored,
}) => {
  const [archived, setArchived] = useState<ArchivedConversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [retentionDays, setRetentionDays] = useState(30);

  const loadArchived = async () => {
    setLoading(true);
    try {
      const data = await api.listArchived();
      setArchived(data.items || []);
      setRetentionDays(data.retention_days || 30);
    } catch (e) {
      console.error('Error fetching archived chats:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadArchived();
    }
  }, [isOpen]);

  const handleRestore = async (sessionId: string) => {
    try {
      await api.restoreConversation(sessionId);
      await loadArchived();
      onRestored();
    } catch (e) {
      console.error('Failed to restore conversation:', e);
    }
  };

  const handleDeletePermanent = async (sessionId: string) => {
    try {
      await api.deleteConversation(sessionId);
      await loadArchived();
    } catch (e) {
      console.error('Failed to permanently delete conversation:', e);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Archived Conversations" maxWidth="max-w-lg">
      <div className="space-y-4">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Conversations in the archive are permanently deleted after {retentionDays} days. You can
          restore them at any time.
        </p>

        {loading ? (
          <div className="py-8 text-center text-xs text-zinc-400 animate-pulse">
            Loading archived conversations...
          </div>
        ) : archived.length > 0 ? (
          <div className="max-h-72 overflow-y-auto space-y-2">
            {archived.map((chat) => (
              <div
                key={chat.session_id}
                className="flex items-center justify-between p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 text-xs"
              >
                <div className="min-w-0 flex-1 mr-3">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {chat.title}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    Archived: {new Date(chat.archived_at).toLocaleDateString()}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleRestore(chat.session_id)}
                    className="gap-1 text-xs py-1"
                  >
                    <RotateCcw size={12} />
                    <span>Restore</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeletePermanent(chat.session_id)}
                    className="p-1.5 text-red-500 hover:text-red-700"
                    title="Delete permanently"
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-zinc-400">
            <Archive size={28} className="mx-auto mb-2 opacity-40" />
            No archived conversations.
          </div>
        )}
      </div>
    </Modal>
  );
};
