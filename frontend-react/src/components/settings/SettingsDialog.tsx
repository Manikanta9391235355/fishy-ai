import React, { useState } from 'react';
import {
  X,
  Sliders,
  Sparkles,
  Shield,
  Info,
  Sun,
  Moon,
  Laptop,
  Check,
  EyeOff,
  Trash2,
} from 'lucide-react';
import { useChat } from '../../contexts/ChatContext';
import { useTheme } from '../../contexts/ThemeContext';
import { FishyLogo } from '../ui/FishyLogo';

interface SettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'general' | 'personalization' | 'advanced' | 'about';

export const SettingsDialog: React.FC<SettingsDialogProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const { theme, toggleTheme } = useTheme();
  const {
    availableModels,
    selectedModel,
    setSelectedModel,
    incognito,
    setIncognito,
    conversations,
  } = useChat();

  const [language, setLanguage] = useState('English (US)');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Dialog Window */}
      <div className="relative z-50 w-full max-w-2xl bg-white dark:bg-[#212121] border border-[#E5E7EB] dark:border-[#353535] rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[500px] text-[#202123] dark:text-[#ECECEC] animate-in fade-in zoom-in-95 duration-150">
        {/* Left Tab List */}
        <div className="w-full md:w-48 bg-[#F9F9F9] dark:bg-[#171717] border-b md:border-b-0 md:border-r border-[#E5E7EB] dark:border-[#353535] p-3 flex md:flex-col gap-1 flex-shrink-0">
          <div className="hidden md:flex items-center gap-2 px-3 py-2 mb-2 font-semibold text-xs tracking-tight">
            <FishyLogo size="xs" withText />
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
              activeTab === 'general'
                ? 'bg-[#E5E7EB] dark:bg-[#303030] text-[#202123] dark:text-[#ECECEC]'
                : 'text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#E5E7EB]/50 dark:hover:bg-[#252525]'
            }`}
          >
            <Sliders size={14} />
            <span>General</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('personalization')}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
              activeTab === 'personalization'
                ? 'bg-[#E5E7EB] dark:bg-[#303030] text-[#202123] dark:text-[#ECECEC]'
                : 'text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#E5E7EB]/50 dark:hover:bg-[#252525]'
            }`}
          >
            <Sparkles size={14} />
            <span>Personalization</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('advanced')}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
              activeTab === 'advanced'
                ? 'bg-[#E5E7EB] dark:bg-[#303030] text-[#202123] dark:text-[#ECECEC]'
                : 'text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#E5E7EB]/50 dark:hover:bg-[#252525]'
            }`}
          >
            <Shield size={14} />
            <span>Advanced</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-colors ${
              activeTab === 'about'
                ? 'bg-[#E5E7EB] dark:bg-[#303030] text-[#202123] dark:text-[#ECECEC]'
                : 'text-[#6B7280] dark:text-[#A1A1AA] hover:bg-[#E5E7EB]/50 dark:hover:bg-[#252525]'
            }`}
          >
            <Info size={14} />
            <span>About</span>
          </button>
        </div>

        {/* Right Tab Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] dark:border-[#353535]">
            <h3 className="text-sm font-semibold capitalize">{activeTab} Settings</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030] transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Panel */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
            {activeTab === 'general' && (
              <div className="space-y-5">
                {/* Theme Selector */}
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-[#202123] dark:text-[#ECECEC]">
                    Theme
                  </label>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] mb-2.5">
                    Select your preferred appearance for Fishy AI.
                  </p>
                  <div className="grid grid-cols-2 gap-2 max-w-sm">
                    <button
                      type="button"
                      onClick={() => theme !== 'light' && toggleTheme()}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium transition-colors ${
                        theme === 'light'
                          ? 'border-ocean-500 bg-ocean-50/50 text-ocean-700'
                          : 'border-[#E5E7EB] dark:border-[#353535] hover:bg-[#F4F4F4] dark:hover:bg-[#303030]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Sun size={15} /> Light
                      </span>
                      {theme === 'light' && <Check size={14} className="text-ocean-600" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => theme !== 'dark' && toggleTheme()}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-medium transition-colors ${
                        theme === 'dark'
                          ? 'border-ocean-500 bg-ocean-950/40 text-ocean-300'
                          : 'border-[#E5E7EB] dark:border-[#353535] hover:bg-[#F4F4F4] dark:hover:bg-[#303030]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Moon size={15} /> Dark
                      </span>
                      {theme === 'dark' && <Check size={14} className="text-ocean-400" />}
                    </button>
                  </div>
                </div>

                {/* Language Preference */}
                <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#353535]">
                  <label className="block text-xs font-semibold mb-1.5 text-[#202123] dark:text-[#ECECEC]">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full max-w-xs px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F4F4F4] dark:bg-[#303030] text-xs text-[#202123] dark:text-[#ECECEC] focus:outline-none"
                  >
                    <option>English (US)</option>
                    <option>English (UK)</option>
                    <option>Español</option>
                    <option>Français</option>
                    <option>Deutsch</option>
                    <option>日本語</option>
                  </select>
                </div>
              </div>
            )}

            {activeTab === 'personalization' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold mb-1 text-[#202123] dark:text-[#ECECEC]">
                    Default AI Model
                  </label>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] mb-3">
                    Choose which OpenRouter model powers responses by default.
                  </p>

                  <div className="space-y-2">
                    {availableModels.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => setSelectedModel(m.id)}
                        className={`flex items-start justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                          m.id === selectedModel
                            ? 'border-ocean-500 bg-ocean-50/40 dark:bg-ocean-950/30'
                            : 'border-[#E5E7EB] dark:border-[#353535] hover:bg-[#F9F9F9] dark:hover:bg-[#252525]'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-xs flex items-center gap-1.5">
                            <span>{m.name}</span>
                            {m.is_free && (
                              <span className="text-[9px] px-1 py-0.2 rounded font-mono bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400">
                                FREE
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] mt-0.5">
                            {m.description}
                          </p>
                        </div>
                        {m.id === selectedModel && (
                          <Check size={16} className="text-ocean-600 dark:text-ocean-400 mt-0.5 flex-shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'advanced' && (
              <div className="space-y-5">
                {/* Incognito Mode */}
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                  <div>
                    <div className="font-semibold text-xs text-[#202123] dark:text-[#ECECEC] flex items-center gap-1.5">
                      <EyeOff size={14} className="text-purple-600 dark:text-purple-400" />
                      <span>Incognito Session Mode</span>
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] mt-0.5">
                      When enabled, messages and intelligence metadata are never written to the
                      Neon PostgreSQL database.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIncognito(!incognito)}
                    className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      incognito ? 'bg-purple-600' : 'bg-[#E5E7EB] dark:bg-[#353535]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                        incognito ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Storage & Memory Info */}
                <div className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                  <div className="font-semibold text-xs text-[#202123] dark:text-[#ECECEC] mb-1">
                    Database Storage
                  </div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                    Persistent conversation history and Stage 1 classification telemetry are securely
                    stored in your managed Neon PostgreSQL instance. Currently managing{' '}
                    <strong>{conversations.length}</strong> active conversations.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                  <FishyLogo size="md" />
                  <div>
                    <div className="font-bold text-sm text-[#202123] dark:text-[#ECECEC]">
                      Fishy AI
                    </div>
                    <div className="text-[11px] text-ocean-600 dark:text-ocean-400 font-medium">
                      Your intelligent AI companion.
                    </div>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-[#6B7280] dark:text-[#A1A1AA] leading-relaxed">
                  <p>
                    <strong>Fishy AI</strong> is an intelligent conversational AI application powered by
                    OpenRouter. It uses a structured AI ingestion pipeline to understand user messages,
                    classify intent, assess risk, and generate context-aware responses.
                  </p>
                  <p>
                    <strong>Version:</strong> 1.0.0 (Production Release)
                  </p>
                  <p>
                    <strong>Architecture:</strong> React 18, Vite 5, TypeScript, Tailwind CSS, FastAPI,
                    Pydantic v2, SQLAlchemy 2.0 (asyncpg), OpenRouter API, and Neon PostgreSQL.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
