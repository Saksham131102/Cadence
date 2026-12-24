import React, { useMemo, useState } from 'react';
import {
  Blocks,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitBranch,
  Pin,
  Search,
  StickyNote,
} from 'lucide-react';
import { PlannerState } from '../types/planner';
import { PlannerActions } from '../hooks/usePlannerState';
import { ALGOMASTER_LLD_ITEMS, LLD_MONTH_LABELS } from '../data/algomasterLld';
import {
  formatShortDate,
  getDailyLLDInfo,
  getLLDTargetDate,
} from '../utils/dateAndPacing';

interface LLDViewProps {
  state: PlannerState;
  actions: PlannerActions;
  selectedDate: string;
}

export const LLDView: React.FC<LLDViewProps> = ({ state, actions, selectedDate }) => {
  const [selectedMonth, setSelectedMonth] = useState<'All' | 1 | 2 | 3 | 4 | 5 | 6>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [expandedNotesId, setExpandedNotesId] = useState<string | null>(null);

  const pacing = getDailyLLDInfo(state, selectedDate);
  const overallPct = Math.round((pacing.completedCount / pacing.totalCount) * 100);

  const monthStats = useMemo(() => {
    const out: Record<number, { done: number; total: number }> = {
      1: { done: 0, total: 0 },
      2: { done: 0, total: 0 },
      3: { done: 0, total: 0 },
      4: { done: 0, total: 0 },
      5: { done: 0, total: 0 },
      6: { done: 0, total: 0 },
    };
    for (const item of ALGOMASTER_LLD_ITEMS) {
      out[item.month].total++;
      if (state.lldProgress[item.id]?.status === 'done') {
        out[item.month].done++;
      }
    }
    return out;
  }, [state.lldProgress]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALGOMASTER_LLD_ITEMS.filter((item) => {
      if (selectedMonth !== 'All' && item.month !== selectedMonth) return false;
      if (typeFilter !== 'All' && item.type !== typeFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.keyFocus.toLowerCase().includes(q) &&
        !item.module.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [selectedMonth, typeFilter, search]);

  // Group filtered items by Week
  const groupedByWeek = useMemo(() => {
    const map = new Map<number, typeof ALGOMASTER_LLD_ITEMS>();
    for (const item of filteredItems) {
      const arr = map.get(item.week) ?? [];
      arr.push(item);
      map.set(item.week, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filteredItems]);

  const typeBadge = (type: string) => {
    switch (type) {
      case 'Problem':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 dark:border-indigo-800/50';
      case 'Pattern':
        return 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/50';
      case 'Concurrency':
        return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800/50';
      default:
        return 'subtle-surface text-[var(--ink-secondary)] border-[var(--border-hairline)]';
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER + 6-MONTH PACING HERO */}
      <section className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/50">
                <Blocks className="w-3.5 h-3.5" />
                Algomaster.io LLD • 6-Month Mastery Plan
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                  pacing.paceStatus === 'Ahead'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : pacing.paceStatus === 'On Track'
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {pacing.paceStatus} • Week {pacing.currentWeek} of 26
              </span>
            </div>
            <h1 className="text-2xl font-bold">Low-Level Design 26-Week Roadmap</h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-2xl">
              {pacing.totalCount} sequenced items (~3–4 items/week) across OOP, SOLID, UML, all GoF Design Patterns, Concurrency, and 36 machine-coding problems — paced to finish by{' '}
              <span className="font-mono-num font-semibold text-[var(--ink-primary)]">
                {pacing.targetEndDate}
              </span>{' '}
              ({pacing.daysRemaining} days left).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://algomaster.io/learn/lld"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              AlgoMaster LLD Hub <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://algomaster.io/practice/lld"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-indigo-400"
            >
              Practice Portal <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://github.com/ashishps1/awesome-low-level-design"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-indigo-400"
            >
              <GitBranch className="w-3.5 h-3.5" />
              GitHub Solutions
            </a>
          </div>
        </div>

        {/* 6-Month Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[var(--ink-secondary)]">
              Completed {pacing.completedCount} / {pacing.totalCount} items (Expected by today: {pacing.expectedByNow})
            </span>
            <span className="font-mono-num font-bold text-indigo-600 dark:text-indigo-400">
              {overallPct}%
            </span>
          </div>
          <div className="h-2.5 rounded-full subtle-surface overflow-hidden border border-[var(--border-hairline)]">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        {/* 6-Month Timeline Selector Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mt-5">
          {([1, 2, 3, 4, 5, 6] as const).map((m) => {
            const info = LLD_MONTH_LABELS[m];
            const st = monthStats[m];
            const pct = Math.round((st.done / Math.max(1, st.total)) * 100);
            const active = selectedMonth === m;
            return (
              <button
                key={m}
                onClick={() => setSelectedMonth(active ? 'All' : m)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'subtle-surface border-[var(--border-hairline)] hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono-num text-[10px] font-bold uppercase ${
                      active ? 'text-indigo-200' : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {info.weeks}
                  </span>
                  <span className="font-mono-num text-[11px] font-bold">
                    {st.done}/{st.total}
                  </span>
                </div>
                <div className="text-xs font-bold mt-1 truncate">
                  {info.title.replace(/^Month \d+: /, '')}
                </div>
                <div className={`h-1 rounded-full mt-2 overflow-hidden ${active ? 'bg-white/25' : 'bg-black/10 dark:bg-white/10'}`}>
                  <div
                    className={`h-full ${active ? 'bg-white' : 'bg-indigo-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SEARCH & TYPE FILTER */}
      <section className="card-surface rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search LLD topics, patterns, or systems (e.g. Parking Lot, State, SOLID, Splitwise)..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl text-sm subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) =>
              setSelectedMonth(e.target.value === 'All' ? 'All' : (Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6))
            }
            className="px-3 py-2 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)]"
          >
            <option value="All">All 6 Months (Weeks 1–26)</option>
            {([1, 2, 3, 4, 5, 6] as const).map((m) => (
              <option key={m} value={m}>
                {LLD_MONTH_LABELS[m].title}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)]"
          >
            <option value="All">All Types</option>
            <option value="Concept">OOP & Concepts</option>
            <option value="Principle">SOLID & Principles</option>
            <option value="UML">UML Diagrams</option>
            <option value="Pattern">Design Patterns</option>
            <option value="Concurrency">Concurrency</option>
            <option value="Problem">Machine Coding Problems</option>
          </select>
        </div>
      </section>

      {/* WEEK-BY-WEEK CURRICULUM */}
      <div className="space-y-4">
        {groupedByWeek.map(([weekNum, items]) => {
          const monthNum = items[0].month;
          const weekDone = items.filter((i) => state.lldProgress[i.id]?.status === 'done').length;
          const isCurrentWeek = weekNum === pacing.currentWeek;

          return (
            <div
              key={weekNum}
              className={`card-surface rounded-2xl overflow-hidden ${
                isCurrentWeek ? 'ring-2 ring-indigo-500/40' : ''
              }`}
            >
              <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 subtle-surface">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-md bg-indigo-600 text-white">
                    Week {weekNum}
                  </span>
                  <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                    {LLD_MONTH_LABELS[monthNum].title}
                  </span>
                  {isCurrentWeek && (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Current Week
                    </span>
                  )}
                </div>
                <span className="font-mono-num text-xs font-semibold text-[var(--ink-muted)]">
                  {weekDone}/{items.length} done
                </span>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {items.map((item) => {
                  const prog = state.lldProgress[item.id];
                  const st = prog?.status ?? 'todo';
                  const targetDate = getLLDTargetDate(state.startDate, item.order);
                  const isPinned = pacing.item.id === item.id;
                  const notesOpen = expandedNotesId === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`px-5 py-3.5 transition-colors ${
                        st === 'done'
                          ? 'bg-emerald-50/35 dark:bg-emerald-950/15'
                          : 'hover:bg-[var(--bg-subtle)]/35'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            onClick={() =>
                              actions.setLLDStatus(
                                item.id,
                                st === 'done' ? 'todo' : 'done',
                                selectedDate
                              )
                            }
                            className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
                              st === 'done'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-stone-300 dark:border-slate-600 bg-[var(--bg-surface)] hover:border-indigo-500'
                            }`}
                          >
                            {st === 'done' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-semibold ${
                                  st === 'done' ? 'line-through opacity-70' : ''
                                }`}
                              >
                                {item.title}
                              </span>
                              <span
                                className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-md border ${typeBadge(
                                  item.type
                                )}`}
                              >
                                {item.type}
                                {item.difficulty ? ` • ${item.difficulty}` : ''}
                              </span>
                              {isPinned && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                                  Today
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                              {item.keyFocus}
                            </p>
                            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-[var(--ink-muted)] font-mono-num">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                Target: {formatShortDate(targetDate)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                ~{item.estimatedMinutes}m
                              </span>
                              <span className="font-sans text-[11px]">{item.module}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pl-8 lg:pl-0 shrink-0">
                          <a
                            href={item.algomasterUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                          >
                            AlgoMaster <ExternalLink className="w-3 h-3" />
                          </a>
                          {item.githubUrl && (
                            <a
                              href={item.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-indigo-400"
                              title="Open Ashish Pratap Singh GitHub LLD reference"
                            >
                              Code <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            onClick={() =>
                              actions.setLLDStatus(
                                item.id,
                                st === 'revisit' ? 'todo' : 'revisit',
                                selectedDate
                              )
                            }
                            title="Bookmark to revisit"
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              st === 'revisit'
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-amber-600'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setExpandedNotesId(notesOpen ? null : item.id)}
                            title="Class design & pattern notes"
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              prog?.notes
                                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 text-indigo-700 dark:text-indigo-300'
                                : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                            }`}
                          >
                            <StickyNote className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => actions.setDailyOverride(selectedDate, 'lld', item.id)}
                            title="Pin as today’s LLD focus"
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              isPinned
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-indigo-600'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {notesOpen && (
                        <div className="mt-3 pl-8">
                          <textarea
                            rows={2}
                            value={prog?.notes ?? ''}
                            onChange={(e) => actions.updateLLDNotes(item.id, e.target.value)}
                            placeholder="Core entities, design patterns chosen, concurrency locks, class diagram notes..."
                            className="w-full px-3 py-2 rounded-xl text-xs subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
