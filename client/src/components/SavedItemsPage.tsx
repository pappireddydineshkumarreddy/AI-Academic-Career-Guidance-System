import { ArrowRight, Bookmark, Clock, History, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { PredictionRecord, SavedItem } from '../types';
import { PageTransition } from './MotionPrimitives';

export default function SavedItemsPage({
  savedItems,
  predictions,
  onRemoveSaved
}: {
  savedItems: SavedItem[];
  predictions: PredictionRecord[];
  onRemoveSaved: (itemType: 'career' | 'college' | 'course', itemId: string) => void;
}) {
  const navigate = useNavigate();

  const openSavedItem = (item: SavedItem) => {
    if (item.item_type === 'college') {
      navigate(`/colleges?q=${encodeURIComponent(item.notes || '')}`);
    } else if (item.item_type === 'course') {
      const idParam = /^\d+$/.test(item.item_id) ? `/course-comparison?ids=${item.item_id}` : `/courses?q=${encodeURIComponent(item.notes || '')}`;
      navigate(idParam);
    } else {
      navigate('/comparison');
    }
  };
  return (
    <PageTransition className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <Bookmark className="w-6 h-6 text-amber-400" />
          Saved Guidance &amp; Prediction History
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Your bookmarked colleges, courses, careers, and past Scikit-learn Random Forest predictions.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-amber-400" />
            Bookmarked Items ({savedItems.length})
          </h2>
          {savedItems.length === 0 ? (
            <p className="text-xs text-slate-400">No saved colleges or courses yet.</p>
          ) : (
            <div className="space-y-2.5">
              {savedItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 flex items-center justify-between gap-3"
                >
                  <div>
                    <span className="text-[10px] uppercase font-bold text-sky-400">{item.item_type}</span>
                    <div className="text-xs font-semibold text-white">{item.notes || item.item_id}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openSavedItem(item)}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-sky-300 hover:bg-indigo-600/35 text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      Open <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove saved ${item.item_type}`}
                      onClick={() => onRemoveSaved(item.item_type, item.item_id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-[#0b102c] border border-indigo-900/70 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-sky-400" />
            Random Forest Prediction History ({predictions.length})
          </h2>
          {predictions.length === 0 ? (
            <p className="text-xs text-slate-400">No predictions recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {predictions.map((p) => (
                <div key={p.id} className="p-3.5 rounded-xl bg-[#070b20] border border-indigo-950 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{p.predicted_career}</span>
                    <span className="text-emerald-300 font-semibold">Readiness {p.readiness_score}%</span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    Model {p.model_version} • {p.created_at ? new Date(p.created_at).toLocaleString() : 'Recent'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
