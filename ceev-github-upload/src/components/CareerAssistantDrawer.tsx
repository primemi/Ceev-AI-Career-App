import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type { ChatMessage, CvAnalysisResult, ParsedCv } from '../types/cv';
import {
  generateAssistantReply,
  QUICK_ASSISTANT_PROMPTS,
} from '../utils/careerAssistantEngine';
import { createSafeId } from '../utils/storageSafety';

interface CareerAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  documentId: string;
  fileName: string;
  targetRole: string;
  parsedCv: ParsedCv;
  analysis: CvAnalysisResult;
}

export function CareerAssistantDrawer({
  open,
  onClose,
  documentId,
  fileName,
  targetRole,
  parsedCv,
  analysis,
}: CareerAssistantDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const replyTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setMessages([]);
    setInputValue('');
    setIsThinking(false);
  }, [documentId]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, open]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sendQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isThinking) return;

    const userMsg: ChatMessage = {
      id: createSafeId('user'),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsThinking(true);

    if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
    replyTimerRef.current = window.setTimeout(() => {
      const reply = generateAssistantReply(trimmed, parsedCv, analysis, targetRole);
      const assistantMsg: ChatMessage = {
        id: createSafeId('asst'),
        role: 'assistant',
        content: reply.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedFollowUps: reply.suggestedFollowUps,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsThinking(false);
      replyTimerRef.current = null;
    }, 360);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(inputValue);
  };

  const handleCopyMessage = (msg: ChatMessage) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(msg.content).catch(() => {});
    }
    setCopiedId(msg.id);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="AI Career Assistant"
    >
      {/* Backdrop click target */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="flex-1"
      />

      {/* Drawer Panel */}
      <aside className="w-full max-w-lg bg-white h-full border-l border-slate-200 shadow-xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#235A84] shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">AI Career Assistant</h2>
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Context: {fileName} · {targetRole}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (replyTimerRef.current !== null) {
                    window.clearTimeout(replyTimerRef.current);
                    replyTimerRef.current = null;
                  }
                  setIsThinking(false);
                  setMessages([]);
                }}
                aria-label="Reset conversation"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Career Assistant"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Conversation Body */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {messages.length === 0 ? (
            <div className="space-y-5">
              <div className="bg-slate-50 rounded-xl border border-slate-200/70 p-4">
                <p className="text-sm font-medium text-slate-900">
                  Ask anything about your parsed CV
                </p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Responses reflect your live parsed sections, current CV score (
                  <span className="font-mono tabular-nums font-medium">{analysis.overallScore}/100</span>
                  ), and target role ({targetRole}).
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-2.5">Suggested questions</p>
                <div className="space-y-2">
                  {QUICK_ASSISTANT_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendQuestion(prompt)}
                      className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#235A84]/50 hover:bg-slate-50 text-xs sm:text-[13px] text-slate-800 transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#235A84] text-white'
                      : 'bg-slate-50 text-slate-800 border border-slate-200/80'
                  }`}
                >
                  {msg.content}
                </div>

                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="font-mono tabular-nums">{msg.timestamp}</span>
                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(msg)}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#1F7A5A]" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {msg.role === 'assistant' && msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {msg.suggestedFollowUps.map((followUp) => (
                      <button
                        key={followUp}
                        type="button"
                        onClick={() => sendQuestion(followUp)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#235A84]/50 hover:bg-slate-50 text-xs text-slate-700 transition-colors cursor-pointer"
                      >
                        {followUp}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {isThinking && (
            <div className="flex items-start">
              <div className="rounded-xl px-4 py-3 bg-slate-50 border border-slate-200/80 text-xs text-slate-500">
                Reviewing your parsed CV...
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="px-5 py-4 border-t border-slate-200 bg-white">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label htmlFor="career-assistant-input" className="sr-only">
              Ask the AI Career Assistant a question
            </label>
            <input
              id="career-assistant-input"
              type="text"
              placeholder="Ask about skills, missing keywords, or interviews..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 focus:border-[#235A84] bg-white"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isThinking}
              aria-label="Send message"
              className="p-2.5 rounded-lg bg-[#235A84] hover:bg-[#1B496C] disabled:opacity-40 text-white transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <p className="mt-2 text-[11px] text-slate-400">
            Responses are grounded in your active CV and selected target role.
          </p>
        </div>
      </aside>
    </div>
  );
}
