import React from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  Tag,
  Gauge,
  Flag,
  Brain,
  Hash,
  Sparkles,
  Layers,
} from 'lucide-react';
import { Classification, TokenUsage } from '../../types';

interface IntelligenceDetailsProps {
  isOpen: boolean;
  onClose: () => void;
  classification: Classification | null;
  tokenUsage: TokenUsage | null;
  activeModel?: string;
}

export const IntelligenceDetails: React.FC<IntelligenceDetailsProps> = ({
  isOpen,
  onClose,
  classification,
  tokenUsage,
  activeModel,
}) => {
  if (!isOpen) return null;

  const getRiskColor = (risk?: string) => {
    switch (risk) {
      case 'Low':
        return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40';
      case 'Medium':
        return 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-800/40';
      case 'High':
        return 'text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400 border-orange-200 dark:border-orange-800/40';
      case 'Critical':
        return 'text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400 border-red-200 dark:border-red-800/40';
      default:
        return 'text-[#6B7280] bg-[#F4F4F4] dark:bg-[#303030] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#353535]';
    }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'Low':
        return 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40';
      case 'Normal':
        return 'text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-800/40';
      case 'High':
        return 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-800/40';
      case 'Urgent':
        return 'text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400 border-red-200 dark:border-red-800/40';
      default:
        return 'text-[#6B7280] bg-[#F4F4F4] dark:bg-[#303030] dark:text-[#A1A1AA] border-[#E5E7EB] dark:border-[#353535]';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative z-50 w-full max-w-md h-full bg-white dark:bg-[#212121] border-l border-[#E5E7EB] dark:border-[#353535] shadow-2xl flex flex-col text-[#202123] dark:text-[#ECECEC] animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5E7EB] dark:border-[#353535]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-ocean-50 dark:bg-ocean-950/50 text-ocean-600 dark:text-ocean-400">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold tracking-tight">Intelligence Details</h3>
              <p className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA]">
                Stage 1 Ingestion Firewall Telemetry
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#A1A1AA] hover:text-[#202123] dark:hover:text-[#ECECEC] hover:bg-[#F4F4F4] dark:hover:bg-[#303030] transition-colors"
          >
            <X size={17} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {classification ? (
            <>
              {/* Intent Card */}
              <div className="p-4 rounded-2xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA]">
                    Detected Intent
                  </span>
                  <span className="text-xs font-bold text-ocean-600 dark:text-ocean-400 font-mono">
                    {Math.round(classification.confidence_score * 100)}% Confidence
                  </span>
                </div>

                <div className="text-base font-semibold text-[#202123] dark:text-[#ECECEC] flex items-center gap-2">
                  <Tag size={16} className="text-ocean-500" />
                  <span>{classification.intent}</span>
                </div>

                <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-2 leading-relaxed">
                  {classification.classification_reason}
                </p>
              </div>

              {/* Assessment Grid */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-2.5">
                  Security & Priority Matrix
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] block mb-1">
                      Risk Profile
                    </span>
                    <span
                      className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getRiskColor(
                        classification.risk_level
                      )}`}
                    >
                      {classification.risk_level}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] block mb-1">
                      Priority
                    </span>
                    <span
                      className={`inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-md border uppercase tracking-wider ${getPriorityColor(
                        classification.priority
                      )}`}
                    >
                      {classification.priority}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] block mb-1">
                      User Sentiment
                    </span>
                    <span className="font-semibold text-xs text-[#202123] dark:text-[#ECECEC]">
                      {classification.sentiment}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#353535] bg-[#F9F9F9] dark:bg-[#171717]">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#A1A1AA] block mb-1">
                      Human Review
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold text-xs ${
                        classification.requires_human_review
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-[#6B7280] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {classification.requires_human_review ? (
                        <>
                          <ShieldAlert size={13} /> Required
                        </>
                      ) : (
                        <>
                          <ShieldCheck size={13} className="text-emerald-500" /> Automated
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Extracted Entities */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-2 flex items-center justify-between">
                  <span>Extracted Parameters</span>
                  <span className="font-normal font-mono">
                    {Object.keys(classification.extracted_entities || {}).length} detected
                  </span>
                </h4>

                {Object.keys(classification.extracted_entities || {}).length > 0 ? (
                  <div className="border border-[#E5E7EB] dark:border-[#353535] rounded-xl overflow-hidden divide-y divide-[#E5E7EB] dark:divide-[#353535]">
                    {Object.entries(classification.extracted_entities).map(([key, val]) => (
                      <div key={key} className="p-2.5 flex items-center justify-between gap-2">
                        <span className="font-mono text-[#6B7280] dark:text-[#A1A1AA]">{key}</span>
                        <span className="font-mono font-medium text-[#202123] dark:text-[#ECECEC] truncate max-w-[200px]">
                          {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl border border-dashed border-[#E5E7EB] dark:border-[#353535] text-center text-[#6B7280] dark:text-[#A1A1AA]">
                    No discrete entity parameters in this message.
                  </div>
                )}
              </div>

              {/* Model & Tokens */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] dark:text-[#A1A1AA] mb-2">
                  Model & Token Metrics
                </h4>
                <div className="border border-[#E5E7EB] dark:border-[#353535] rounded-xl p-3.5 space-y-2.5 bg-[#F9F9F9]/50 dark:bg-[#171717]/50">
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B7280] dark:text-[#A1A1AA]">Active Model</span>
                    <span className="font-mono font-medium text-[#202123] dark:text-[#ECECEC] truncate max-w-[180px]">
                      {activeModel || classification.model || 'OpenRouter'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#6B7280] dark:text-[#A1A1AA]">Ingestion Tokens (In)</span>
                    <span className="font-mono font-medium text-[#202123] dark:text-[#ECECEC]">
                      {tokenUsage?.input_tokens ?? '~'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#6B7280] dark:text-[#A1A1AA]">Generated Tokens (Out)</span>
                    <span className="font-mono font-medium text-[#202123] dark:text-[#ECECEC]">
                      {tokenUsage?.output_tokens ?? '~'}
                    </span>
                  </div>

                  {tokenUsage && (
                    <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#353535] text-[11px] text-[#6B7280] dark:text-[#A1A1AA] flex justify-between">
                      <span>Classification / Reply</span>
                      <span className="font-mono">
                        {tokenUsage.classification.output_tokens} / {tokenUsage.reply.output_tokens}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-[#6B7280] dark:text-[#A1A1AA]">
              <Layers size={32} className="mx-auto mb-3 opacity-40" />
              <p className="font-medium text-xs text-[#202123] dark:text-[#ECECEC] mb-1">
                No active message selected
              </p>
              <p className="text-[11px] max-w-xs mx-auto">
                Click &ldquo;Intelligence Details&rdquo; below any assistant response to view its
                structured ingestion analysis.
              </p>
            </div>
          )}
        </div>

        {/* Footer Note */}
        <div className="p-4 border-t border-[#E5E7EB] dark:border-[#353535] text-[11px] text-[#6B7280] dark:text-[#A1A1AA] bg-[#F9F9F9]/80 dark:bg-[#171717]/80">
          <p className="flex items-center gap-1.5">
            <ShieldCheck size={13} className="text-ocean-500 flex-shrink-0" />
            <span>Structured ingestion and Pydantic validation active.</span>
          </p>
        </div>
      </div>
    </div>
  );
};
