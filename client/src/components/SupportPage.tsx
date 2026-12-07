import { HelpCircle, MessageSquarePlus, Send, Star, ThumbsUp } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { studentApi } from '../api/http';
import type { StudentEvaluation, SupportTicket } from '../types';
import { Button3D, PageTransition } from './MotionPrimitives';

export default function SupportPage() {
  const [tab, setTab] = useState<'tickets' | 'evaluation'>('tickets');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [evaluations, setEvaluations] = useState<StudentEvaluation[]>([]);
  const [category, setCategory] = useState<'query' | 'complaint' | 'feedback'>('query');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Structured Student Feedback & Evaluation state
  const [targetType, setTargetType] = useState<'prediction' | 'counselor' | 'roadmap' | 'platform'>('prediction');
  const [rating, setRating] = useState<number>(5);
  const [helpfulAccuracy, setHelpfulAccuracy] = useState<'accurate' | 'partially_accurate' | 'needs_improvement'>('accurate');
  const [outcomeStatus, setOutcomeStatus] = useState<'exploring' | 'shortlisting' | 'applied' | 'enrolled'>('shortlisting');
  const [evalComment, setEvalComment] = useState('');
  const [evalSubmitting, setEvalSubmitting] = useState(false);

  const loadData = () => {
    studentApi.tickets().then((res) => setTickets(res.tickets)).catch(() => {});
    studentApi.evaluations().then((res) => setEvaluations(res.evaluations)).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice('');
    setError('');
    try {
      await studentApi.createTicket({ category, subject, message });
      setSubject('');
      setMessage('');
      setNotice('Support ticket submitted! Counselors & Admins will reply shortly.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitEval = async (e: FormEvent) => {
    e.preventDefault();
    setEvalSubmitting(true);
    setNotice('');
    setError('');
    try {
      await studentApi.submitEvaluation({
        target_type: targetType,
        rating,
        helpful_accuracy: helpfulAccuracy,
        outcome_status: outcomeStatus,
        comment: evalComment
      });
      setEvalComment('');
      setNotice('Thank you! Your evaluation was recorded to improve CareerAI quality.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to submit evaluation');
    } finally {
      setEvalSubmitting(false);
    }
  };

  return (
    <PageTransition className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-sky-400" />
            Support Queries, Feedback &amp; AI Evaluation
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Submit questions about entrance exams or college verification, and rate recommendation accuracy.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('tickets')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'tickets'
                ? 'bg-indigo-600 text-white'
                : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
            }`}
          >
            Queries &amp; Tickets ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('evaluation')}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              tab === 'evaluation'
                ? 'bg-indigo-600 text-white'
                : 'bg-[#0b102c] border border-indigo-900/70 text-slate-300 hover:text-white'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            Feedback &amp; Ratings ({evaluations.length})
          </button>
        </div>
      </div>

      {notice && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{notice}</div>}
      {error && <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">{error}</div>}

      {tab === 'tickets' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSubmit} className="lg:col-span-5 min-w-0 p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 h-fit">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-sky-400" />
              New Query / Complaint
            </h2>

            <div>
              <label htmlFor="support-category" className="block text-xs text-slate-300 mb-1">Category</label>
              <select
                id="support-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as 'query' | 'complaint' | 'feedback')}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                <option value="query">Academic / Admission Query</option>
                <option value="complaint">Data / Platform Complaint</option>
                <option value="feedback">General Feedback</option>
              </select>
            </div>
            <div>
              <label htmlFor="support-subject" className="block text-xs text-slate-300 mb-1">Subject</label>
              <input
                id="support-subject"
                type="text"
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Clarify B.Tech fee verification"
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="support-message" className="block text-xs text-slate-300 mb-1">Message</label>
              <textarea
                id="support-message"
                rows={4}
                required
                minLength={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question or issue..."
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              />
            </div>

            <Button3D
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-400 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Submitting...' : 'Submit Ticket'}
            </Button3D>
          </form>

          <div className="lg:col-span-7 min-w-0 space-y-3">
            <h2 className="text-base font-bold text-white">Your Tickets ({tickets.length})</h2>
            {tickets.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-xs text-slate-400 text-center">
                No support tickets submitted yet.
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{t.subject}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        t.status === 'resolved'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : t.status === 'in_progress'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-sky-500/15 text-sky-300'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{t.message}</p>
                  {t.admin_reply && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200">
                      <strong>Admin Reply ({t.replied_by}):</strong> {t.admin_reply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSubmitEval} className="lg:col-span-5 min-w-0 p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4 h-fit">
            <h2 className="text-base font-bold text-white">Rate CareerAI Guidance Quality</h2>

            <div>
              <label htmlFor="eval-feature" className="block text-xs text-slate-300 mb-1">Feature Evaluated</label>
              <select
                id="eval-feature"
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as typeof targetType)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                <option value="prediction">Random Forest Career Prediction</option>
                <option value="counselor">Gemini AI Career Counselor</option>
                <option value="roadmap">7-Stage Career Roadmap</option>
                <option value="platform">Overall CareerAI Ecosystem</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Overall Satisfaction ({rating}/5)</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`Rate ${n} stars`}
                    className={`p-2 rounded-xl border transition ${
                      rating >= n
                        ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                        : 'bg-[#070b20] border-indigo-900/70 text-slate-500'
                    }`}
                  >
                    <Star className="w-4 h-4" fill={rating >= n ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="eval-accuracy" className="block text-xs text-slate-300 mb-1">Perceived Accuracy &amp; Helpfulness</label>
              <select
                id="eval-accuracy"
                value={helpfulAccuracy}
                onChange={(e) => setHelpfulAccuracy(e.target.value as typeof helpfulAccuracy)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                <option value="accurate">Accurate &amp; Relevant to My Profile</option>
                <option value="partially_accurate">Partially Useful</option>
                <option value="needs_improvement">Needs Improvement</option>
              </select>
            </div>

            <div>
              <label htmlFor="eval-outcome" className="block text-xs text-slate-300 mb-1">Current Academic / Admission Outcome</label>
              <select
                id="eval-outcome"
                value={outcomeStatus}
                onChange={(e) => setOutcomeStatus(e.target.value as typeof outcomeStatus)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              >
                <option value="exploring">Exploring Streams &amp; Careers</option>
                <option value="shortlisting">Shortlisting Colleges / Exams</option>
                <option value="applied">Submitted Entrance / College Applications</option>
                <option value="enrolled">Enrolled / Admission Confirmed</option>
              </select>
            </div>

            <div>
              <label htmlFor="eval-comment" className="block text-xs text-slate-300 mb-1">Notes &amp; Suggestions</label>
              <textarea
                id="eval-comment"
                rows={3}
                value={evalComment}
                onChange={(e) => setEvalComment(e.target.value)}
                placeholder="Share what worked well or what data you'd like expanded..."
                className="w-full px-3 py-2.5 rounded-xl bg-[#070b20] border border-indigo-900/70 text-xs text-white"
              />
            </div>

            <Button3D
              type="submit"
              disabled={evalSubmitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white text-xs font-semibold"
            >
              {evalSubmitting ? 'Recording...' : 'Submit Structured Evaluation'}
            </Button3D>
          </form>

          <div className="lg:col-span-7 min-w-0 space-y-3">
            <h2 className="text-base font-bold text-white">Your Submitted Evaluations ({evaluations.length})</h2>
            {evaluations.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#0b102c] border border-indigo-900/70 text-xs text-slate-400 text-center">
                No structured evaluations submitted yet. Rate any CareerAI module on the left!
              </div>
            ) : (
              evaluations.map((ev) => (
                <div key={ev.id} className="p-5 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white uppercase">{ev.target_type}</span>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-amber-300 font-bold">{'★'.repeat(ev.rating)}{'☆'.repeat(5 - ev.rating)}</span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 text-[10px]">
                        {ev.helpful_accuracy.replace('_', ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px]">
                        {ev.outcome_status}
                      </span>
                    </div>
                  </div>
                  {ev.comment && <p className="text-xs text-slate-300">{ev.comment}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
