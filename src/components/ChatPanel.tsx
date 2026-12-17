import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessagesSquare, SendHorizontal, Shield, X } from 'lucide-react';
import type { ChatMessage, SessionPhase } from '../types/matchmaking';

const ICEBREAKERS = ['Hey! Where are you from?', 'What are you working on?', 'Favorite movie lately?'];

interface ChatPanelProps {
  phase: SessionPhase;
  messages: ChatMessage[];
  strangerTyping: boolean;
  onSendMessage: (text: string) => boolean;
  onTyping: (isTyping: boolean) => void;
  onClose?: () => void;
}

export function ChatPanel({
  phase,
  messages,
  strangerTyping,
  onSendMessage,
  onTyping,
  onClose,
}: ChatPanelProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const canChat = phase === 'connected';

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, strangerTyping]);

  useEffect(() => {
    if (phase === 'idle' || phase === 'searching') {
      setInput('');
    }
  }, [phase]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canChat || !input.trim()) return;
    if (onSendMessage(input)) {
      setInput('');
      if (typingTimerRef.current !== null) {
        window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }
  };

  const handleInputChange = (value: string) => {
    setInput(value);
    if (!canChat) return;
    onTyping(value.trim().length > 0);
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = window.setTimeout(() => {
      onTyping(false);
    }, 1500);
  };

  return (
    <aside className="flex h-full min-h-0 flex-col overflow-hidden rounded-3xl border border-slate-900/12 bg-white/95 shadow-2xl shadow-slate-900/10 backdrop-blur-2xl transition-colors dark:border-white/12 dark:bg-slate-900/95 dark:shadow-black/60">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-900/8 px-4 py-2.5 sm:py-3 dark:border-white/10">
        <div>
          <h2 className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Live Chat
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Private &amp; ephemeral — clears when you leave
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-500/25 dark:text-emerald-300">
            <Shield className="h-3 w-3" /> Private
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-900/10 bg-slate-100/80 text-slate-600 transition hover:bg-slate-200 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="custom-scroll min-h-0 flex-1 touch-pan-y space-y-2.5 overflow-y-auto overscroll-contain p-3.5 sm:p-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/15 via-amber-500/15 to-cyan-500/15 text-cyan-600 dark:text-cyan-300">
              <MessagesSquare className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {phase === 'searching'
                ? 'Waiting for a stranger...'
                : phase === 'connecting'
                  ? 'Connecting chat...'
                  : 'Instant stranger chat'}
            </p>
            <p className="mt-1 max-w-[240px] text-xs text-slate-500 dark:text-slate-400">
              Send a message as soon as you match with someone.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.sender === 'system') {
              return (
                <div key={msg.id} className="flex justify-center py-1">
                  <span className="rounded-full bg-slate-900/5 px-3 py-1 text-center text-[11px] font-medium text-slate-600 dark:bg-white/8 dark:text-slate-300">
                    {msg.text}
                  </span>
                </div>
              );
            }

            const isMe = msg.sender === 'me';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm ${
                    isMe
                      ? 'bg-prism-gradient rounded-br-sm font-medium text-white shadow-cyan-500/15'
                      : 'rounded-bl-sm border border-slate-900/8 bg-slate-100 text-slate-900 dark:border-white/10 dark:bg-slate-800/90 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            );
          })
        )}

        {strangerTyping && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-500 [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-amber-500" />
            </span>
            Stranger is typing...
          </div>
        )}
      </div>

      {/* Quick Icebreakers when connected & chat is fresh */}
      {canChat && messages.filter((m) => m.sender !== 'system').length === 0 && (
        <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-slate-900/6 px-3.5 pt-2.5 dark:border-white/8">
          {ICEBREAKERS.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => onSendMessage(starter)}
              className="rounded-full border border-slate-900/10 bg-slate-100/80 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-cyan-500/40 hover:text-cyan-700 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:text-cyan-300"
            >
              {starter}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-center gap-2 border-t border-slate-900/8 p-2.5 sm:p-3 dark:border-white/10"
      >
        <input
          type="text"
          value={input}
          disabled={!canChat}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={
            canChat ? 'Say something to stranger...' : 'Match to start chatting'
          }
          className="flex-1 rounded-xl border border-slate-900/10 bg-slate-100/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-55 dark:border-white/10 dark:bg-slate-950/60 dark:text-white"
        />
        <button
          type="submit"
          disabled={!canChat || !input.trim()}
          aria-label="Send message"
          className="bg-prism-gradient bg-prism-gradient-hover inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md shadow-cyan-500/20 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <SendHorizontal className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}
