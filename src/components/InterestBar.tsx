import { useState, type KeyboardEvent } from 'react';
import { Plus, SlidersHorizontal, Tag, X } from 'lucide-react';

const QUICK_TOPICS = ['coding', 'music', 'gaming', 'movies', 'design', 'anime'];

interface InterestBarProps {
  interests: string[];
  onChange: (next: string[]) => void;
  strictInterests: boolean;
  onToggleStrict: () => void;
  disabled?: boolean;
}

export function InterestBar({
  interests,
  onChange,
  strictInterests,
  onToggleStrict,
  disabled = false,
}: InterestBarProps) {
  const [draft, setDraft] = useState('');

  const addInterest = (raw: string) => {
    const cleaned = raw.trim().toLowerCase().replace(/^#/, '');
    if (!cleaned || interests.includes(cleaned) || interests.length >= 10) return;
    onChange([...interests, cleaned]);
    setDraft('');
  };

  const removeInterest = (tag: string) => {
    onChange(interests.filter((item) => item !== tag));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addInterest(draft);
    } else if (e.key === 'Backspace' && !draft && interests.length > 0) {
      removeInterest(interests[interests.length - 1]);
    }
  };

  const unusedSuggestions = QUICK_TOPICS.filter((t) => !interests.includes(t));

  return (
    <div className="rounded-2xl border border-slate-900/10 bg-white/75 p-3 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-slate-900/65">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[200px] flex-1 flex-wrap items-center gap-1.5 rounded-xl border border-slate-900/10 bg-slate-100/70 px-2.5 py-1.5 dark:border-white/10 dark:bg-slate-950/60">
          <Tag className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          {interests.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-cyan-500/15 via-emerald-500/15 to-amber-500/15 px-2 py-0.5 text-xs font-semibold text-slate-800 ring-1 ring-cyan-500/25 dark:text-cyan-100"
            >
              {tag}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeInterest(tag)}
                  aria-label={`Remove ${tag}`}
                  className="rounded p-0.5 text-slate-500 hover:text-rose-500 dark:text-slate-300"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
          <input
            type="text"
            value={draft}
            disabled={disabled || interests.length >= 10}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              interests.length === 0
                ? 'Add interests (coding, music...)'
                : 'Add tag...'
            }
            className="min-w-[130px] flex-1 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:opacity-60 dark:text-slate-100"
          />
          {draft.trim() && !disabled && (
            <button
              type="button"
              onClick={() => addInterest(draft)}
              className="inline-flex items-center gap-0.5 rounded-md bg-slate-900 px-1.5 py-0.5 text-[11px] font-semibold text-white dark:bg-white dark:text-slate-900"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={disabled || interests.length === 0}
          onClick={onToggleStrict}
          title="Strict matches only people sharing at least one tag; Flexible falls back to anyone."
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
            strictInterests && interests.length > 0
              ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-200'
              : 'border-slate-900/10 bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 dark:border-white/10 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {strictInterests && interests.length > 0 ? 'Strict Tags' : 'Flexible Match'}
        </button>
      </div>

      {!disabled && unusedSuggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Quick tags:
          </span>
          {unusedSuggestions.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => addInterest(topic)}
              className="rounded-full border border-slate-900/10 bg-slate-100/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-cyan-500/40 hover:text-cyan-700 dark:border-white/10 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:text-cyan-300"
            >
              +{topic}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
