import { Bot, Lightbulb, RefreshCw, Send, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi, catalogApi, studentApi } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { PLATFORM_IMAGES } from '../data/visualAssets';
import type { ChatMessage, CollegeStats } from '../types';
import AiLimitationNotice from './AiLimitationNotice';
import { FormattedText, PageTransition } from './MotionPrimitives';
import SmartImage from './SmartImage';

const FAQ_CHIPS = [
  'What should I do next?',
  'Which colleges should I shortlist?',
  'What deadlines are approaching?',
  'Which course matches my career recommendation?',
  'Which entrance examinations should I prepare for?',
  'How can I improve my resume?'
];

export default function CounselorPage() {
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [geminiLive, setGeminiLive] = useState<boolean | null>(null);
  const [collegeStats, setCollegeStats] = useState<CollegeStats | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    authApi
      .health()
      .then((h) => setGeminiLive(Boolean(h?.gemini_configured)))
      .catch(() => setGeminiLive(false));
    catalogApi
      .collegeStats()
      .then(setCollegeStats)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    studentApi
      .chatHistory()
      .then((res) => setMessages(res.messages))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load chat'))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const send = async (text?: string) => {
    const clean = (text ?? input).trim();
    if (!clean || sending) return;
    setError('');
    setInput('');
    setMessages((prev) => [...prev, { id: `tmp-${Date.now()}`, role: 'user', content: clean }]);
    setSending(true);
    try {
      const { reply } = await studentApi.sendChat(clean);
      setMessages((prev) => [...prev, reply]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reach counselor');
    } finally {
      setSending(false);
    }
  };

  const handleReset = async () => {
    setError('');
    try {
      await studentApi.clearChat();
      setMessages([]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reset counselor chat');
    }
  };

  return (
    <PageTransition className="p-6 lg:p-8 max-w-5xl mx-auto space-y-5">
      {/* Header matching screenshot 15 */}
      <div className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <SmartImage
            src={PLATFORM_IMAGES.counselorAssistant.src}
            alt={PLATFORM_IMAGES.counselorAssistant.alt}
            aspectClass="aspect-square"
            width={256}
            height={256}
            className="w-12 h-12 rounded-2xl border border-indigo-500/40 shrink-0 shadow"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-white">Gemini AI Career Counselor</h1>
              <span className={`w-2 h-2 rounded-full ${geminiLive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${
                  geminiLive
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                }`}
              >
                {geminiLive ? 'LIVE GEMINI 2.5 ACTIVE' : 'LOCAL GROUNDED FALLBACK (NO API KEY)'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Context-aware advisor calibrated with your saved profile, Random Forest predictions, saved items, projects, deadlines, and {collegeStats?.total ?? 513} Indian college benchmarks ({collegeStats?.verified_count ?? 240} verified).
            </p>
          </div>
        </div>

        <button
          onClick={handleReset}
          className="px-3.5 py-2 rounded-xl bg-[#070b20] border border-indigo-900/70 hover:border-sky-400 text-xs text-slate-200 inline-flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reset View
        </button>
      </div>

      {/* Frequently Inquired Questions */}
      <div className="space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          FREQUENTLY INQUIRED QUESTIONS:
        </div>
        <div className="flex flex-wrap gap-2">
          {FAQ_CHIPS.map((q) => (
            <button
              key={q}
              onClick={() => send(q)}
              className="px-3 py-1.5 rounded-full bg-[#0b102c] border border-indigo-900/70 hover:border-cyan-400/60 text-xs text-slate-200 inline-flex items-center gap-1.5 transition"
            >
              <Lightbulb className="w-3.5 h-3.5 text-sky-400" />
              {q}
            </button>
          ))}
        </div>
      </div>

      <AiLimitationNotice variant="counselor" />

      {/* Chat Container */}
      <div className="rounded-2xl bg-[#0b102c] border border-indigo-900/70 flex flex-col h-[460px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {loading ? (
            <div className="text-xs text-slate-400">Loading counselor session...</div>
          ) : !user ? (
            <div className="p-5 rounded-2xl bg-[#0e1435] border border-indigo-900/60 max-w-xl space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-violet-600/30 text-violet-300 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  Welcome to the AI Academic &amp; Career Counselor! Please log in to enable profile-aware guidance grounded with your marks, predicted careers, and college benchmarks.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold"
                >
                  Sign In to Continue
                </button>
                <button
                  onClick={() => loginDemo('student')}
                  className="px-4 py-2 rounded-xl bg-[#070b20] border border-indigo-800 text-sky-300 text-xs font-semibold"
                >
                  Quick Demo Student
                </button>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[#0e1435] border border-indigo-900/60 max-w-xl space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-violet-600/30 text-violet-300 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  Welcome to the AI Academic &amp; Career Counselor! Your session is grounded with your saved profile, Random Forest predictions, bookmarked colleges &amp; courses, projects, internships, roadmap, resume readiness, deadlines, and {collegeStats?.total ?? 513} Indian college benchmarks ({collegeStats?.verified_count ?? 240} verified). Ask any question below.
                </p>
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                SUGGESTED INQUIRIES:
              </div>
              <div className="flex flex-wrap gap-2">
                {FAQ_CHIPS.slice(0, 3).map((q) => (
                  <button
                    key={q}
                    onClick={() => send(q)}
                    className="px-3 py-1.5 rounded-full bg-[#070b20] border border-indigo-800/70 hover:border-sky-400 text-[11px] text-sky-300"
                  >
                    {q} &gt;
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-violet-600/25 text-violet-300 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[#070b20] border border-indigo-900/70 text-slate-200'
                  }`}
                >
                  {m.role === 'assistant' ? <FormattedText text={m.content} /> : m.content}
                  {m.provider && m.role === 'assistant' && (
                    <div className="text-[10px] text-slate-500 mt-1.5">Engine: {m.provider}</div>
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))
          )}
          {sending && <div className="text-xs text-slate-400">Gemini counselor is thinking...</div>}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-4 mb-2 p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="p-3.5 border-t border-indigo-950 bg-[#070b20] flex gap-2"
        >
          <input
            type="text"
            aria-label="Ask AI career counselor"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about next steps, saved colleges, deadlines, resumes, JEE/NEET, or skill gaps..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#0b102c] border border-indigo-900/70 text-xs text-white focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </PageTransition>
  );
}
