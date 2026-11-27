import React, { useState } from 'react';
import {
  SquarePen,
  Search,
  Archive,
  Settings,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Trash2,
  Check,
  X,
  ShieldCheck,
  Server,
  Sparkles,
} from 'lucide-react';
import { useChat } from '../../contexts/ChatContext';
import { useTheme } from '../../contexts/ThemeContext';
import { FishyLogo } from '../ui/FishyLogo';
import { SearchModal } from './SearchModal';
import { ArchivedChatsModal } from './ArchivedChatsModal';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { Conversation } from '../../types';

interface AppSidebarProps {
  onCloseMobile?: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({ onCloseMobile }) => {
  const {
    conversationGroups,
    activeSessionId,
    selectConversation,
    startNewChat,
    renameConversation,
    archiveConversation,
    deleteConversation,
    refreshConversations,
    backendStatus,
    setIsSettingsOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
  } = useChat();

  const { theme, toggleTheme } = useTheme();

  const [searchOpen, setSearchOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);

  // Rename inline state
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [activeMenuSessionId, setActiveMenuSessionId] = useState<string | null>(null);

  const handleStartRename = (conv: Conversation) => {
    setActiveMenuSessionId(null);
    setEditingSessionId(conv.session_id);
    setEditTitle(conv.title);
  };

  const handleSaveRename = async (e: React.FormEvent, sessionId: string) => {
    e.preventDefault();
    if (!editTitle.trim()) return;
    await renameConversation(sessionId, editTitle.trim());
    setEditingSessionId(null);
  };

  const renderConversationGroup = (title: string, list: Conversation[]) => {
    if (list.length === 0) return null;
    return (
      <div key={title} className="mb-4">
        <div className="px-3 py-1 text-[11px] font-semibold tracking-wider text-[#6B7280] dark:text-[#A1A1AA] uppercase">
          {title}
        </div>
        <div className="space-y-0.5">
          {list.map((conv) => {
            const isActive = activeSessionId === conv.session_id;
            const isEditing = editingSessionId === conv.session_id;
            const isMenuOpen = activeMenuSessionId === conv.session_id;

            return (
              <div
                key={conv.session_id}
                onClick={() => {
                  selectConversation(conv.session_id);
                  onCloseMobile?.();
                }}
                className={`group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-[#E5E7EB] dark:bg-[#303030] text-[#202123] dark:text-[#ECECEC]'
                    : 'text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#E5E7EB]/50 dark:hover:bg-[#252525] hover:text-[#202123] dark:hover:text-[#ECECEC]'
                }`}
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => handleSaveRename(e, conv.session_id)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 w-full"
                  >
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      autoFocus
                      className="w-full text-xs px-2 py-1 rounded bg-white dark:bg-[#212121] border border-ocean-500 text-[#202123] dark:text-[#ECECEC] focus:outline-none"
                    />
                    <button type="submit" className="p-1 hover:text-emerald-500">
                      <Check size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingSessionId(null)}
                      className="p-1 hover:text-red-500"
                    >
                      <X size={13} />
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="truncate flex-1 pr-2">{conv.title}</span>

                    {/* 3-dot menu button */}
                    <div
                      className="relative flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMenuSessionId((prev) =>
                            prev === conv.session_id ? null : conv.session_id
                          )
                        }
                        className={`p-1 rounded hover:bg-[#D1D5DB] dark:hover:bg-[#353535] transition-opacity ${
                          isActive || isMenuOpen
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <MoreHorizontal size={14} />
                      </button>

                      {isMenuOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setActiveMenuSessionId(null)}
                          />
                          <div className="absolute right-0 top-full mt-1 w-32 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-white dark:bg-[#212121] shadow-xl py-1 z-50 text-xs">
                            <button
                              type="button"
                              onClick={() => handleStartRename(conv)}
                              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-[#F4F4F4] dark:hover:bg-[#303030] text-[#202123] dark:text-[#ECECEC]"
                            >
                              <Pencil size={12} /> Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuSessionId(null);
                                archiveConversation(conv.session_id);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-[#F4F4F4] dark:hover:bg-[#303030] text-[#202123] dark:text-[#ECECEC]"
                            >
                              <Archive size={12} /> Archive
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveMenuSessionId(null);
                                setDeleteTarget(conv);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`flex flex-col h-full bg-[#F9F9F9] dark:bg-[#171717] border-r border-[#E5E7EB] dark:border-[#353535] transition-all duration-200 select-none ${
          sidebarCollapsed ? 'w-14' : 'w-64'
        }`}
      >
        {/* Top Header */}
        <div className="p-3 border-b border-[#E5E7EB] dark:border-[#353535]">
          <div className="flex items-center justify-between mb-2 px-1">
            <div
              onClick={() => {
                startNewChat();
                onCloseMobile?.();
              }}
              className="flex items-center gap-2 cursor-pointer"
            >
              <FishyLogo size="xs" withText={!sidebarCollapsed} />
            </div>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden md:flex p-1 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#E5E7EB] dark:hover:bg-[#252525]"
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>

          {/* New Chat Button */}
          <button
            type="button"
            onClick={() => {
              startNewChat();
              onCloseMobile?.();
            }}
            className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-medium bg-[#E5E7EB]/70 dark:bg-[#252525] text-[#202123] dark:text-[#ECECEC] hover:bg-[#E5E7EB] dark:hover:bg-[#303030] transition-colors"
            title="Start new conversation"
          >
            <div className="flex items-center gap-2">
              <SquarePen size={15} />
              {!sidebarCollapsed && <span>New chat</span>}
            </div>
            {!sidebarCollapsed && (
              <span className="text-[10px] text-[#6B7280] dark:text-[#A1A1AA] font-mono">
                ⌘K
              </span>
            )}
          </button>
        </div>

        {/* Search & Archive Quick Links */}
        {!sidebarCollapsed && (
          <div className="px-3 pt-2.5 pb-1 flex gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-white dark:bg-[#212121] text-xs text-[#6B7280] dark:text-[#A1A1AA] hover:border-[#D1D5DB] dark:hover:border-[#4B5563] transition-colors"
            >
              <Search size={13} />
              <span>Search chats...</span>
            </button>
            <button
              type="button"
              onClick={() => setArchiveOpen(true)}
              className="p-1.5 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-white dark:bg-[#212121] text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] transition-colors"
              title="Archived chats"
            >
              <Archive size={14} />
            </button>
          </div>
        )}

        {/* Grouped Conversations Scroll Area */}
        <div className="flex-1 overflow-y-auto px-2 py-3">
          {!sidebarCollapsed ? (
            <>
              {renderConversationGroup('Today', conversationGroups.today)}
              {renderConversationGroup('Yesterday', conversationGroups.yesterday)}
              {renderConversationGroup('Previous 7 Days', conversationGroups.lastWeek)}
              {renderConversationGroup('Older', conversationGroups.older)}

              {conversationGroups.today.length === 0 &&
                conversationGroups.yesterday.length === 0 &&
                conversationGroups.lastWeek.length === 0 &&
                conversationGroups.older.length === 0 && (
                  <div className="py-12 text-center text-xs text-[#6B7280] dark:text-[#A1A1AA]">
                    No conversations yet.
                  </div>
                )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="p-2 rounded-lg hover:bg-[#E5E7EB] dark:hover:bg-[#252525] text-[#6B7280] dark:text-[#A1A1AA]"
                title="Search chats"
              >
                <Search size={16} />
              </button>
              <button
                type="button"
                onClick={() => setArchiveOpen(true)}
                className="p-2 rounded-lg hover:bg-[#E5E7EB] dark:hover:bg-[#252525] text-[#6B7280] dark:text-[#A1A1AA]"
                title="Archived chats"
              >
                <Archive size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Bottom Section */}
        <div className="p-2.5 border-t border-[#E5E7EB] dark:border-[#353535] space-y-1">
          {/* Settings Trigger */}
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#252525] transition-colors"
          >
            <Settings size={15} />
            {!sidebarCollapsed && <span>Settings</span>}
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#E5E7EB]/60 dark:hover:bg-[#252525] transition-colors"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            {!sidebarCollapsed && <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>}
          </button>

          {/* Connection Status Indicator */}
          {!sidebarCollapsed && (
            <div className="pt-1.5 px-2.5 flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
              <span className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    backendStatus.online ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                />
                {backendStatus.online ? 'Connected' : 'Offline'}
              </span>
              <span className="font-mono text-[10px] text-ocean-600 dark:text-ocean-400">
                Neon DB
              </span>
            </div>
          )}
        </div>
      </aside>

      {/* Search Modal */}
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        conversations={[
          ...conversationGroups.today,
          ...conversationGroups.yesterday,
          ...conversationGroups.lastWeek,
          ...conversationGroups.older,
        ]}
        onSelect={(id) => {
          selectConversation(id);
          onCloseMobile?.();
        }}
      />

      {/* Archived Chats Modal */}
      <ArchivedChatsModal
        isOpen={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onRestored={refreshConversations}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        conversationTitle={deleteTarget?.title}
        onConfirm={() => deleteTarget && deleteConversation(deleteTarget.session_id)}
      />
    </>
  );
};
