import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  Pin,
  RotateCcw,
  Search,
  StickyNote,
} from 'lucide-react';
import { PlannerState } from '../types/planner';
import { PlannerActions } from '../hooks/usePlannerState';
import { NEETCODE_250, NEETCODE_CATEGORIES } from '../data/neetcode250';
import { getDailyDSAProblem } from '../utils/dateAndPacing';

interface DSAViewProps {
  state: PlannerState;
  actions: PlannerActions;
  selectedDate: string;
}

export const DSAView: React.FC<DSAViewProps> = ({ state, actions, selectedDate }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'todo' | 'done' | 'revisit'>('All');
  const [expandedNotesId, setExpandedNotesId] = useState<number | null>(null);
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});

  const daily = getDailyDSAProblem(state, selectedDate);

  const stats = useMemo(() => {
    let done = 0;
    let revisit = 0;
    let easyDone = 0;
    let easyTotal = 0;
    let medDone = 0;
    let medTotal = 0;
    let hardDone = 0;
    let hardTotal = 0;

    for (const p of NEETCODE_250) {
      const st = state.dsaProgress[p.id]?.status ?? 'todo';
      if (st === 'done') done++;
      if (st === 'revisit') revisit++;
      if (p.difficulty === 'Easy') {
        easyTotal++;
        if (st === 'done') easyDone++;
      } else if (p.difficulty === 'Medium') {
        medTotal++;
        if (st === 'done') medDone++;
      } else {
        hardTotal++;
        if (st === 'done') hardDone++;
      }
    }
    return {
      done,
      revisit,
      remaining: NEETCODE_250.length - done,
      pct: Math.round((done / NEETCODE_250.length) * 100),
      easyDone,
      easyTotal,
      medDone,
      medTotal,
      hardDone,
      hardTotal,
    };
  }, [state.dsaProgress]);

  const filteredProblems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NEETCODE_250.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (difficultyFilter !== 'All' && p.difficulty !== difficultyFilter) return false;
      const st = state.dsaProgress[p.id]?.status ?? 'todo';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, selectedCategory, difficultyFilter, statusFilter, state.dsaProgress]);

  const groupedByCategory = useMemo(() => {
    const map = new Map<string, typeof NEETCODE_250>();
    for (const p of filteredProblems) {
      const arr = map.get(p.category) ?? [];
      arr.push(p);
      map.set(p.category, arr);
    }
    return Array.from(map.entries());
  }, [filteredProblems]);

  const diffStyle = (d: 'Easy' | 'Medium' | 'Hard') => {
    if (d === 'Easy')
      return 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/60 dark:border-emerald-800/50';
    if (d === 'Medium')
      return 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/60 dark:border-amber-800/50';
    return 'text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-300 dark:bg-rose-950/60 dark:border-rose-800/50';
  };

  return (
    <div className="space-y-5">
      {/* HEADER & OVERALL STATS */}
      <section className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 mb-2">
              <Code2 className="w-3.5 h-3.5" />
              NeetCode 250 • 1 Problem / Day Tracker
            </div>
            <h1 className="text-2xl font-bold">DSA Daily Mastery Bank</h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
              All 250 NeetCode problems across 18 core interview patterns. At 1/day,{' '}
              <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                {stats.remaining} days
              </span>{' '}
              to 100% completion.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl subtle-surface border border-[var(--border-hairline)] text-center">
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Easy</div>
              <div className="font-mono-num text-sm font-bold mt-0.5">
                {stats.easyDone}/{stats.easyTotal}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl subtle-surface border border-[var(--border-hairline)] text-center">
              <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">Medium</div>
              <div className="font-mono-num text-sm font-bold mt-0.5">
                {stats.medDone}/{stats.medTotal}
              </div>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl subtle-surface border border-[var(--border-hairline)] text-center">
              <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">Hard</div>
              <div className="font-mono-num text-sm font-bold mt-0.5">
                {stats.hardDone}/{stats.hardTotal}
              </div>
            </div>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[var(--ink-secondary)]">
              Overall Progress ({stats.done} / {NEETCODE_250.length} solved • {stats.revisit} marked revisit)
            </span>
            <span className="font-mono-num font-bold text-amber-600 dark:text-amber-400">
              {stats.pct}%
            </span>
          </div>
          <div className="h-2.5 rounded-full subtle-surface overflow-hidden border border-[var(--border-hairline)]">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
        </div>

        {/* Today's Pinned Spotlight */}
        <div className="mt-5 p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Assigned for Today (#{daily.problem.order})
            </div>
            <div className="font-display font-bold text-base mt-0.5 flex flex-wrap items-center gap-2">
              <span>{daily.problem.title}</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${diffStyle(daily.problem.difficulty)}`}>
                {daily.problem.difficulty}
              </span>
              <span className="text-xs font-normal text-[var(--ink-secondary)]">
                • {daily.problem.category}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={daily.problem.leetcodeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white"
            >
              Solve on LeetCode <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              onClick={() =>
                actions.setDSAStatus(
                  daily.problem.id,
                  daily.isCompleted ? 'todo' : 'done',
                  selectedDate
                )
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                daily.isCompleted
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-emerald-500'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {daily.isCompleted ? 'Solved' : 'Mark Solved'}
            </button>
          </div>
        </div>
      </section>

      {/* FILTERS TOOLBAR */}
      <section className="card-surface rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any of the 250 problems (e.g., LRU Cache, Two Sum, Word Ladder)..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl text-sm subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-amber-500/40"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)]"
          >
            <option value="All">All 18 Categories</option>
            {NEETCODE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
            className="px-3 py-2 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)]"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-2 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)]"
          >
            <option value="All">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="done">Solved</option>
            <option value="revisit">Needs Revision</option>
          </select>
        </div>
      </section>

      {/* CATEGORY ACCORDION LIST */}
      <div className="space-y-3">
        {groupedByCategory.map(([category, problems]) => {
          const allInCat = NEETCODE_250.filter((p) => p.category === category);
          const solvedInCat = allInCat.filter((p) => state.dsaProgress[p.id]?.status === 'done').length;
          const isCollapsed = Boolean(collapsedCats[category]);

          return (
            <div key={category} className="card-surface rounded-2xl overflow-hidden">
              <button
                onClick={() =>
                  setCollapsedCats((prev) => ({ ...prev, [category]: !prev[category] }))
                }
                className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[var(--bg-subtle)]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  {isCollapsed ? (
                    <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[var(--ink-muted)]" />
                  )}
                  <h3 className="font-display font-bold text-sm sm:text-base">{category}</h3>
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    ({solvedInCat}/{allInCat.length})
                  </span>
                </div>
                <div className="flex items-center gap-3 w-32 sm:w-44">
                  <div className="flex-1 h-1.5 rounded-full subtle-surface overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all"
                      style={{ width: `${Math.round((solvedInCat / allInCat.length) * 100)}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] font-semibold text-[var(--ink-secondary)] w-8 text-right">
                    {Math.round((solvedInCat / allInCat.length) * 100)}%
                  </span>
                </div>
              </button>

              {!isCollapsed && (
                <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
                  {problems.map((p) => {
                    const prog = state.dsaProgress[p.id];
                    const st = prog?.status ?? 'todo';
                    const isPinned = daily.problem.id === p.id;
                    const notesOpen = expandedNotesId === p.id;

                    return (
                      <div
                        key={p.id}
                        className={`px-5 py-3 transition-colors ${
                          st === 'done'
                            ? 'bg-emerald-50/35 dark:bg-emerald-950/15'
                            : 'hover:bg-[var(--bg-subtle)]/40'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              onClick={() =>
                                actions.setDSAStatus(
                                  p.id,
                                  st === 'done' ? 'todo' : 'done',
                                  selectedDate
                                )
                              }
                              className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
                                st === 'done'
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-stone-300 dark:border-slate-600 bg-[var(--bg-surface)] hover:border-amber-500'
                              }`}
                              title="Toggle solved"
                            >
                              {st === 'done' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            </button>

                            <span className="font-mono-num text-[11px] text-[var(--ink-muted)] w-8 shrink-0">
                              #{p.order}
                            </span>

                            <a
                              href={p.leetcodeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={`text-sm font-medium hover:text-amber-600 dark:hover:text-amber-400 truncate ${
                                st === 'done' ? 'line-through opacity-70' : ''
                              }`}
                            >
                              {p.title}
                            </a>

                            {isPinned && (
                              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 shrink-0">
                                Today
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pl-8 sm:pl-0 shrink-0">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${diffStyle(
                                p.difficulty
                              )}`}
                            >
                              {p.difficulty}
                            </span>

                            <button
                              onClick={() =>
                                actions.setDSAStatus(
                                  p.id,
                                  st === 'revisit' ? 'todo' : 'revisit',
                                  selectedDate
                                )
                              }
                              title="Mark for spaced-repetition revision"
                              className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                                st === 'revisit'
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-indigo-600'
                              }`}
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => setExpandedNotesId(notesOpen ? null : p.id)}
                              title="Approach & complexity notes"
                              className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                                prog?.notes
                                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                                  : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                              }`}
                            >
                              <StickyNote className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => actions.setDailyOverride(selectedDate, 'dsa', p.id)}
                              title="Assign as today’s daily problem"
                              className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                                isPinned
                                  ? 'bg-amber-500 text-white border-amber-500'
                                  : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-amber-600'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>

                            <a
                              href={p.leetcodeUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-amber-400"
                            >
                              LC <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>

                        {notesOpen && (
                          <div className="mt-3 pl-8">
                            <textarea
                              rows={2}
                              value={prog?.notes ?? ''}
                              onChange={(e) => actions.updateDSANotes(p.id, e.target.value)}
                              placeholder="Key intuition, edge cases, Time O(...) / Space O(...)..."
                              className="w-full px-3 py-2 rounded-xl text-xs subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                            />
                            {prog?.completedAt && (
                              <div className="text-[11px] text-[var(--ink-muted)] mt-1 flex items-center justify-between">
                                <span>Completed on {prog.completedAt}</span>
                                <button
                                  onClick={() => actions.setDSAStatus(p.id, 'todo')}
                                  className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" /> Reset status
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {groupedByCategory.length === 0 && (
          <div className="card-surface rounded-2xl p-10 text-center text-sm text-[var(--ink-muted)]">
            No problems match your current search or filter.
          </div>
        )}
      </div>
    </div>
  );
};
