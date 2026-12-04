import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  Lock,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import {
  evaluatePasswordStrength,
  HACKING_SYLLABUS_30_DAYS,
} from '../data/hackingSyllabus';
import { speakWithRuqaiyaVoice } from '../utils/speech';

export const HackingTeacherPanel: React.FC = () => {
  const { state, updateState, completeHackingLesson, notify } = useRuqaiya();
  const { hackingTeacher } = state;

  const [lessonStarted, setLessonStarted] = useState(false);
  const [deferredMsg, setDeferredMsg] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Interactive Safe Lab Demo states
  const [testPassword, setTestPassword] = useState('rubel123');
  const [labFixed, setLabFixed] = useState(false);
  const [demoTab, setDemoTab] = useState<'auto' | 'fake-login' | 'link-compare' | 'password-check' | 'safe-lab-audit'>('auto');

  const currentLesson =
    HACKING_SYLLABUS_30_DAYS.find((l) => l.day === hackingTeacher.currentDay) ||
    HACKING_SYLLABUS_30_DAYS[0];

  const activeDemoType = demoTab === 'auto' ? currentLesson.demoType : demoTab;
  const pwdEval = evaluatePasswordStrength(testPassword);

  const selectDay = (day: number) => {
    const clamped = Math.max(1, Math.min(30, day));
    updateState((prev) => ({
      ...prev,
      hackingTeacher: { ...prev.hackingTeacher, currentDay: clamped },
    }));
    setLessonStarted(false);
    setDeferredMsg(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setLabFixed(false);
  };

  const speakShortText = (text: string) => {
    speakWithRuqaiyaVoice(text, {
      voiceId: state.assistant.voiceId,
      speedMultiplier: state.assistant.speechSpeed,
      volume: state.assistant.voiceVolume,
      enabled: true,
    });
  };

  const handleStartToday = () => {
    setDeferredMsg(null);
    setLessonStarted(true);
    speakShortText(
      `Day ${currentLesson.day}: ${currentLesson.title}. Eita paris Boss? Na parle ami abar bujhay dimu! ${currentLesson.lessonPoints.join(' ')}`
    );
  };

  const handleDeferToday = () => {
    setLessonStarted(false);
    setDeferredMsg(`Thik ache Boss! Jokhon ready hobi "Haan" chapis, ami Day ${currentLesson.day} sikhay dimu.`);
    notify('Pore sikhbo Boss!');
  };

  const handleSubmitQuiz = () => {
    const score = currentLesson.quizzes.reduce((acc, q, idx) => {
      return acc + (selectedAnswers[idx] === q.answerIndex ? 1 : 0);
    }, 0);
    setQuizSubmitted(true);
    completeHackingLesson(currentLesson.day, currentLesson.title, score);
    if (score >= 2) {
      speakShortText('Boss tui to pro hoye jaitasos!');
    } else {
      speakShortText('Bhalo try Boss! Bhul gulo arekbar dekhe nao.');
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-[#0f1c1a] via-[#131122] to-[#111524] p-5">
      {/* Header & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-display text-base font-bold text-white">
              Ruqaiya Ethical Hacking Teacher · 30-Day Safe Lab
            </h3>
            <p className="text-xs text-emerald-300">
              Tumi <span className="font-mono font-bold tabular-nums">{hackingTeacher.completedDays.length}</span> din sikhcho Boss! · Python Base: {hackingTeacher.pythonLevel}%
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => selectDay(currentLesson.day - 1)}
            disabled={currentLesson.day <= 1}
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/15 bg-black/30 text-white disabled:opacity-40"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <select
            value={currentLesson.day}
            onChange={(e) => selectDay(Number(e.target.value))}
            className="min-h-[36px] rounded-lg border border-white/15 bg-black/40 px-2.5 text-xs font-medium text-white"
          >
            {HACKING_SYLLABUS_30_DAYS.map((l) => (
              <option key={l.day} value={l.day}>
                Day {l.day}: {l.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => selectDay(currentLesson.day + 1)}
            disabled={currentLesson.day >= 30}
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/15 bg-black/30 text-white disabled:opacity-40"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Daily Check-in Prompt */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/25 bg-black/35 p-3.5">
        <div>
          <p className="text-xs font-semibold text-cyan-200">
            Boss ajker lesson ready! Sikhbi? (Day {currentLesson.day}/30)
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">{currentLesson.phase}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleStartToday}
            className="min-h-[36px] rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Haan
          </button>
          <button
            type="button"
            onClick={handleDeferToday}
            className="min-h-[36px] rounded-lg border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-300 hover:bg-white/10"
          >
            Na
          </button>
        </div>
      </div>

      {deferredMsg && (
        <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
          {deferredMsg}
        </p>
      )}

      {/* Active Lesson Card */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-black/35 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold text-emerald-300">
              DAY {currentLesson.day} LESSON {lessonStarted ? '· ACTIVE' : ''}
            </span>
            <h4 className="font-display text-base font-bold text-white">{currentLesson.title}</h4>
          </div>
          <button
            type="button"
            onClick={() =>
              speakShortText(
                `${currentLesson.prereqCheck} ${currentLesson.lessonPoints.join(' ')}`
              )
            }
            className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-3 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Suno (Voice)</span>
          </button>
        </div>

        <p className="rounded-lg border border-violet-400/25 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-200">
          <BookOpen className="mr-1.5 inline h-3.5 w-3.5" />
          {currentLesson.prereqCheck}
        </p>

        <ul className="space-y-1.5 text-xs leading-relaxed text-slate-200">
          {currentLesson.lessonPoints.map((pt, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-0.5 font-mono text-[11px] text-emerald-400">{idx + 1}.</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>

        {currentLesson.pythonTip && (
          <div className="rounded-lg border border-white/10 bg-[#08070f] p-3">
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
              <Code2 className="h-3.5 w-3.5" />
              <span>Python 25% Base Practice (Safe Local)</span>
            </p>
            <pre className="overflow-x-auto font-mono text-[11px] text-emerald-200">
              {currentLesson.pythonTip}
            </pre>
          </div>
        )}
      </div>

      {/* Simulated Safe Lab Live Demo */}
      <div className="space-y-3 rounded-xl border border-cyan-400/25 bg-black/40 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
            <Eye className="h-4 w-4" />
            <span>Live Safe Lab Demo (Simulated Only · Nijer Device/Site)</span>
          </p>
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'fake-login', label: 'Fake Login' },
              { id: 'link-compare', label: 'Safe vs Fake Link' },
              { id: 'password-check', label: 'Password Check' },
              { id: 'safe-lab-audit', label: 'Lab Website Audit' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setDemoTab(t.id as 'fake-login' | 'link-compare' | 'password-check' | 'safe-lab-audit')
                }
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                  activeDemoType === t.id
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {activeDemoType === 'fake-login' && (
          <div className="space-y-2.5 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5 text-xs">
            <p className="font-semibold text-rose-200">
              &ldquo;Dekh Boss, eita ekta fake login page - Tui chinbi kivabe? Eikhane URL ta dekh - Eita asol na!&rdquo;
            </p>
            <div className="rounded-lg border border-rose-400/30 bg-black/50 p-2.5 font-mono text-[11px]">
              <span className="text-rose-400">http://</span>
              <span className="bg-rose-500/30 px-1 text-rose-200 underline">
                paypa1-secure-verify.example
              </span>
              <span className="text-slate-400">/signin</span>
            </div>
            <p className="text-[11px] text-slate-300">
              Clue: &ldquo;1&rdquo; instead of &ldquo;l&rdquo; + extra hyphen domain + HTTP (No HTTPS lock). Real domain sob somoy <span className="font-mono text-emerald-300">https://www.paypal.com</span> hoy!
            </p>
          </div>
        )}

        {activeDemoType === 'link-compare' && (
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/20 p-3">
              <p className="font-semibold text-emerald-300">Safe Official Link</p>
              <p className="mt-1 font-mono text-[11px] text-white">https://accounts.google.com</p>
              <p className="mt-1 text-[11px] text-slate-300">
                Exact spelling, HTTPS valid cert, official domain before first &ldquo;/&rdquo;.
              </p>
            </div>
            <div className="rounded-xl border border-rose-400/30 bg-rose-950/20 p-3">
              <p className="font-semibold text-rose-300">Fake Phishing Link</p>
              <p className="mt-1 font-mono text-[11px] text-white">http://g00gle-verify-otp.xyz</p>
              <p className="mt-1 text-[11px] text-slate-300">
                Zeroes &ldquo;00&rdquo;, suspicious &ldquo;.xyz&rdquo; domain, urgency trap.
              </p>
            </div>
          </div>
        )}

        {activeDemoType === 'password-check' && (
          <div className="space-y-2.5 rounded-xl border border-white/10 bg-black/45 p-3.5 text-xs">
            <label className="block text-[11px] font-medium text-slate-300">
              Tor Nijer Test Password Check Kor (Local Only):
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={testPassword}
                onChange={(e) => setTestPassword(e.target.value)}
                placeholder="Type a sample password..."
                className="min-h-[38px] flex-1 rounded-lg border border-white/15 bg-black/50 px-3 text-xs text-white"
              />
              <span
                className={`flex items-center gap-1 rounded-lg px-3 text-[11px] font-semibold ${
                  pwdEval.weak
                    ? 'bg-rose-500/20 text-rose-200'
                    : 'bg-emerald-500/20 text-emerald-200'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                {pwdEval.score}/5
              </span>
            </div>
            <p className={pwdEval.weak ? 'font-semibold text-rose-300' : 'font-semibold text-emerald-300'}>
              {pwdEval.message}
            </p>
            {pwdEval.tips.length > 0 && (
              <p className="text-[11px] text-slate-400">Improve: {pwdEval.tips.join(' · ')}</p>
            )}
          </div>
        )}

        {activeDemoType === 'safe-lab-audit' && (
          <div className="space-y-2.5 rounded-xl border border-white/10 bg-black/45 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-white">
                Tor Nijer Safe Lab Website Vul Audit
              </p>
              <button
                type="button"
                onClick={() => {
                  setLabFixed((f) => !f);
                  if (!labFixed) notify('Lab vulnerability fixed Boss!', 'success');
                }}
                className={`rounded-lg px-3 py-1 text-[11px] font-semibold ${
                  labFixed
                    ? 'bg-emerald-500/20 text-emerald-200'
                    : 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                }`}
              >
                {labFixed ? 'Fixed (Safe)' : 'Fix Vul'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-[#07060c] p-2.5 font-mono text-[11px] text-slate-200">
              {labFixed
                ? '// Safe Patched Code\nnoteBox.textContent = userInput;\ncursor.execute("SELECT * FROM notes WHERE id = ?", (note_id,))'
                : '// Vulnerable Lab Code (XSS + Raw SQL)\nnoteBox.innerHTML = userInput;\ncursor.execute(f"SELECT * FROM notes WHERE id = {note_id}")'}
            </pre>
            <p className="text-[11px] text-slate-400">
              {labFixed
                ? 'Safe! `textContent` stops XSS ar parameterized `?` stops SQL Injection.'
                : 'Vul Found: `innerHTML` allows script injection & f-string SQL allows query manipulation. Click "Fix Vul"!'}
            </p>
          </div>
        )}
      </div>

      {/* 3-Question Lesson Quiz */}
      <div className="space-y-3 rounded-xl border border-white/10 bg-black/35 p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Award className="h-4 w-4 text-amber-300" />
            <span>Lesson Quiz (3 Questions)</span>
          </p>
          {quizSubmitted && (
            <span className="font-mono text-xs font-semibold text-emerald-300">
              Boss tui to pro hoye jaitasos!
            </span>
          )}
        </div>

        <div className="space-y-3">
          {currentLesson.quizzes.map((quiz, qIdx) => (
            <div key={qIdx} className="space-y-1.5 rounded-lg border border-white/10 bg-[#100e1b] p-3">
              <p className="text-xs font-medium text-white">
                {qIdx + 1}. {quiz.q}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {quiz.options.map((opt, optIdx) => {
                  const chosen = selectedAnswers[qIdx] === optIdx;
                  const isCorrect = quiz.answerIndex === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => {
                        setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
                        setQuizSubmitted(false);
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                        quizSubmitted && isCorrect
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : quizSubmitted && chosen && !isCorrect
                          ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : chosen
                          ? 'border-violet-400 bg-violet-600/30 text-white'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={Object.keys(selectedAnswers).length < 3}
          onClick={handleSubmitQuiz}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Complete Day {currentLesson.day} & Save Progress</span>
        </button>
      </div>

      {/* Lesson History + Strict Legal Guardrail */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <p className="mb-2 text-xs font-semibold text-white">
            Lesson History ({hackingTeacher.completedDays.length}/30)
          </p>
          {hackingTeacher.lessonHistory.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Ajke Day 1 quiz complete korlei history save hobe Boss!
            </p>
          ) : (
            <div className="max-h-28 space-y-1.5 overflow-y-auto">
              {hackingTeacher.lessonHistory.map((item) => (
                <div
                  key={item.day}
                  className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px]"
                >
                  <span className="truncate text-slate-200">
                    Day {item.day}: {item.title}
                  </span>
                  <span className="ml-2 shrink-0 font-mono text-emerald-300">
                    {item.score}/3
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-rose-500/25 bg-rose-950/20 p-3 text-[11px] text-rose-200">
          <p className="mb-1 flex items-center gap-1.5 font-semibold text-rose-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Strictly Legal Only (No Exceptions)</span>
          </p>
          <p className="leading-relaxed text-slate-300">
            Onno karo Facebook, WhatsApp, Instagram, phone, WiFi ba account hack kora sikhabe na. Sudhu tor nijer device, nijer file, o nijer banano lab website e practice hobe.
          </p>
        </div>
      </div>
    </div>
  );
};
