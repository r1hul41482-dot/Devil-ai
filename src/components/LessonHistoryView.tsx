import React, { useState } from 'react';
import { Award, Calendar, CheckCircle2, Clock, Flame, ShieldCheck } from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { HACKING_SYLLABUS_30_DAYS } from '../data/hackingSyllabus';

const PHASES = [
  { label: 'Day 1-5 · Foundation & Cyber Law', start: 1, end: 5 },
  { label: 'Day 6-10 · Network & WiFi Defense', start: 6, end: 10 },
  { label: 'Day 11-15 · Python for Hacking (25%+)', start: 11, end: 15 },
  { label: 'Day 16-20 · Website Security Basic', start: 16, end: 20 },
  { label: 'Day 21-25 · Bug Bounty & Career', start: 21, end: 25 },
  { label: 'Day 26-30 · Final Safe Lab Project', start: 26, end: 30 },
];

export const LessonHistoryView: React.FC<{ onOpenLesson?: () => void }> = ({ onOpenLesson }) => {
  const { state, updateState, toggleHackingTeacherMode, notify } = useRuqaiya();
  const { hackingTeacher } = state;

  const [selectedDay, setSelectedDay] = useState<number>(hackingTeacher.currentDay || 1);

  const completedSet = new Set(hackingTeacher.completedDays);
  const completedCount = completedSet.size;
  const progressPct = Math.round((completedCount / 30) * 100);

  const selectedLesson =
    HACKING_SYLLABUS_30_DAYS.find((l) => l.day === selectedDay) || HACKING_SYLLABUS_30_DAYS[0];
  const selectedHistory = hackingTeacher.lessonHistory.find((h) => h.day === selectedDay);
  const isSelectedDone = completedSet.has(selectedDay);

  const handleOpenSelectedDay = () => {
    updateState((prev) => ({
      ...prev,
      hackingTeacher: { ...prev.hackingTeacher, currentDay: selectedDay },
    }));
    if (!hackingTeacher.enabled) {
      toggleHackingTeacherMode();
    } else {
      notify(`Day ${selectedDay} lesson khulchi Boss!`, 'success');
    }
    onOpenLesson?.();
  };

  return (
    <div className="space-y-6">
      {/* Top Progress Summary */}
      <div className="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#0f1f1c] via-[#131122] to-[#111525] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
              <Calendar className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Lesson History · 30-Day Hacking Syllabus
              </h3>
              <p className="text-xs font-medium text-emerald-300">
                Tumi <span className="font-mono font-bold tabular-nums">{completedCount}</span> din sikhcho Boss! ({progressPct}% Complete)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-white/10 bg-black/35 px-3.5 py-2 text-center">
              <p className="text-[10px] tracking-wider text-slate-400 uppercase">Completed</p>
              <p className="font-mono text-base font-bold text-emerald-300 tabular-nums">
                {completedCount}/30
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/35 px-3.5 py-2 text-center">
              <p className="text-[10px] tracking-wider text-slate-400 uppercase">Current Day</p>
              <p className="font-mono text-base font-bold text-cyan-300 tabular-nums">
                Day {hackingTeacher.currentDay}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/35 px-3.5 py-2 text-center">
              <p className="text-[10px] tracking-wider text-slate-400 uppercase">Python</p>
              <p className="font-mono text-base font-bold text-amber-300 tabular-nums">
                {hackingTeacher.pythonLevel}%
              </p>
            </div>
          </div>
        </div>

        {/* Overall Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              30-Day Ethical Hacking Progress
            </span>
            <span className="font-mono tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-violet-500 transition-all duration-300"
              style={{ width: `${Math.max(progressPct, completedCount > 0 ? 4 : 0)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 30-Day Progress Calendar + Selected Day Detail */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-sm font-semibold text-white">
              30-Day Progress Calendar
            </h4>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/70" />
                Done
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-cyan-500/70" />
                Current
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-white/15" />
                Pending
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
            {HACKING_SYLLABUS_30_DAYS.map((lesson) => {
              const isDone = completedSet.has(lesson.day);
              const isCurrent = hackingTeacher.currentDay === lesson.day;
              const isSelected = selectedDay === lesson.day;
              const historyRecord = hackingTeacher.lessonHistory.find((h) => h.day === lesson.day);

              return (
                <button
                  key={lesson.day}
                  type="button"
                  onClick={() => setSelectedDay(lesson.day)}
                  title={`Day ${lesson.day}: ${lesson.title}`}
                  className={`flex min-h-[60px] flex-col justify-between rounded-xl border p-2 text-left transition-all ${
                    isSelected
                      ? 'border-violet-400 ring-1 ring-violet-400/60'
                      : isDone
                      ? 'border-emerald-400/45 bg-emerald-500/15'
                      : isCurrent
                      ? 'border-cyan-400/50 bg-cyan-500/15'
                      : 'border-white/10 bg-black/35 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        isDone
                          ? 'text-emerald-300'
                          : isCurrent
                          ? 'text-cyan-300'
                          : 'text-slate-300'
                      }`}
                    >
                      D{lesson.day}
                    </span>
                    {isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : isCurrent ? (
                      <Clock className="h-3 w-3 text-cyan-300" />
                    ) : null}
                  </div>
                  <span className="truncate text-[10px] text-slate-400">
                    {historyRecord ? `${historyRecord.score}/3` : lesson.title.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Phase Summary */}
          <div className="grid gap-2 pt-2 sm:grid-cols-2">
            {PHASES.map((phase) => {
              let doneInPhase = 0;
              for (let d = phase.start; d <= phase.end; d++) {
                if (completedSet.has(d)) doneInPhase++;
              }
              return (
                <div
                  key={phase.label}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[11px]"
                >
                  <span className="truncate text-slate-300">{phase.label}</span>
                  <span className="ml-2 shrink-0 font-mono font-semibold text-emerald-300">
                    {doneInPhase}/5
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Day Details + Completed Log */}
        <div className="space-y-4 lg:col-span-5">
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-cyan-300">
                DAY {selectedLesson.day} OF 30
              </span>
              <span
                className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                  isSelectedDone
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {isSelectedDone ? 'Completed' : 'Not Yet Done'}
              </span>
            </div>

            <div>
              <p className="text-[11px] text-slate-400">{selectedLesson.phase}</p>
              <h4 className="mt-0.5 font-display text-base font-bold text-white">
                {selectedLesson.title}
              </h4>
            </div>

            {selectedHistory && (
              <div className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-emerald-950/25 px-3 py-2 text-xs">
                <span className="text-emerald-200">Quiz Score: {selectedHistory.score}/3</span>
                <span className="text-[11px] text-slate-400">{selectedHistory.completedAt}</span>
              </div>
            )}

            <ul className="space-y-1.5 text-xs text-slate-300">
              {selectedLesson.lessonPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono text-[11px] text-emerald-400">{i + 1}.</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={handleOpenSelectedDay}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {hackingTeacher.enabled
                  ? `Practice Day ${selectedLesson.day} Lesson & Quiz`
                  : `Turn ON Teacher Mode & Open Day ${selectedLesson.day}`}
              </span>
            </button>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-300" />
              <h4 className="font-display text-sm font-semibold text-white">
                Completed Days Log ({hackingTeacher.lessonHistory.length})
              </h4>
            </div>

            {hackingTeacher.lessonHistory.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-400">
                Ekhono kono day complete hoyni Boss! Hacking Sikhao Mode ON kore Day 1 quiz complete korlei eikhane record hobe.
              </p>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {hackingTeacher.lessonHistory.map((item) => (
                  <button
                    key={item.day}
                    type="button"
                    onClick={() => setSelectedDay(item.day)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-left hover:border-emerald-400/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        Day {item.day}: {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400">{item.completedAt}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                      {item.score}/3
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
