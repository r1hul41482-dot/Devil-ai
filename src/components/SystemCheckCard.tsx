import React from 'react';
import {
  Activity,
  CheckCircle2,
  MessageSquare,
  RefreshCw,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import type { SystemCheckReport } from '../types/ruqaiya';

export const SystemCheckReportCard: React.FC<{
  report: SystemCheckReport;
  compact?: boolean;
}> = ({ report, compact = false }) => {
  const { fixSystemCheckProblems, runSystemCheck, systemCheckProgress } = useRuqaiya();
  const isAllOk = report.problemCount === 0;

  return (
    <div
      className={`mt-2.5 overflow-hidden rounded-2xl border ${
        isAllOk
          ? 'border-emerald-400/35 bg-[#0d1814]/90'
          : 'border-amber-400/35 bg-[#191314]/90'
      }`}
    >
      {/* Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 ${
          isAllOk ? 'border-emerald-400/20 bg-emerald-500/10' : 'border-amber-400/20 bg-amber-500/10'
        }`}
      >
        <div className="flex items-center gap-2">
          <Activity
            className={`h-4 w-4 ${isAllOk ? 'text-emerald-300' : 'text-amber-300'}`}
          />
          <div>
            <p className="font-display text-xs font-bold tracking-wide text-white uppercase">
              Ruqaiya System Check Report · {report.checkedAt}
            </p>
            <p className="text-[11px] text-slate-300">
              {report.totalFeatures} features: {report.onFeatures} ON · {report.offFeatures} OFF
            </p>
          </div>
        </div>

        <span
          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
            isAllOk
              ? 'bg-emerald-500/20 text-emerald-200'
              : 'bg-rose-500/20 text-rose-200'
          }`}
        >
          {isAllOk ? '8/8 Full Fit ✅' : `${report.problemCount} Problem ❌`}
        </span>
      </div>

      {/* 8 Diagnostic Rows */}
      <div className={`grid gap-2 p-3 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
        {report.items.map((item) => (
          <div
            key={item.id}
            className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left ${
              item.ok
                ? 'border-white/10 bg-black/35'
                : 'border-rose-400/35 bg-rose-950/30'
            }`}
          >
            {item.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">{item.statusText}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{item.detail}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/25 px-3.5 py-2.5">
        <button
          type="button"
          disabled={systemCheckProgress.running}
          onClick={() => void runSystemCheck()}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 text-[11px] font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Re-check</span>
        </button>

        {!isAllOk && (
          <button
            type="button"
            onClick={() => fixSystemCheckProblems(report)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Haan, Thik Kore Dao</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const SystemCheckModalOverlay: React.FC = () => {
  const { systemCheckProgress, closeSystemCheck, setActiveTab } = useRuqaiya();

  if (!systemCheckProgress.open) return null;

  const pct = Math.min(100, Math.round((systemCheckProgress.step / 8) * 100));

  return (
    <div
      role="dialog"
      aria-label="Ruqaiya System Check"
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#120f1e] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Ruqaiya System Check · Self Diagnostic
              </h3>
              <p className="text-xs text-slate-400">
                {systemCheckProgress.running
                  ? systemCheckProgress.text
                  : 'Diagnostic complete — Report saved to Chat'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeSystemCheck}
            aria-label="Close System Check"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5">
          {systemCheckProgress.running ? (
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between text-sm font-semibold text-cyan-200">
                <span>{systemCheckProgress.text}</span>
                <span className="font-mono tabular-nums">{systemCheckProgress.step}/8</span>
              </div>

              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
                {[
                  '1/8 Mic',
                  '2/8 Voice',
                  '3/8 Internet',
                  '4/8 Memory',
                  '5/8 Battery+Perm',
                  '6/8 Feature',
                  '7/8 App Health',
                  '8/8 Teacher',
                ].map((label, idx) => {
                  const done = systemCheckProgress.step > idx + 1;
                  const active = systemCheckProgress.step === idx + 1;
                  return (
                    <div
                      key={label}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                        done
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          : active
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-white/10 bg-black/30 text-slate-500'
                      }`}
                    >
                      {done ? '✅ ' : active ? '⏳ ' : ''}
                      {label}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : systemCheckProgress.report ? (
            <div className="space-y-3">
              <p className="rounded-xl border border-white/10 bg-black/35 px-4 py-3 text-sm leading-relaxed text-slate-100">
                {systemCheckProgress.report.summarySpeech}
              </p>
              <SystemCheckReportCard report={systemCheckProgress.report} />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    closeSystemCheck();
                    setActiveTab('chat');
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Chat e Dekho</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
