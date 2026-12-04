import React, { useState } from 'react';
import {
  ArrowRight,
  Brain,
  Code2,
  ExternalLink,
  Globe,
  MessageSquare,
  PenTool,
  Phone,
  Send,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { GoogleFourColorMicIcon, RuqaiyaOrb } from './RuqaiyaOrb';

export const HomeView: React.FC = () => {
  const {
    state,
    setActiveTab,
    setLiveVoiceOpen,
    setVoiceSheetOpen,
    sendChatMessage,
    notify,
    setLastAgentPrompt,
    logBrainActivity,
  } = useRuqaiya();

  const [askText, setAskText] = useState('');

  const bgGradient = (() => {
    switch (state.home.bgPreset) {
      case 'Purple':
        return 'bg-gradient-to-b from-[#1a0f2e] via-[#0e091b] to-[#08070e]';
      case 'Blue':
        return 'bg-gradient-to-b from-[#0b192e] via-[#081020] to-[#070910]';
      case 'Pink':
        return 'bg-gradient-to-b from-[#2b0f22] via-[#150814] to-[#09060a]';
      case 'Custom':
        return '';
      default:
        return 'bg-gradient-to-b from-[#100e1c] via-[#0a0912] to-[#08070e]';
    }
  })();

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!askText.trim()) return;
    const text = askText.trim();
    setAskText('');
    setActiveTab('chat');
    await sendChatMessage(text, 'chat');
  };

  const quickActions = [
    {
      key: 'openApp' as const,
      title: 'Open an app',
      example: '"YouTube kholo"',
      icon: ExternalLink,
      onRun: () => {
        logBrainActivity('app', 'YouTube khullo', 'Home Quick Action: YouTube kholo');
        notify('YouTube khullam Boss!', 'success');
        setLastAgentPrompt('YouTube kholo');
        setActiveTab('agent');
      },
    },
    {
      key: 'callSomeone' as const,
      title: 'Call someone',
      example: '"Khan Baba ke call koro"',
      icon: Phone,
      onRun: () => {
        logBrainActivity('call', 'Khan Baba ke call korlo', 'Home Quick Action');
        notify('Khan Baba ke call lagacchi!', 'success');
        setLastAgentPrompt('Khan Baba ke call koro');
        setActiveTab('agent');
      },
    },
    {
      key: 'sendMessage' as const,
      title: 'Send a message',
      example: '"Khan Baba ke WhatsApp koro"',
      icon: MessageSquare,
      onRun: () => {
        logBrainActivity('app', 'WhatsApp khullo (Khan Baba)', 'Home Quick Action');
        notify('WhatsApp khullam Boss!', 'success');
        setLastAgentPrompt('WhatsApp kholo Khan Baba ke search koro');
        setActiveTab('agent');
      },
    },
    {
      key: 'buildWebsite' as const,
      title: 'Build a website',
      example: '"ek cafe ki website banao"',
      icon: Globe,
      onRun: () => {
        notify('Website Forge khullam Boss!');
        setActiveTab('forge');
      },
    },
    {
      key: 'sketchPhoto' as const,
      title: 'Sketch a photo',
      example: '"drawing banao"',
      icon: PenTool,
      onRun: () => {
        notify('Sketch Studio khullam Boss!');
        setActiveTab('sketch');
      },
    },
    {
      key: 'talkToRuqaiya' as const,
      title: `Talk to ${state.assistant.name}`,
      example: 'Start voice conversation',
      icon: Sparkles,
      onRun: () => {
        setLiveVoiceOpen(true);
      },
    },
    {
      key: 'askAnything' as const,
      title: 'Ask anything',
      example: 'Start text conversation',
      icon: Code2,
      onRun: () => {
        setActiveTab('chat');
      },
    },
  ];

  const visibleQuickActions = quickActions.filter((qa) => state.home.showQuickActions[qa.key]);

  return (
    <div
      className={`min-h-full rounded-3xl p-4 sm:p-6 lg:p-8 ${bgGradient}`}
      style={
        state.home.bgPreset === 'Custom'
          ? { backgroundColor: state.home.customBgColor }
          : undefined
      }
    >
      {/* Hero Banner: Portrait + Left/Right Headlines + Center Orb */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#120f1e] lg:col-span-7 lg:min-h-[400px]">
          <img
            src={state.home.portraitUrl}
            alt={state.assistant.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#08070e] via-[#08070e]/45 to-black/30" />

          {/* Top subtle row inside hero */}
          <div className="relative z-10 flex items-center justify-between gap-2 p-5">
            <span className="text-xs font-semibold tracking-wider text-violet-200 uppercase">
              RUQAIYA AI · YOUR AI ASSISTANT · {state.assistant.personality}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('owner')}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-black/50 px-3 text-xs font-medium text-white backdrop-blur-md hover:bg-black/70"
              >
                <Sliders className="h-3.5 w-3.5 text-violet-300" />
                <span>Boss Control</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                aria-label="Home Settings Gear"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-white/15 bg-black/50 text-white backdrop-blur-md hover:bg-black/70"
              >
                <Settings className="h-4 w-4 text-cyan-300" />
              </button>
            </div>
          </div>

          {/* Left & Right headlines + Greeting */}
          <div className="relative z-10 flex flex-col gap-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {state.home.headlineLeft}
                </h1>
                <p className="mt-1 text-sm text-amber-200/90">
                  {state.assistant.greeting}
                </p>
              </div>
              <p className="font-display text-base font-medium text-violet-200 sm:text-lg">
                {state.home.headlineRight}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Orb + Ask Bar Panel */}
        <div className="flex flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-[#12101e]/90 p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Voice & Command Orb
              </h2>
              <p className="text-xs text-slate-400">
                Style: {state.home.orbStyle} · {state.toggles.voiceOn ? 'TTS Ready' : 'Text Mode'}
              </p>
              {state.feelings?.devilFeelingEnabled && (
                <p className="mt-1 text-xs font-medium text-amber-200">
                  Devil Mood:{' '}
                  <span className="font-semibold text-white">{state.feelings.devilMood}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label="Open Settings"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            <RuqaiyaOrb
              styleName={state.home.orbStyle}
              mode={state.toggles.micOn ? 'listening' : 'idle'}
              size="md"
              reduceMotion={state.home.reduceMotion}
              onClick={() => setLiveVoiceOpen(true)}
              label="Tap to Talk"
            />
          </div>

          <form onSubmit={handleAskSubmit} className="space-y-3">
            <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-black/45 p-1.5">
              <button
                type="button"
                onClick={() => setVoiceSheetOpen(true)}
                aria-label="Google style voice search"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl hover:bg-white/10"
              >
                <GoogleFourColorMicIcon className="h-5 w-5" />
              </button>
              <input
                type="text"
                value={askText}
                onChange={(e) => setAskText(e.target.value)}
                placeholder="Ask me anything..."
                className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition-colors hover:bg-violet-500"
                aria-label="Send prompt"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Owner: {state.owner.name} ({state.owner.username})</span>
              <button
                type="button"
                onClick={() => setActiveTab('brain')}
                className="inline-flex items-center gap-1.5 font-medium text-violet-300 hover:underline"
              >
                <Brain className="h-3.5 w-3.5 text-violet-300" />
                <span>
                  Devil Brain Power: <strong className="font-mono text-white">{state.devilBrain.powerPercent}%</strong>
                </span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 3 Primary Studio Cards (Chat / Create Image / Write) */}
      {(state.home.showCards.chat ||
        state.home.showCards.createImage ||
        state.home.showCards.write) && (
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {state.home.showCards.chat && (
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141222] p-5 text-left transition-colors hover:border-violet-400/40 hover:bg-[#19162b]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                  <MessageSquare className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-violet-300" />
              </div>
              <div className="mt-4">
                <h3 className="font-display text-base font-semibold text-white">Chat</h3>
                <p className="mt-1 text-xs text-slate-400">Get instant answers</p>
              </div>
            </button>
          )}

          {state.home.showCards.createImage && (
            <button
              type="button"
              onClick={() => setActiveTab('sketch')}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141222] p-5 text-left transition-colors hover:border-amber-400/40 hover:bg-[#19162b]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
                  <PenTool className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-amber-300" />
              </div>
              <div className="mt-4">
                <h3 className="font-display text-base font-semibold text-white">Create Image</h3>
                <p className="mt-1 text-xs text-slate-400">Photos into sketches</p>
              </div>
            </button>
          )}

          {state.home.showCards.write && (
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#141222] p-5 text-left transition-colors hover:border-cyan-400/40 hover:bg-[#19162b]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                  <Wand2 className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-cyan-300" />
              </div>
              <div className="mt-4">
                <h3 className="font-display text-base font-semibold text-white">Write</h3>
                <p className="mt-1 text-xs text-slate-400">Notes, code, content</p>
              </div>
            </button>
          )}
        </section>
      )}

      {/* 7 Quick Actions */}
      {visibleQuickActions.length > 0 && (
        <section className="mt-8 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Quick actions</h2>
              <p className="text-xs text-slate-400">
                Tap one to start. Say it the way you would to a friend — Bangla, English or both.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('lab')}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <Shield className="h-3.5 w-3.5 text-emerald-400" />
              <span>Attack & Defense Lab</span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {visibleQuickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <button
                  key={qa.key}
                  type="button"
                  onClick={qa.onRun}
                  className="flex min-h-[76px] items-center gap-3.5 rounded-2xl border border-white/10 bg-[#12101d] p-4 text-left transition-colors hover:border-violet-400/40 hover:bg-[#181528]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-violet-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{qa.title}</p>
                    <p className="truncate text-xs text-slate-400">{qa.example}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
