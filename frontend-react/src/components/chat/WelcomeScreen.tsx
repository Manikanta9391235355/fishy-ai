import React from 'react';
import { FishyLogo } from '../ui/FishyLogo';
import {
  Code,
  Sparkles,
  PenLine,
  Lightbulb,
  Compass,
  Boxes,
} from 'lucide-react';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
}

const SUGGESTIONS = [
  {
    icon: Compass,
    label: 'Explain something complex',
    prompt: 'Can you explain quantum computing and superposition in simple, intuitive terms?',
  },
  {
    icon: PenLine,
    label: 'Help me write something',
    prompt: 'Help me draft a polite, professional follow-up email after a product demo.',
  },
  {
    icon: Boxes,
    label: 'Build an AI application',
    prompt: 'How do I architect a production-ready AI agent with structured ingestion and streaming?',
  },
  {
    icon: Lightbulb,
    label: 'Analyze an idea',
    prompt: 'Analyze the pros and cons of migrating from a monolithic database to a serverless DB like Neon.',
  },
  {
    icon: Code,
    label: 'Write Python code',
    prompt: 'Write an asynchronous Python function using httpx to stream Server-Sent Events with error retries.',
  },
  {
    icon: Sparkles,
    label: 'Brainstorm a project',
    prompt: 'Brainstorm 5 innovative B2B SaaS ideas using generative AI and real-time voice or vision.',
  },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSelectPrompt }) => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center max-w-chat mx-auto px-4 py-8 text-center my-auto animate-in fade-in duration-300">
      {/* Brand Icon */}
      <div className="mb-5">
        <FishyLogo size="lg" />
      </div>

      {/* Welcome Heading */}
      <h1 className="text-2xl sm:text-3xl font-semibold text-[#202123] dark:text-[#ECECEC] tracking-tight mb-2">
        How can I help you today?
      </h1>

      {/* Supporting text */}
      <p className="text-sm sm:text-base text-[#6B7280] dark:text-[#A1A1AA] max-w-md mx-auto mb-8 leading-relaxed">
        I&apos;m Fishy AI. Ask me anything, explore an idea, or let&apos;s build something together.
      </p>

      {/* Suggestion Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 w-full text-left">
        {SUGGESTIONS.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex flex-col justify-between p-3.5 rounded-2xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9]/60 dark:bg-[#171717]/60 hover:bg-[#F4F4F4] dark:hover:bg-[#303030] hover:border-ocean-500/40 dark:hover:border-ocean-500/40 transition-all text-left shadow-none"
            >
              <div className="flex items-center gap-2 mb-1.5 text-ocean-600 dark:text-ocean-400">
                <Icon size={16} />
                <span className="text-xs font-medium text-[#202123] dark:text-[#ECECEC] group-hover:text-ocean-600 dark:group-hover:text-ocean-400 transition-colors">
                  {item.label}
                </span>
              </div>
              <p className="text-[12px] text-[#6B7280] dark:text-[#A1A1AA] line-clamp-2 leading-relaxed">
                {item.prompt}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
