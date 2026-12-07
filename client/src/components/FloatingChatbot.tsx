import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bot, MessageSquare, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi, catalogApi, studentApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import type { ChatMessage } from '../types';
import { FormattedText } from './MotionPrimitives';

export default function FloatingChatbot() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! Ask me about your Random Forest predictions, Class 10th/12th streams, KARE & 513 colleges, or skill gaps.'
    }
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [geminiLive, setGeminiLive] = useState(false);
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  useEffect(() => {
    authApi
      .health()
      .then((h) => setGeminiLive(Boolean(h?.gemini_configured)))
      .catch(() => setGeminiLive(false));
  }, []);

  const send = async (text?: string) => {
    const clean = (text ?? input).trim();
    if (!clean || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: clean }]);
    setSending(true);
    try {
      const { reply } = user
        ? await studentApi.sendChat(clean)
        : await catalogApi.counselorPreview(clean);
      setMessages((prev) => [...prev, reply]);
    } catch (err: unknown) {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: 'assistant', content: err instanceof Error ? err.message : 'Unable to reach Gemini Counselor.' }
      ]);
    } finally {
      setSending(false);
    }
  };

  if (location.pathname === '/counselor') {
    return null;
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 16, scale: 0.96 }}
            className="fixed bottom-20 right-4 sm:right-5 z-50 w-[min(380px,calc(100vw-2rem))] rounded-2xl bg-[#0c1130] border border-indigo-500/40 shadow-2xl overflow-hidden flex flex-col max-h-[75vh] sm:max-h-[480px]"
          >
            <div className="px-4 py-3 bg-gradient-to-r from-violet-600/30 to-cyan-600/20 border-b border-indigo-900/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-sky-400" />
                <span className="text-xs font-bold text-white">
                  {geminiLive ? 'Gemini 2.5 AI (Live)' : 'AI Counselor (Grounded Local)'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setOpen(false);
                    navigate('/counselor');
                  }}
                  className="text-[11px] text-sky-300 hover:text-white underline"
                >
                  Full View
                </button>
                <button
                  type="button"
                  aria-label="Close counselor popup"
                  onClick={() => setOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-xl leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-[#080c24] border border-indigo-900/70 text-slate-200'
                    }`}
                  >
                    {m.role === 'assistant' ? <FormattedText text={m.content} /> : m.content}
                    {m.provider && m.role === 'assistant' && (
                      <div className="text-[10px] text-slate-400 mt-1">
                        Mode: {m.provider.startsWith('google-gemini') ? m.provider : `Local Grounded Fallback (${m.provider})`}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {sending && <div className="text-slate-400 text-[11px]">Gemini counselor is responding...</div>}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="p-2.5 border-t border-indigo-950 flex gap-2 bg-[#080c24]"
            >
              <input
                type="text"
                aria-label="Ask a career or college question"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a career or college question..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#0e1435] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={!input.trim() || sending}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label="Open AI Counselor"
        title="Ask AI Counselor"
        onClick={() => setOpen((o) => !o)}
        whileHover={reduce ? undefined : { scale: 1.05, y: -2 }}
        whileTap={reduce ? undefined : { scale: 0.96 }}
        className="fixed bottom-4 right-4 z-40 w-12 h-12 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2.5 rounded-full bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold flex items-center justify-center sm:gap-2 shadow-[0_8px_24px_rgba(109,40,217,0.45)]"
      >
        <MessageSquare className="w-5 h-5 sm:w-4 sm:h-4" />
        <span className="hidden sm:inline">Ask AI Counselor</span>
      </motion.button>
    </>
  );
}
