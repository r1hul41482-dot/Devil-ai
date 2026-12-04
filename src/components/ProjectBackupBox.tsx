import React, { useMemo, useState } from 'react';
import { Archive, CheckCircle2, Download, X } from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { buildProjectZipInBrowser, collectProjectBackupSummary } from '../utils/projectBackup';
import { speakWithRuqaiyaVoice } from '../utils/speech';

const ZIP_FILENAME = 'ruqaiya-pro-v23-all-in-one.zip';

export const ProjectBackupBox: React.FC = () => {
  const { state, notify } = useRuqaiya();
  const summary = useMemo(() => collectProjectBackupSummary(), []);

  const [popupOpen, setPopupOpen] = useState(false);
  const [phase, setPhase] = useState<'confirm' | 'building' | 'done'>('confirm');
  const [percent, setPercent] = useState(0);
  const [processedFiles, setProcessedFiles] = useState(0);

  const handleOpenPopup = () => {
    setPhase('confirm');
    setPercent(0);
    setProcessedFiles(0);
    setPopupOpen(true);
  };

  const handleStartDownload = async () => {
    setPhase('building');
    setPercent(5);
    setProcessedFiles(0);

    try {
      const blob = await buildProjectZipInBrowser(summary, (pct, done, _total) => {
        setPercent(pct);
        setProcessedFiles(done);
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = ZIP_FILENAME;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setPhase('done');
      notify(
        `Hoye gese Boss! ${ZIP_FILENAME} (${summary.totalFiles} ta file, ${summary.formattedSize})`,
        'success'
      );
      speakWithRuqaiyaVoice(
        `Hoye gese Boss! Sob kichu ekta zip e ready: Total Files ${summary.totalFiles} ta, Total Size ${summary.formattedSize}!`,
        {
          voiceId: state.assistant.voiceId,
          speedMultiplier: state.assistant.speechSpeed,
          volume: state.assistant.voiceVolume,
          enabled: true,
        }
      );
    } catch {
      setPopupOpen(false);
      notify('Zip banano hoy nai Boss, abar try koro!', 'warning');
    }
  };

  return (
    <>
      {/* PROJECT BACKUP CARD (Settings er sobar niche) */}
      <section
        aria-label="PROJECT BACKUP"
        className="space-y-4 rounded-2xl border border-emerald-400/35 bg-[#121622] p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Archive className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
                PROJECT BACKUP
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                Ruqaiya Full Project Backup
              </h3>
            </div>
          </div>
          <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
            All-in-One 1 ZIP
          </span>
        </div>

        {/* Auto-updated count & size shown BEFORE download */}
        <div className="grid gap-3 rounded-xl border border-white/10 bg-black/35 p-4 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">
              Web App ({summary.webFilesCount}) + Android Kotlin ({summary.androidFilesCount})
            </p>
            <p className="font-mono text-base font-bold text-white tabular-nums">
              Total Files: {summary.totalFiles} ta
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Single Archive Size</p>
            <p className="font-mono text-base font-bold text-emerald-300 tabular-nums">
              Total Size: {summary.formattedSize}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenPopup}
          className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-5 text-sm font-bold tracking-wide text-white shadow-lg transition-colors hover:bg-emerald-500 active:scale-[0.99]"
        >
          <Download className="h-5 w-5" />
          <span>DOWNLOAD FULL PROJECT ZIP</span>
        </button>

        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Sob file (React + Express + Assets + Android Kotlin) ekta ZIP e</span>
          <a
            href="/api/backup/all-in-one.zip"
            download={ZIP_FILENAME}
            className="font-semibold text-emerald-300 underline hover:text-emerald-200"
          >
            Direct Link
          </a>
        </div>
      </section>

      {/* POPUP MODAL */}
      {popupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-5 rounded-3xl border border-emerald-400/35 bg-[#12101e] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-emerald-300 uppercase">
                  PROJECT BACKUP
                </p>
                <h3 className="font-display text-xl font-bold text-white">
                  Ruqaiya Full Project
                </h3>
              </div>
              {phase !== 'building' && (
                <button
                  type="button"
                  onClick={() => setPopupOpen(false)}
                  aria-label="Close popup"
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>

            {phase === 'confirm' && (
              <>
                <div className="space-y-1.5 rounded-2xl border border-white/10 bg-black/40 p-4 text-sm">
                  <p className="font-semibold text-white">Ruqaiya Full Project (All-in-One)</p>
                  <p className="font-mono text-slate-200 tabular-nums">
                    Total Files: {summary.totalFiles} ta
                  </p>
                  <p className="font-mono text-emerald-300 tabular-nums">
                    Total Size: {summary.formattedSize}
                  </p>
                  <p className="text-xs text-slate-400">
                    Web App ({summary.webFilesCount}) + Android Studio Kotlin ({summary.androidFilesCount})
                  </p>
                  <p className="pt-2 text-sm font-medium text-amber-200">
                    Tumi ki Download korte chao?
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => void handleStartDownload()}
                    className="min-h-[46px] rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    HAAN DOWNLOAD KORO
                  </button>
                  <button
                    type="button"
                    onClick={() => setPopupOpen(false)}
                    className="min-h-[46px] rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    NA
                  </button>
                </div>
              </>
            )}

            {phase === 'building' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm font-semibold text-white">
                  <span>Zip Banaitasi... {percent}%</span>
                  <span className="font-mono text-emerald-300 tabular-nums">{percent}%</span>
                </div>

                <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-150"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <p className="font-mono text-xs text-slate-300 tabular-nums">
                  {processedFiles} / {summary.totalFiles} file hoye gese...
                </p>
              </div>
            )}

            {phase === 'done' && (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-300" />
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-white">Hoye gese Boss!</p>
                    <p className="font-mono text-xs text-emerald-200">
                      File: {ZIP_FILENAME}
                    </p>
                    <p className="font-mono text-xs text-slate-200 tabular-nums">
                      Total Files: {summary.totalFiles} ta
                    </p>
                    <p className="font-mono text-xs text-slate-200 tabular-nums">
                      Total Size: {summary.formattedSize}
                    </p>
                    <p className="pt-1 text-xs font-semibold text-amber-200">
                      Web App + Android Kotlin sob ei 1 ta ZIP e ache Boss!
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPopupOpen(false)}
                  className="min-h-[44px] w-full rounded-xl bg-white/10 text-xs font-semibold text-white hover:bg-white/15"
                >
                  Thik ache Boss
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
