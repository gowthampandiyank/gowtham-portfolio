import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bot, RotateCcw, Send, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const suggestedQuestions = [
  'What GST responsibilities do you have?',
  'How do you reconcile GSTR-2B?',
  'What Excel and Power BI skills do you use?',
  'How can I contact you?',
];

export const PortfolioChatWidget: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        "Hi, I'm ASK ai. I can answer questions about Gowtham's GST, Excel, Power BI, experience and portfolio.",
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [messages, isSending, isOpen, prefersReducedMotion]);

  const clearHistory = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          "Hi, I'm ASK ai. I can answer questions about Gowtham's GST, Excel, Power BI, experience and portfolio.",
      },
    ]);
  };

  const sendMessage = async (messageText = input) => {
    const text = messageText.trim();
    if (!text || isSending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      if (!supabase) throw new Error('Supabase is not configured for ASK ai.');
      const { data, error } = await supabase.functions.invoke('portfolio-chat', {
        body: { messages: nextMessages },
      });
      if (error) throw error;
      if (typeof data?.reply !== 'string' || !data.reply.trim()) {
        throw new Error('The portfolio assistant returned an empty response.');
      }
      const reply = data.reply;
      setMessages((current) => [...current, { role: 'assistant', content: reply }]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: 'ASK ai is temporarily unavailable because the AI service could not complete this request. Please try again shortly.',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
            role="dialog"
            aria-label="ASK ai, portfolio assistant"
            className="fixed z-[80] bottom-[138px] right-3 left-3 sm:bottom-[78px] sm:right-5 sm:left-auto sm:w-[360px] h-[min(560px,calc(100dvh-170px))] sm:h-[560px] bg-white dark:bg-[#111111] border border-[#D9D9D5] dark:border-[#30302D] shadow-2xl flex flex-col"
          >
            <header className="h-14 px-4 flex items-center justify-between bg-[#F3F3F0] dark:bg-[#111111] text-[#111111] dark:text-white border-b border-[#E2E2DE] dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 flex items-center justify-center bg-[#E54835]">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider">ASK ai</h2>
                  <p className="text-[10px] text-[#666660] dark:text-white/60 font-mono">Portfolio assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={clearHistory}
                  className="p-2 text-[#666660] dark:text-white/70 hover:text-[#111111] dark:hover:text-white"
                  aria-label="Clear chat history"
                  title="Clear chat history"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-[#666660] dark:text-white/70 hover:text-[#111111] dark:hover:text-white"
                  aria-label="Close ASK ai"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 space-y-3" aria-live="polite">
              {messages.map((message, index) => (
                <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] px-3 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      message.role === 'user'
                        ? 'bg-[#111111] dark:bg-white text-white dark:text-[#111111]'
                        : 'bg-[#F3F3F0] dark:bg-[#1B1B18] text-[#333330] dark:text-[#EBEBE8] border border-[#E2E2DE] dark:border-[#30302D]'
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex justify-start">
                  <div className="px-3 py-3 bg-[#F3F3F0] dark:bg-[#1B1B18] border border-[#E2E2DE] dark:border-[#30302D] flex gap-1.5" aria-label="ASK ai is typing" role="status">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="w-1.5 h-1.5 bg-[#E54835]"
                        animate={prefersReducedMotion ? undefined : { opacity: [0.35, 1, 0.35] }}
                        transition={{ duration: 1, repeat: Infinity, delay: dot * 0.15 }}
                      />
                    ))}
                  </div>
                </div>
              )}
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {suggestedQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => void sendMessage(question)}
                      className="px-3 py-2 text-xs border border-[#D9D9D5] dark:border-[#30302D] text-[#555550] dark:text-[#BEBEB8] hover:border-[#E54835] hover:text-[#E54835]"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
              className="p-3 border-t border-[#E2E2DE] dark:border-[#30302D] flex gap-2 shrink-0"
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={1200}
                aria-label="Send message to ASK ai"
                placeholder="Ask about the portfolio..."
                className="min-w-0 flex-1 px-3 py-2.5 border border-[#D9D9D5] dark:border-[#30302D] bg-transparent text-sm text-[#111111] dark:text-white outline-none focus:border-[#E54835]"
              />
              <button
                type="submit"
                disabled={!input.trim() || isSending}
                className="w-11 h-11 flex items-center justify-center bg-[#E54835] text-white disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="fixed z-[79] right-3 bottom-20 sm:right-5 sm:bottom-5 h-12 px-4 flex items-center gap-2 bg-[#111111] dark:bg-[#E54835] text-white border border-white/10 shadow-xl"
        aria-label={isOpen ? 'Close ASK ai' : 'Open ASK ai'}
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
        <span className="text-xs font-bold uppercase tracking-wider">ASK ai</span>
      </button>
    </>
  );
};
