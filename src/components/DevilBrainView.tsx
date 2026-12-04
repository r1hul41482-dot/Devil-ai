import React, { useRef, useState } from 'react';
import {
  Activity,
  Brain,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  Lock,
  Moon,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
  Upload,
  Zap,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { HackingTeacherPanel } from './HackingTeacherPanel';
import { LessonHistoryView } from './LessonHistoryView';

export const DevilBrainView: React.FC = () => {
  const {
    state,
    updateState,
    toggleAppSwitch,
    toggleHackingTeacherMode,
    addMemory,
    deleteMemory,
    addLearned,
    deleteLearned,
    undoAction,
    resetBrain,
    deleteShortMemory,
    deleteLongMemory,
    deleteSkillMemory,
    runMidnightDigestNow,
    notify,
  } = useRuqaiya();

  const [activeSection, setActiveSection] = useState<'brain' | 'history'>('brain');
  const [memKey, setMemKey] = useState('');
  const [memVal, setMemVal] = useState('');
  const [learnTopic, setLearnTopic] = useState('');
  const [learnDetail, setLearnDetail] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const db = state.devilBrain;
  const totalLearnedCount =
    db.longMemory.length +
    db.shortMemory.length +
    db.skillMemory.length +
    state.memories.length +
    state.learned.length;
  const completedDaysCount = state.hackingTeacher.completedDays.length;

  const handleExportBrain = () => {
    const payload = JSON.stringify(
      {
        memories: state.memories,
        learned: state.learned,
        habits: state.habits,
        devilBrain: state.devilBrain,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ruqaiya_devil_brain_khata.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Brain export hoye gese Boss!', 'success');
  };

  const handleImportBrain = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          memories?: typeof state.memories;
          learned?: typeof state.learned;
          habits?: typeof state.habits;
          devilBrain?: typeof state.devilBrain;
        };
        updateState(
          (prev) => ({
            ...prev,
            memories: parsed.memories || prev.memories,
            learned: parsed.learned || prev.learned,
            habits: parsed.habits || prev.habits,
            devilBrain: parsed.devilBrain || prev.devilBrain,
          }),
          'Brain import hoye gese Boss!'
        );
      } catch {
        notify('Eita hoilo na Boss, valid brain JSON dao', 'warning');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-bold text-white">
              Devil Brain · Asol Brain
            </h2>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
              <Lock className="h-3 w-3" />
              <span>Local Phone Only · Zero Cloud</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-violet-300">
            &ldquo;Ami <span className="font-mono font-bold tabular-nums">{totalLearnedCount}</span> ta jinish sikhchi Boss!&rdquo;
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportBrain}
            className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-white hover:bg-white/10"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Brain</span>
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            onChange={handleImportBrain}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-white hover:bg-white/10"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Brain</span>
          </button>
          <button
            type="button"
            onClick={resetBrain}
            className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Sob Vule Jao (1s)</span>
          </button>
        </div>
      </div>

      {/* Devil Brain Power Meter Card */}
      <div className="space-y-3 rounded-2xl border border-violet-400/35 bg-gradient-to-r from-[#1a1230] via-[#151128] to-[#101829] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold text-white">
              Devil Brain Power:{' '}
              <span className="font-mono text-cyan-300 tabular-nums">{db.powerPercent}%</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-300">
              {db.powerPercent >= 100
                ? 'Boss amar brain ekhon full powerful! 🔥'
                : db.todayPowerGain > 0
                ? `Boss ajke amar brain ${db.todayPowerGain}% barse - Karon tumi amake ${db.todayLearnedCount} ta notun kotha sikhaiso!`
                : 'Joto beshi kotha bolbi & sikhabe — Toto beshi Devil Brain powerful hobe!'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-lg border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-amber-200">
              Devil Mood: <strong className="text-white">{state.feelings.devilMood}</strong>
            </span>
            <span className="rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 text-slate-200">
              Short: <strong className="font-mono text-cyan-300">{db.shortMemory.length}</strong>
            </span>
            <span className="rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 text-slate-200">
              Long: <strong className="font-mono text-violet-300">{db.longMemory.length}</strong>
            </span>
            <span className="rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 text-slate-200">
              Skill: <strong className="font-mono text-amber-300">{db.skillMemory.length}</strong>
            </span>
          </div>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 via-pink-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${db.powerPercent}%` }}
          />
        </div>
      </div>

      {/* Section Tabs: Brain Khata vs Lesson History */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('brain')}
            className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors ${
              activeSection === 'brain'
                ? 'border-violet-400 bg-violet-600 text-white'
                : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Brain className="h-4 w-4" />
            <span>Brain Dekho (3 Tiers)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('history')}
            className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors ${
              activeSection === 'history'
                ? 'border-emerald-400 bg-emerald-600 text-white'
                : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Calendar className="h-4 w-4" />
            <span>Lesson History ({completedDaysCount}/30)</span>
          </button>
        </div>

        <p className="text-xs font-medium text-emerald-300">
          Tumi <span className="font-mono font-bold tabular-nums">{completedDaysCount}</span> din sikhcho Boss!
        </p>
      </div>

      {activeSection === 'history' ? (
        <LessonHistoryView onOpenLesson={() => setActiveSection('brain')} />
      ) : (
        <>
          {/* 3-TIER MEMORY INSPECTOR: A. SHORT MEMORY, B. LONG MEMORY, C. SKILL MEMORY */}
          <div className="grid gap-5 lg:grid-cols-3">
            {/* A. Short Memory */}
            <div className="space-y-3 rounded-2xl border border-cyan-400/20 bg-[#141222] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-cyan-300" />
                  <h3 className="font-display text-sm font-semibold text-white">
                    A. Short Memory · Ajker Kotha ({db.shortMemory.length})
                  </h3>
                </div>
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {db.shortMemory.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Boss ja bolbe Date + Time soho sathe sathe ekhane save hobe.
                  </p>
                ) : (
                  db.shortMemory
                    .slice()
                    .reverse()
                    .map((s) => (
                      <div
                        key={s.id}
                        className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-white">{s.text}</p>
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {s.dateKey} ·{' '}
                            {s.feelingLabel ? s.feelingLabel : `${s.timeLabel} · Mood: ${s.mood}`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteShortMemory(s.id)}
                          aria-label="Delete short memory"
                          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* B. Long Memory */}
            <div className="space-y-3 rounded-2xl border border-violet-400/20 bg-[#141222] p-4">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-violet-300" />
                <h3 className="font-display text-sm font-semibold text-white">
                  B. Long Memory · Permanent ({db.longMemory.length})
                </h3>
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {db.longMemory.length === 0 ? (
                  <p className="text-xs text-slate-500">Long memory khali Boss.</p>
                ) : (
                  db.longMemory.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-violet-200">{l.statement}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {l.category} · {l.polarity} · {l.dateKey}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteLongMemory(l.id)}
                        aria-label="Delete long memory"
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* C. Skill Memory */}
            <div className="space-y-3 rounded-2xl border border-amber-400/20 bg-[#141222] p-4">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-300" />
                <h3 className="font-display text-sm font-semibold text-white">
                  C. Skill Memory · Ki Ki Pare ({db.skillMemory.length})
                </h3>
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {db.skillMemory.length === 0 ? (
                  <p className="text-xs text-slate-500">Kono skill ekhono saved nai Boss.</p>
                ) : (
                  db.skillMemory.map((sk) => (
                    <div
                      key={sk.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-amber-200">{sk.skillName}</p>
                        <p className="mt-0.5 text-[11px] text-slate-300">{sk.howToRun}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteSkillMemory(sk.id)}
                        aria-label="Delete skill memory"
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* AUTO-SAVED ACTIVITY + MIDNIGHT SELF-UPDATE DIGEST */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-300" />
                <h3 className="font-display text-sm font-semibold text-white">
                  Auto-Saved Activity Log ({db.activityLog.length})
                </h3>
              </div>
              <div className="max-h-52 space-y-2 overflow-y-auto">
                {db.activityLog.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    YouTube, App, Call, Lesson, System Check & Key changes ekhane auto-save hoy.
                  </p>
                ) : (
                  db.activityLog.map((act) => (
                    <div
                      key={act.id}
                      className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2"
                    >
                      <p className="text-xs font-semibold text-white">{act.summary}</p>
                      <p className="text-[11px] text-slate-400">
                        {act.dateKey} {act.timeLabel} · {act.detail}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Moon className="h-4 w-4 text-indigo-300" />
                  <h3 className="font-display text-sm font-semibold text-white">
                    Nightly 12 AM Self-Update ({db.dailyReports.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={runMidnightDigestNow}
                  className="min-h-[32px] rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-3 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25"
                >
                  Update Summary Now
                </button>
              </div>
              <div className="max-h-52 space-y-2 overflow-y-auto">
                {db.dailyReports.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Prottek din rat 12 tay Boss er mood + summary + kalker lesson plan auto-save hoy.
                  </p>
                ) : (
                  db.dailyReports.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-indigo-200">{d.dateKey}</span>
                        <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-slate-200">
                          Mood: {d.mood}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-300">{d.summary}</p>
                      <p className="mt-0.5 text-[11px] text-emerald-300">{d.nextPlan}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

      {/* Brain Layer Switches */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
        {[
          {
            label: 'Devil Brain',
            on: state.toggles.devilBrainOn,
            toggle: () => toggleAppSwitch('devilBrainOn', 'Devil Brain'),
          },
          {
            label: 'Self Learning',
            on: state.toggles.selfLearningOn,
            toggle: () => toggleAppSwitch('selfLearningOn', 'Self Learning'),
          },
          {
            label: 'Memory',
            on: state.toggles.memoryOn,
            toggle: () => toggleAppSwitch('memoryOn', 'Memory'),
          },
          {
            label: 'Thinking',
            on: state.brainStats.thinkingEnabled,
            toggle: () =>
              updateState(
                (p) => ({
                  ...p,
                  brainStats: { ...p.brainStats, thinkingEnabled: !p.brainStats.thinkingEnabled },
                }),
                'Thinking brain updated!'
              ),
          },
          {
            label: 'Emotion',
            on: state.brainStats.emotionEnabled,
            toggle: () =>
              updateState(
                (p) => ({
                  ...p,
                  brainStats: { ...p.brainStats, emotionEnabled: !p.brainStats.emotionEnabled },
                }),
                'Emotion mode updated!'
              ),
          },
          {
            label: 'Auto Habit',
            on: state.brainStats.autoHabitEnabled,
            toggle: () =>
              updateState(
                (p) => ({
                  ...p,
                  brainStats: { ...p.brainStats, autoHabitEnabled: !p.brainStats.autoHabitEnabled },
                }),
                'Auto Habit updated!'
              ),
          },
          {
            label: 'Hacking Sikhao Mode',
            on: state.hackingTeacher.enabled,
            toggle: toggleHackingTeacherMode,
          },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.toggle}
            className={`flex min-h-[54px] flex-col justify-between rounded-2xl border p-3 text-left transition-colors ${
              item.on
                ? 'border-violet-400/50 bg-violet-600/20 text-white'
                : 'border-white/10 bg-[#141222] text-slate-400'
            }`}
          >
            <span className="text-xs font-medium">{item.label}</span>
            <span className="font-mono text-[11px] font-semibold">
              {item.on ? 'ON' : 'OFF'}
            </span>
          </button>
        ))}
      </div>

      {/* Ethical Hacking Teacher Mode Classroom (when Hacking Sikhao Mode is ON) */}
      {state.hackingTeacher.enabled && <HackingTeacherPanel />}

      {/* Lesson History Quick Banner */}
      <button
        type="button"
        onClick={() => setActiveSection('history')}
        className="flex w-full items-center justify-between gap-4 rounded-2xl border border-emerald-400/30 bg-emerald-950/20 px-4 py-3.5 text-left transition-colors hover:border-emerald-400/60"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Calendar className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-white">
              Lesson History · 30-Day Progress Calendar
            </p>
            <p className="text-[11px] text-emerald-300">
              Tumi {completedDaysCount} din sikhcho Boss! · Current Day {state.hackingTeacher.currentDay}/30
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-emerald-300" />
      </button>

      {/* 3 Brain Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Layer 1: Memory Table */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4 text-violet-300" />
            <h3 className="font-display text-base font-semibold text-white">
              Layer 1 · memory_table ({state.memories.length})
            </h3>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addMemory(memKey, memVal);
              setMemKey('');
              setMemVal('');
            }}
            className="grid gap-2 sm:grid-cols-5"
          >
            <input
              type="text"
              value={memKey}
              onChange={(e) => setMemKey(e.target.value)}
              placeholder="Key (e.g. Khan Baba)"
              className="min-h-[42px] rounded-xl border border-white/15 bg-black/40 px-3 text-xs text-white sm:col-span-2"
            />
            <input
              type="text"
              value={memVal}
              onChange={(e) => setMemVal(e.target.value)}
              placeholder="Value (e.g. Abbu)"
              className="min-h-[42px] rounded-xl border border-white/15 bg-black/40 px-3 text-xs text-white sm:col-span-2"
            />
            <button
              type="submit"
              className="flex min-h-[42px] items-center justify-center rounded-xl bg-violet-600 text-white hover:bg-violet-500"
              aria-label="Save Memory"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="max-h-60 space-y-2 overflow-y-auto">
            {state.memories.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {m.key} <span className="text-slate-400">=</span> {m.value}
                  </p>
                  <p className="text-[11px] text-slate-500">{m.createdAt}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMemory(m.id)}
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                  aria-label="Delete memory"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Layer 2: Learn Table */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Layer 2 · learn_table ({state.learned.length})
          </h3>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addLearned(learnTopic, learnDetail);
              setLearnTopic('');
              setLearnDetail('');
            }}
            className="grid gap-2 sm:grid-cols-5"
          >
            <input
              type="text"
              value={learnTopic}
              onChange={(e) => setLearnTopic(e.target.value)}
              placeholder="Topic"
              className="min-h-[42px] rounded-xl border border-white/15 bg-black/40 px-3 text-xs text-white sm:col-span-2"
            />
            <input
              type="text"
              value={learnDetail}
              onChange={(e) => setLearnDetail(e.target.value)}
              placeholder="What Ruqaiya learned..."
              className="min-h-[42px] rounded-xl border border-white/15 bg-black/40 px-3 text-xs text-white sm:col-span-2"
            />
            <button
              type="submit"
              className="flex min-h-[42px] items-center justify-center rounded-xl bg-amber-600 text-white hover:bg-amber-500"
              aria-label="Teach Ruqaiya"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="max-h-60 space-y-2 overflow-y-auto">
            {state.learned.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-amber-200">{l.topic}</p>
                  <p className="truncate text-xs text-slate-300">{l.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteLearned(l.id)}
                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                  aria-label="Delete learned fact"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Layer 3: Habit Table + What I Did History (Undo) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Layer 3 · habit_table ({state.habits.length})
          </h3>
          <div className="space-y-2">
            {state.habits.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-semibold text-white">{h.pattern}</p>
                  <p className="text-[11px] text-slate-400">
                    Usual time: {h.timeHint} · Proactive suggestion ready
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                  {h.count}x
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="font-display text-base font-semibold text-white">
            What I Did History (Undo Supported)
          </h3>
          <div className="max-h-60 space-y-2 overflow-y-auto">
            {state.actionHistory.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p
                    className={`truncate text-xs font-semibold ${
                      act.undone ? 'text-slate-500 line-through' : 'text-white'
                    }`}
                  >
                    {act.action}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    {act.detail} · {act.timestamp}
                  </p>
                </div>
                {!act.undone && (
                  <button
                    type="button"
                    onClick={() => undoAction(act.id)}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 px-2.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Undo2 className="h-3 w-3" />
                    <span>Undo</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
