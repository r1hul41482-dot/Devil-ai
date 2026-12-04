import React, { useState } from 'react';
import { Code, Copy, Download, Eye, Globe, Hammer, Share2, Trash2 } from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { callForgeWithCapacitorFallback } from '../utils/aiClient';

export const WebsiteForge: React.FC = () => {
  const { state, updateState, notify } = useRuqaiya();
  const [description, setDescription] = useState('A moody coffee roastery in Pune');
  const [activeHtml, setActiveHtml] = useState(state.websites[0]?.html || '');
  const [viewMode, setViewMode] = useState<'preview' | 'code'>('preview');
  const [building, setBuilding] = useState(false);

  const handleBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || building) return;
    setBuilding(true);
    try {
      const data = await callForgeWithCapacitorFallback(
        description.trim(),
        state.keys.customGeminiKey
      );
      if (data.html) {
        setActiveHtml(data.html);
        updateState(
          (prev) => ({
            ...prev,
            websites: [
              {
                id: `web-${Date.now()}`,
                description: description.trim(),
                html: data.html,
                createdAt: new Date().toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              },
              ...prev.websites.slice(0, 9),
            ],
          }),
          'Website baniye dilam Boss!'
        );
      }
    } catch {
      notify('Eita hoilo na Boss, arekta try kori', 'warning');
    } finally {
      setBuilding(false);
    }
  };

  const handleCopy = () => {
    if (!activeHtml) return;
    void navigator.clipboard?.writeText(activeHtml);
    notify('HTML copy hoye gese Boss!');
  };

  const handleDownload = () => {
    if (!activeHtml) return;
    const blob = new Blob([activeHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'website.html';
    a.click();
    URL.revokeObjectURL(url);
    notify('website.html save holo Boss!', 'success');
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Website Forge</h2>
        <p className="mt-1 text-xs text-slate-400">
          Describe a website and watch it get built. You can also just say it to {state.assistant.name} — &ldquo;ek cafe ki website banao&rdquo;.
        </p>
      </div>

      <form onSubmit={handleBuild} className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="A moody coffee roastery in Pune"
          className="min-h-[48px] flex-1 rounded-2xl border border-white/15 bg-black/45 px-4 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={building || !description.trim()}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-700 px-6 text-sm font-semibold text-white hover:from-amber-500 hover:to-amber-600 disabled:opacity-50"
        >
          <Hammer className="h-4 w-4" />
          <span>{building ? 'Building...' : 'Build it'}</span>
        </button>
      </form>

      {activeHtml ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium ${
                  viewMode === 'preview' ? 'bg-violet-600 text-white' : 'text-slate-300'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Live Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('code')}
                className={`flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium ${
                  viewMode === 'code' ? 'bg-violet-600 text-white' : 'text-slate-300'
                }`}
              >
                <Code className="h-3.5 w-3.5" />
                <span>HTML Source</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-3 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Save website.html</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!activeHtml) return;
                  if (navigator.share) {
                    try {
                      await navigator.share({
                        title: description || 'Ruqaiya Forged Website',
                        text: activeHtml.slice(0, 500),
                      });
                      notify('Website share holo Boss!', 'success');
                      return;
                    } catch {
                      // fallback to clipboard
                    }
                  }
                  void navigator.clipboard?.writeText(activeHtml);
                  notify('HTML copied for Share Boss!', 'success');
                }}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {viewMode === 'preview' ? (
            <iframe
              title="Website Forge Preview"
              srcDoc={activeHtml}
              sandbox="allow-scripts"
              className="h-[460px] w-full rounded-2xl border border-white/15 bg-white"
            />
          ) : (
            <pre className="max-h-[460px] overflow-auto rounded-2xl border border-white/15 bg-black/60 p-4 font-mono text-xs text-slate-200">
              {activeHtml}
            </pre>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 py-16 text-center">
          <Globe className="h-8 w-8 text-amber-400/70" />
          <p className="mt-3 text-sm font-medium text-slate-300">
            Click &ldquo;Build it&rdquo; to forge a complete single-file HTML website
          </p>
        </div>
      )}

      {/* Website History */}
      {state.websites.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-semibold text-white">Website History</h3>
          <div className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#141222]">
            {state.websites.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-3 p-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveHtml(w.html);
                    setViewMode('preview');
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-medium text-white">{w.description}</p>
                  <p className="text-xs text-slate-400">Built at {w.createdAt}</p>
                </button>
                <button
                  type="button"
                  aria-label="Delete forged website"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      websites: prev.websites.filter((item) => item.id !== w.id),
                    }));
                    notify('Website history delete holo Boss!');
                  }}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
