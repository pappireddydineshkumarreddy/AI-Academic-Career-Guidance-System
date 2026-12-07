import { AlertTriangle, ShieldCheck } from 'lucide-react';

export default function AiLimitationNotice({
  variant = 'ml',
  className = ''
}: {
  variant?: 'ml' | 'counselor' | 'financial';
  className?: string;
}) {
  const copy =
    variant === 'counselor'
      ? {
          title: 'AI Counselor Scope & Limitations',
          bullets: [
            'Guidance reflects your saved profile and Random Forest output — it does not hold live university seat matrices, quota cutoffs, or counselling allotment rounds.',
            'Treat salary ranges, entrance dates, and fee waivers as advisory summaries; always complete final verification and applications on official portals.'
          ]
        }
      : variant === 'financial'
        ? {
            title: 'Scholarship & Financial Planning Disclaimer',
            bullets: [
              'Total cost, scholarship offsets, and monthly EMI projections are deterministic planning estimates based on your inputs.',
              'Final family income limits, caste/domicile rules, hostel revisions, and bank interest slabs must be confirmed on official NSP, AICTE, institutional, or bank websites.'
            ]
          }
        : {
            title: 'Random Forest Model Scope & Honest Limitations',
            bullets: [
              'Probabilities come from a Scikit-Learn Random Forest classifier trained on 4,800 synthetic aptitude profiles across 12 broad tracks — not actual historical placement or admission outcomes.',
              'The model cannot predict JEE/NEET percentile cutoffs, state reservation quotas, seat availability, or financial aid; use results alongside Entrance Exams, Fee Planner, and Official Portals.'
            ]
          };

  return (
    <div
      className={`p-4 rounded-2xl bg-amber-500/8 border border-amber-400/30 text-xs space-y-1.5 ${className}`}
      role="note"
      aria-label={copy.title}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="font-bold text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          {copy.title}
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
          <ShieldCheck className="w-3 h-3" /> Transparent Guidance Notice
        </span>
      </div>
      <ul className="space-y-1 text-[11px] text-slate-300 leading-relaxed pl-5 list-disc">
        {copy.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
    </div>
  );
}
