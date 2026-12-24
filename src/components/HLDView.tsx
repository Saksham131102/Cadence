import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Network,
  Pin,
  Search,
  Sparkles,
  StickyNote,
} from 'lucide-react';
import { PlannerState } from '../types/planner';
import { PlannerActions } from '../hooks/usePlannerState';
import { HLD_PHASES, HLD_ROADMAP } from '../data/hldRoadmap';
import { getDailyHLDInfo } from '../utils/dateAndPacing';

interface HLDViewProps {
  state: PlannerState;
  actions: PlannerActions;
  selectedDate: string;
}

const INTERVIEW_DRILL_STEPS = [
  '1. Requirements & Scale',
  '2. Core Entities & API',
  '3. High-Level Architecture',
  '4. Deep Dives & Bottlenecks',
] as const;

export const HLDView: React.FC<HLDViewProps> = ({ state, actions, selectedDate }) => {
  const [selectedPhase, setSelectedPhase] = useState<'All' | 1 | 2 | 3 | 4>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Core' | 'Intermediate' | 'Senior'>('All');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const dailyHLD = getDailyHLDInfo(state, selectedDate);
  const overallPct = Math.round((dailyHLD.completedCount / dailyHLD.totalCount) * 100);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HLD_ROADMAP.filter((item) => {
      if (selectedPhase !== 'All' && item.phase !== selectedPhase) return false;
      if (difficultyFilter !== 'All' && item.difficulty !== difficultyFilter) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.summary.toLowerCase().includes(q) &&
        !item.patterns.some((p) => p.toLowerCase().includes(q)) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [selectedPhase, difficultyFilter, search]);

  const diffBadge = (d: 'Core' | 'Intermediate' | 'Senior') => {
    if (d === 'Core')
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50';
    if (d === 'Intermediate')
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/50';
    return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/50';
  };

  const toggleDrillStep = (itemId: string, stepIdx: number) => {
    const existing = state.hldProgress[itemId]?.checklist ?? [false, false, false, false];
    const next: [boolean, boolean, boolean, boolean] = [
      existing[0],
      existing[1],
      existing[2],
      existing[3],
    ];
    next[stepIdx] = !next[stepIdx];
    actions.updateHLDDetails(itemId, { checklist: next });
  };

  return (
    <div className="space-y-5">
      {/* HEADER + CURATED HLD WEBSITE RECOMMENDATION */}
      <section className="card-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/50 mb-2">
              <Network className="w-3.5 h-3.5" />
              High-Level Design (HLD) • Powered by Hello Interview
            </div>
            <h1 className="text-2xl font-bold">System Design Mastery Roadmap</h1>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-2xl">
              Curated around <strong className="text-[var(--ink-primary)]">Hello Interview</strong> (the highest-signal modern HLD platform written by FAANG staff engineers) + companion references to{' '}
              <strong className="text-[var(--ink-primary)]">AlgoMaster System Design</strong> &{' '}
              <strong className="text-[var(--ink-primary)]">System Design Primer</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
            >
              Hello Interview Hub <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://algomaster.io/learn/system-design"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-rose-400"
            >
              AlgoMaster HLD <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://github.com/donnemartin/system-design-primer"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-rose-400"
            >
              SD Primer <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Why Hello Interview Tip Banner */}
        <div className="mt-4 p-3.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 text-xs text-[var(--ink-secondary)] flex items-start gap-2.5 leading-relaxed">
          <Sparkles className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <span>
            <strong className="text-[var(--ink-primary)]">Recommended HLD Strategy:</strong> Complete Phase 1 (Core Concepts) → Phase 2 (8 Reusable Patterns) → Phase 3 (Redis/Kafka/DBs) before tackling the 32 real-world problems in Phase 4. At 2–3 items/week, you’ll finish all 56 items cleanly inside 6 months alongside LLD!
          </span>
        </div>

        {/* Overall Progress */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[var(--ink-secondary)]">
              Completed {dailyHLD.completedCount} / {dailyHLD.totalCount} HLD topics & problems
            </span>
            <span className="font-mono-num font-bold text-rose-600 dark:text-rose-400">
              {overallPct}%
            </span>
          </div>
          <div className="h-2.5 rounded-full subtle-surface overflow-hidden border border-[var(--border-hairline)]">
            <div
              className="h-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-500"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        {/* 4 Phase Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 mt-5">
          {HLD_PHASES.map((ph) => {
            const itemsInPhase = HLD_ROADMAP.filter((i) => i.phase === ph.phase);
            const doneInPhase = itemsInPhase.filter(
              (i) => state.hldProgress[i.id]?.status === 'done'
            ).length;
            const active = selectedPhase === ph.phase;
            return (
              <button
                key={ph.phase}
                onClick={() => setSelectedPhase(active ? 'All' : ph.phase)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                    : 'subtle-surface border-[var(--border-hairline)] hover:border-rose-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono-num text-[11px] font-bold uppercase ${
                      active ? 'text-rose-100' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    Phase {ph.phase}
                  </span>
                  <span className="font-mono-num text-xs font-bold">
                    {doneInPhase}/{itemsInPhase.length}
                  </span>
                </div>
                <div className="text-xs font-bold mt-1">
                  {ph.label.replace(/^Phase \d+: /, '')}
                </div>
                <div
                  className={`text-[11px] mt-1 line-clamp-2 ${
                    active ? 'text-rose-100/90' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {ph.description}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SEARCH & DIFFICULTY TOOLBAR */}
      <section className="card-surface rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search HLD topics, patterns, or systems (e.g. Ticketmaster, Kafka, Contention, Uber, ChatGPT)..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl text-sm subtle-surface border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedPhase}
            onChange={(e) =>
              setSelectedPhase(e.target.value === 'All' ? 'All' : (Number(e.target.value) as 1 | 2 | 3 | 4))
            }
            className="px-3 py-2 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)]"
          >
            <option value="All">All 4 Phases (56 Items)</option>
            {HLD_PHASES.map((p) => (
              <option key={p.phase} value={p.phase}>
                {p.label}
              </option>
            ))}
          </select>
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
            className="px-3 py-2 rounded-xl text-xs font-medium subtle-surface border border-[var(--border-hairline)]"
          >
            <option value="All">All Tiers</option>
            <option value="Core">Core</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Senior">Senior</option>
          </select>
        </div>
      </section>

      {/* PROBLEM & CONCEPT CARDS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const prog = state.hldProgress[item.id];
          const isDone = prog?.status === 'done';
          const isPinned = dailyHLD.item.id === item.id;
          const isExpanded = expandedId === item.id;
          const checklist = prog?.checklist ?? [false, false, false, false];
          const drillDoneCount = checklist.filter(Boolean).length;

          return (
            <article
              key={item.id}
              className={`card-surface rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all ${
                isDone ? 'ring-1 ring-emerald-500/40 bg-emerald-50/20 dark:bg-emerald-950/10' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      onClick={() =>
                        actions.setHLDStatus(item.id, isDone ? 'todo' : 'done', selectedDate)
                      }
                      className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-stone-300 dark:border-slate-600 bg-[var(--bg-surface)] hover:border-rose-500'
                      }`}
                    >
                      {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                          #{item.order}
                        </span>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md subtle-surface text-[var(--ink-secondary)]">
                          {item.category}
                        </span>
                        <span
                          className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-md border ${diffBadge(
                            item.difficulty
                          )}`}
                        >
                          {item.difficulty}
                        </span>
                        {isPinned && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                            Today
                          </span>
                        )}
                      </div>
                      <h3
                        className={`font-display font-bold text-base leading-snug ${
                          isDone ? 'line-through opacity-75' : ''
                        }`}
                      >
                        {item.title}
                      </h3>
                    </div>
                  </div>

                  <span className="font-mono-num text-[11px] text-[var(--ink-muted)] inline-flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" />
                    {item.estimatedMinutes}m
                  </span>
                </div>

                <p className="text-xs text-[var(--ink-secondary)] mt-2.5 leading-relaxed">
                  {item.summary}
                </p>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {item.patterns.map((p) => (
                    <span
                      key={p}
                      className="text-[10.5px] font-medium px-2 py-0.5 rounded-md bg-rose-50/80 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <a
                      href={item.primaryUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white"
                    >
                      {item.sourceLabel} <ExternalLink className="w-3 h-3" />
                    </a>
                    {item.secondaryUrl && (
                      <a
                        href={item.secondaryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold subtle-surface border border-[var(--border-hairline)] hover:border-rose-400"
                      >
                        Alt Ref <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        isExpanded || drillDoneCount > 0 || prog?.notes
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                          : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Drill ({drillDoneCount}/4)
                    </button>
                    <button
                      onClick={() => actions.setDailyOverride(selectedDate, 'hld', item.id)}
                      title="Pin as today’s HLD focus"
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        isPinned
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'subtle-surface border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-rose-600'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expandable 4-Step HLD Interview Practice Drill + Architecture Notes */}
                {isExpanded && (
                  <div className="p-3.5 rounded-xl subtle-surface border border-[var(--border-hairline)] space-y-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-2">
                        45-Min Whiteboard Self-Drill Checklist
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {INTERVIEW_DRILL_STEPS.map((label, idx) => {
                          const checked = Boolean(checklist[idx]);
                          return (
                            <button
                              key={label}
                              onClick={() => toggleDrillStep(item.id, idx)}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border text-left cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--ink-secondary)]'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                  checked
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-stone-300 dark:border-slate-600'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
                        <StickyNote className="w-3.5 h-3.5" />
                        Architecture & Trade-Off Notes
                      </label>
                      <textarea
                        rows={2}
                        value={prog?.notes ?? ''}
                        onChange={(e) => actions.updateHLDDetails(item.id, { notes: e.target.value })}
                        placeholder="DB choice, shard key, caching strategy, bottleneck mitigation..."
                        className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-surface)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                      />
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
