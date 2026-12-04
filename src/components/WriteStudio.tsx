import React, { useState } from 'react';
import { Copy, PenLine, Volume2 } from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { callWriteWithCapacitorFallback } from '../utils/aiClient';
import { speakWithRuqaiyaVoice } from '../utils/speech';

export const WriteStudio: React.FC = () => {
  const { state, notify } = useRuqaiya();
  const [prompt, setPrompt] = useState('');
  const [format, setFormat] = useState('Structured Notes');
  const [language, setLanguage] = useState('Bangla + English');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    setLoading(true);
    try {
      const data = await callWriteWithCapacitorFallback(
        prompt.trim(),
        format,
        language,
        state.keys.customGeminiKey
      );
      if (data.content) {
        setOutput(data.content);
        notify('Likha hoye gese Boss!', 'success');
      }
    } catch {
      notify('Eita hoilo na Boss, arekta try kori', 'warning');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Write Studio</h2>
        <p className="mt-1 text-xs text-slate-400">
          Notes, code, and structured Bangla + English content crafted by {state.assistant.name}.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              <option>Structured Notes</option>
              <option>Clean Code</option>
              <option>Essay / Article</option>
              <option>WhatsApp / Email Draft</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white focus:border-cyan-400 focus:outline-none"
            >
              <option>Bangla + English</option>
              <option>Bangla</option>
              <option>Hinglish</option>
              <option>English</option>
            </select>
          </div>
        </div>

        <textarea
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Help me write... (e.g., Daily productivity routine in Bangla + English, or a Python automation script)"
          className="w-full rounded-2xl border border-white/15 bg-black/40 p-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />

        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="flex min-h-[46px] items-center gap-2 rounded-xl bg-cyan-500 px-6 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          <PenLine className="h-4 w-4" />
          <span>{loading ? 'Writing...' : 'Generate Draft'}</span>
        </button>
      </form>

      {output && (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-cyan-300">
              {format} · {language}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(output);
                  notify('Copy hoye gese');
                }}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs text-slate-200 hover:bg-white/10"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  speakWithRuqaiyaVoice(output, {
                    voiceId: state.assistant.voiceId,
                    speedMultiplier: state.assistant.speechSpeed,
                    volume: state.assistant.voiceVolume,
                    enabled: true,
                  })
                }
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs text-slate-200 hover:bg-white/10"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Speak</span>
              </button>
            </div>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-200">
            {output}
          </pre>
        </div>
      )}
    </div>
  );
};
