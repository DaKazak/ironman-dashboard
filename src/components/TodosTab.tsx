import { useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, Users, Calendar } from 'lucide-react';
import { Profile, Todo, TodoCategory } from '../types';
import { CATEGORY_LABELS } from '../lib/trainingPlan';

interface TodosTabProps {
  myProfile: Profile;
  activeProfile: Profile;
  todos: Todo[];
  onAddTodo: (t: {
    title: string;
    category: TodoCategory;
    due_date: string | null;
    is_shared: boolean;
  }) => Promise<void>;
  onToggleTodo: (todo: Todo) => Promise<void>;
  onDeleteTodo: (id: string) => Promise<void>;
}

const CATEGORIES: (TodoCategory | 'all')[] = [
  'all',
  'race_logistics',
  'gear',
  'training',
  'nutrition',
  'recovery',
];

export function TodosTab({
  myProfile,
  activeProfile,
  todos,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
}: TodosTabProps) {
  const [catFilter, setCatFilter] = useState<string>('all');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'personal' | 'shared'>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TodoCategory>('training');
  const [dueDate, setDueDate] = useState('');
  const [isShared, setIsShared] = useState(false);
  const [saving, setSaving] = useState(false);

  const visibleTodos = todos
    .filter((t) => t.user_id === activeProfile.id || t.is_shared)
    .filter((t) => (catFilter === 'all' ? true : t.category === catFilter))
    .filter((t) => {
      if (scopeFilter === 'shared') return t.is_shared;
      if (scopeFilter === 'personal') return !t.is_shared;
      return true;
    })
    .sort((a, b) => Number(a.completed) - Number(b.completed));

  const totalCount = visibleTodos.length;
  const completedCount = visibleTodos.filter((t) => t.completed).length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onAddTodo({
        title: title.trim(),
        category,
        due_date: dueDate || null,
        is_shared: isShared,
      });
      setTitle('');
      setDueDate('');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Ironman 70.3 Greece Prep Checklist</h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {completedCount} of {totalCount} tasks complete ({pct}%) — shared items sync for both athletes
          </p>
        </div>

        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800 text-xs">
          {(['all', 'personal', 'shared'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScopeFilter(s)}
              className={`px-3 py-1 rounded-lg capitalize font-semibold transition cursor-pointer ${
                scopeFilter === s ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="card-glass rounded-2xl p-4">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-slate-400">Checklist Readiness</span>
          <span className="font-bold text-sky-300">{pct}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-800/90 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleAdd} className="card-glass rounded-2xl p-4 flex flex-col md:flex-row gap-2.5">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a race prep task, gear item, or weekly habit..."
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-sky-400"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as TodoCategory)}
          className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs sm:text-sm"
        >
          <option value="training">Training</option>
          <option value="gear">Gear</option>
          <option value="race_logistics">Race Logistics</option>
          <option value="nutrition">Nutrition</option>
          <option value="recovery">Recovery</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs sm:text-sm"
        />
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={isShared}
            onChange={(e) => setIsShared(e.target.checked)}
            className="accent-sky-400"
          />
          Shared
        </label>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 transition shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              catFilter === c
                ? 'bg-white text-slate-950 border-white'
                : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {c === 'all' ? 'All Categories' : CATEGORY_LABELS[c] || c}
          </button>
        ))}
      </div>

      {/* Checklist Items */}
      <div className="space-y-2.5">
        {visibleTodos.length === 0 ? (
          <div className="card-glass rounded-2xl p-8 text-center text-slate-400 text-sm">
            No tasks match this filter.
          </div>
        ) : (
          visibleTodos.map((t) => {
            const canToggle = t.user_id === myProfile.id || t.is_shared;
            const canDelete = t.user_id === myProfile.id;
            return (
              <div
                key={t.id}
                className={`card-glass rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 transition ${
                  t.completed ? 'opacity-65' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={!canToggle}
                    onClick={() => onToggleTodo(t)}
                    className="mt-0.5 text-sky-400 hover:text-sky-300 disabled:opacity-40 cursor-pointer"
                  >
                    {t.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div>
                    <div
                      className={`text-sm font-medium ${
                        t.completed ? 'line-through text-slate-400' : 'text-white'
                      }`}
                    >
                      {t.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
                        {CATEGORY_LABELS[t.category] || t.category}
                      </span>
                      {t.is_shared && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-300 font-medium">
                          <Users className="w-3 h-3" /> Shared
                        </span>
                      )}
                      {t.due_date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {t.due_date}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => onDeleteTodo(t.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
