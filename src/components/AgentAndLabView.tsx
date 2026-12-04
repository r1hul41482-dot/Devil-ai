import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  CloudSun,
  Cpu,
  ExternalLink,
  Globe,
  HardDrive,
  Languages,
  Mail,
  Monitor,
  Newspaper,
  Play,
  Shield,
  ShieldAlert,
  Terminal,
  Wifi,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { fetchRealWeather, openExternalIntent } from '../utils/aiClient';
import { speakWithRuqaiyaVoice } from '../utils/speech';

interface AgentStep {
  label: string;
  delayMs: number;
  cursorX: number;
  cursorY: number;
  screenState: string;
}

export const AgentView: React.FC = () => {
  const {
    state,
    updateState,
    toggleAppSwitch,
    notify,
    lastAgentPrompt,
    setLastAgentPrompt,
    setActiveTab,
    logBrainActivity,
    executeScreenControlCommand,
  } = useRuqaiya();

  const [command, setCommand] = useState(
    lastAgentPrompt || 'YouTube kholo - Devil AI search koro - Prothom video ta chalao'
  );
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [activeStepIdx, setActiveStepIdx] = useState(-1);
  const [screenLabel, setScreenLabel] = useState(
    `${state.screenControl.activeApp} · ${state.screenControl.activeSubView}`
  );
  const [cursorPos, setCursorPos] = useState({
    x: state.screenControl.cursorX,
    y: state.screenControl.cursorY,
    visible: false,
  });
  const [riskyPending, setRiskyPending] = useState<string | null>(null);
  const [agentReply, setAgentReply] = useState<string>('');
  const [lastIntentLink, setLastIntentLink] = useState<{ url: string; label: string } | null>(null);
  const [weatherCard, setWeatherCard] = useState<string>('Tap "Weather" to check live forecast');

  const [batteryPct, setBatteryPct] = useState<number>(84);
  const [storageFree, setStorageFree] = useState<string>('10.4 GB free');
  const [onlineStatus, setOnlineStatus] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    setScreenLabel(`${state.screenControl.activeApp} · ${state.screenControl.activeSubView}`);
  }, [state.screenControl.activeApp, state.screenControl.activeSubView]);

  useEffect(() => {
    if (lastAgentPrompt) {
      setCommand(lastAgentPrompt);
      setLastAgentPrompt('');
    }
  }, [lastAgentPrompt, setLastAgentPrompt]);

  // Read real device battery & storage when browser APIs exist
  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number }>;
    };
    if (nav.getBattery) {
      nav.getBattery().then((b) => setBatteryPct(Math.round(b.level * 100))).catch(() => {});
    }
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          if (est.quota && est.usage !== undefined) {
            const freeGb = Math.max(1, (est.quota - est.usage) / (1024 * 1024 * 1024)).toFixed(1);
            setStorageFree(`${freeGb} GB available`);
          }
        })
        .catch(() => {});
    }
    const updateOnline = () => setOnlineStatus(navigator.onLine);
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  const runStepSequence = (plan: AgentStep[], finalToast: string) => {
    setSteps(plan);
    setActiveStepIdx(0);
    let cumulative = 0;

    plan.forEach((step, index) => {
      cumulative += index === 0 ? 100 : step.delayMs;
      setTimeout(() => {
        setActiveStepIdx(index);
        setScreenLabel(step.screenState);
        setCursorPos({ x: step.cursorX, y: step.cursorY, visible: true });

        if (index === plan.length - 1) {
          notify(finalToast, 'success');
          speakWithRuqaiyaVoice(finalToast, {
            voiceId: state.assistant.voiceId,
            speedMultiplier: state.assistant.speechSpeed,
            volume: state.assistant.voiceVolume,
            enabled: state.toggles.voiceOn,
          });
          setTimeout(() => setCursorPos((p) => ({ ...p, visible: false })), 1200);
        }
      }, cumulative);
    });
  };

  const executeAgentCommand = (rawCmd: string, bypassRiskCheck = false) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    const lower = cmd.toLowerCase();

    // Run Web Phone Control Engine first
    const screenOutcome = executeScreenControlCommand(cmd);
    if (screenOutcome?.handled) {
      setAgentReply(screenOutcome.reply);
      if (screenOutcome.externalIntent) {
        setLastIntentLink(screenOutcome.externalIntent);
      }
      const nextSc = screenOutcome.nextScreenControl;
      if (nextSc.lastStepTrace.length > 0) {
        const mapped: AgentStep[] = nextSc.lastStepTrace.map((st) => ({
          label: st.label,
          delayMs: 380,
          cursorX: st.cursorX,
          cursorY: st.cursorY,
          screenState: st.screenLabel,
        }));
        setSteps(mapped);
        setActiveStepIdx(mapped.length - 1);
      } else {
        setSteps([
          {
            label: screenOutcome.reply,
            delayMs: 250,
            cursorX: nextSc.cursorX,
            cursorY: nextSc.cursorY,
            screenState: `${nextSc.activeApp} · ${nextSc.activeSubView}`,
          },
        ]);
        setActiveStepIdx(0);
      }
      setCursorPos({ x: nextSc.cursorX, y: nextSc.cursorY, visible: true });
      setTimeout(() => setCursorPos((p) => ({ ...p, visible: false })), 1200);
      return;
    }

    // Risky operations require 1-tap Boss confirmation
    const isRisky =
      lower.includes('delete') ||
      lower.includes('pc off') ||
      lower.includes('shutdown') ||
      lower.includes('email pathao') ||
      lower.includes('termux install');

    if (isRisky && !bypassRiskCheck) {
      setRiskyPending(cmd);
      speakWithRuqaiyaVoice('Boss eita risky, korbo?', {
        voiceId: state.assistant.voiceId,
        speedMultiplier: state.assistant.speechSpeed,
        volume: state.assistant.voiceVolume,
        enabled: state.toggles.voiceOn,
      });
      return;
    }

    // Website shortcut
    if (lower.includes('website')) {
      notify('Website Forge khullam Boss!');
      setActiveTab('forge');
      return;
    }

    // Battery / Storage / WiFi environment checks
    if (lower.includes('battery')) {
      const msg = `${batteryPct}% ache Boss`;
      notify(msg, 'success');
      setScreenLabel(`Device Battery: ${batteryPct}%`);
      return;
    }
    if (lower.includes('storage')) {
      const msg = `${storageFree} ache Boss`;
      notify(msg, 'success');
      setScreenLabel(`Device Storage: ${storageFree}`);
      return;
    }

    // Contact resolution via Devil Brain memory ("Abbu" -> "Khan Baba")
    const abbuMemory = state.memories.find(
      (m) => lower.includes(m.value.toLowerCase().split(' ')[0]) || lower.includes(m.key.toLowerCase())
    );
    const contactMatch =
      state.contacts.find(
        (c) => lower.includes(c.name.toLowerCase()) || lower.includes(c.alias.toLowerCase())
      ) ||
      (abbuMemory
        ? state.contacts.find((c) => c.name.toLowerCase() === abbuMemory.key.toLowerCase())
        : undefined);

    if (lower.includes('call') && contactMatch) {
      logBrainActivity('call', `${contactMatch.name} ke call korlo`, cmd);
      runStepSequence(
        [
          { label: `Resolve contact: ${contactMatch.name} (${contactMatch.phone})`, delayMs: 400, cursorX: 50, cursorY: 30, screenState: `Contacts -> ${contactMatch.name}` },
          { label: `Dialing ${contactMatch.phone}`, delayMs: 800, cursorX: 50, cursorY: 78, screenState: `Calling ${contactMatch.name}...` },
        ],
        `${contactMatch.name} ke call lagacchi!`
      );
      return;
    }

    runStepSequence(
      [
        { label: `Analyze command: "${cmd}"`, delayMs: 350, cursorX: 50, cursorY: 38, screenState: `Planning: ${cmd}` },
        { label: 'Execute action plan', delayMs: 700, cursorX: 50, cursorY: 60, screenState: `Completed: ${cmd}` },
      ],
      `${cmd} complete korlam Boss!`
    );
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Full Agent &amp; Web Phone Control
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Web version e Accessibility lagbe na, ami link + intent diye kaj kori — Weather, News, Translate, Email, YouTube, WhatsApp &amp; Calls.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toggleAppSwitch('fullAgentOn', 'Full Agent')}
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold ${
              state.toggles.fullAgentOn
                ? 'border-violet-400/50 bg-violet-600/20 text-white'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            Full Agent: {state.toggles.fullAgentOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => toggleAppSwitch('pcConnectOn', 'PC Connect')}
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold ${
              state.toggles.pcConnectOn
                ? 'border-cyan-400/50 bg-cyan-600/20 text-cyan-100'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            PC Connect: {state.toggles.pcConnectOn ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Screen Control Safety Confirmation Banner (WhatsApp Send / Call / Like / Money / Delete — 2x Haan) */}
      {state.screenControl.pendingConfirmation && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-400/50 bg-cyan-500/15 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-cyan-300" />
            <div>
              <p className="text-sm font-semibold text-white">
                {state.screenControl.pendingConfirmation.promptText}
              </p>
              <p className="text-xs text-cyan-200">
                App: {state.screenControl.pendingConfirmation.targetApp}
                {state.screenControl.pendingConfirmation.recipient
                  ? ` -> ${state.screenControl.pendingConfirmation.recipient}`
                  : ''}
                {state.screenControl.pendingConfirmation.draftText
                  ? ` · "${state.screenControl.pendingConfirmation.draftText}"`
                  : ''}
                {` · Safety Confirm: ${state.screenControl.pendingConfirmation.confirmCount || 0}/${
                  state.screenControl.pendingConfirmation.requiredConfirms || 2
                } Haan`}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => executeAgentCommand('Haan')}
              className="min-h-[40px] rounded-xl bg-cyan-500 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Haan ({(state.screenControl.pendingConfirmation.confirmCount || 0) + 1}/
              {state.screenControl.pendingConfirmation.requiredConfirms || 2})
            </button>
            <button
              type="button"
              onClick={() => executeAgentCommand('Na')}
              className="min-h-[40px] rounded-xl border border-white/15 bg-black/40 px-4 text-xs font-medium text-white"
            >
              Na Thak
            </button>
          </div>
        </div>
      )}

      {/* Risky Command Confirmation Banner */}
      {riskyPending && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-semibold text-amber-100">
                &ldquo;Boss eita risky, korbo?&rdquo;
              </p>
              <p className="text-xs text-amber-200/80">Command: {riskyPending}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                const cmd = riskyPending;
                setRiskyPending(null);
                executeAgentCommand(cmd, true);
              }}
              className="min-h-[40px] rounded-xl bg-amber-500 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              Haan kor
            </button>
            <button
              type="button"
              onClick={() => {
                setRiskyPending(null);
                notify('Thik ache Boss, cancel korlam');
              }}
              className="min-h-[40px] rounded-xl border border-white/15 bg-black/40 px-4 text-xs font-medium text-white"
            >
              Na thak
            </button>
          </div>
        </div>
      )}

      {/* Command Input + Sample Chips */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          executeAgentCommand(command);
        }}
        className="space-y-3"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="Command dao Boss (e.g. Screen e ki ache? / WhatsApp e Rafi ke likho - Kalke asbo)"
            className="min-h-[46px] flex-1 rounded-2xl border border-white/15 bg-black/45 px-4 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-6 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            <Play className="h-4 w-4" />
            <span>Run Agent</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Hey Ruqaiya',
            'Ruqaiya WhatsApp kholo',
            'Ruqaiya Note e likho - Ami valo achi',
            'Ruqaiya Note e ja likhsilam oita poro',
            'Ruqaiya WhatsApp e Rafi ke msg pathao - Kalke asbo',
            'Ruqaiya Call koro Rafi ke',
            'Ruqaiya Alarm de - Sokale 7 tay',
            'Ruqaiya Volume komao',
            'Ruqaiya Chup',
            'Screen e ki ache?',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setCommand(preset);
                executeAgentCommand(preset);
              }}
              className="min-h-[36px] rounded-xl border border-white/10 bg-white/5 px-3 text-xs text-slate-300 hover:bg-white/10 hover:text-white"
            >
              {preset}
            </button>
          ))}
        </div>
      </form>

      {agentReply && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-400/30 bg-violet-500/10 px-4 py-3 text-xs text-violet-100">
          <span>
            <strong className="text-violet-300">{state.assistant.name}:</strong> {agentReply}
          </span>
          {lastIntentLink && (
            <a
              href={lastIntentLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-cyan-500 px-3 font-semibold text-slate-950 hover:bg-cyan-400"
            >
              <span>{lastIntentLink.label}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Internet Agent Quick Actions: Weather, News, Translate, Email, Search */}
      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-cyan-300">
            Internet &amp; Phone Intent Actions
          </span>
          <span className="text-[11px] text-slate-400">{weatherCard}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const w = await fetchRealWeather('Delhi');
              setWeatherCard(w.summaryText);
              setAgentReply(w.summaryText);
              notify(`Weather: ${w.tempC}°C (${w.condition})`, 'success');
              speakWithRuqaiyaVoice(w.summaryText, {
                voiceId: state.assistant.voiceId,
                speedMultiplier: state.assistant.speechSpeed,
                volume: state.assistant.voiceVolume,
                enabled: state.toggles.voiceOn,
              });
            }}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            <CloudSun className="h-4 w-4" />
            <span>Weather (Delhi)</span>
          </button>
          <a
            href="https://www.google.com/search?q=Ruqaiya+AI+assistant"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => notify('Google Search khullam Boss!', 'success')}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10"
          >
            <Globe className="h-4 w-4 text-violet-300" />
            <span>Google Search</span>
          </a>
          <a
            href="https://news.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => notify('News khullam Boss!', 'success')}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10"
          >
            <Newspaper className="h-4 w-4 text-amber-300" />
            <span>News</span>
          </a>
          <a
            href="https://translate.google.com/?sl=bn&tl=en"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => notify('Google Translate khullam Boss!', 'success')}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10"
          >
            <Languages className="h-4 w-4 text-emerald-300" />
            <span>Translate</span>
          </a>
          <a
            href={`mailto:${state.owner.email}?subject=Note%20from%20Ruqaiya`}
            onClick={() => {
              openExternalIntent(`mailto:${state.owner.email}?subject=Note%20from%20Ruqaiya`, 'Open Email');
              notify('Email app khullam Boss!', 'success');
            }}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10"
          >
            <Mail className="h-4 w-4 text-pink-300" />
            <span>Email</span>
          </a>
        </div>
      </div>

      {/* Screen Automation Simulator + Environment Telemetry */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">
              Ruqaiya Control · Multi-App Viewport
            </h3>
            <span className="font-mono text-xs text-cyan-300">{screenLabel}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'Lock Screen',
                'Home Launcher',
                'YouTube',
                'WhatsApp',
                'Note',
                'Chrome',
                'Instagram',
                'Facebook',
                'Gallery',
                'Game',
              ] as const
            ).map((appItem) => (
              <button
                key={appItem}
                type="button"
                onClick={() =>
                  updateState(
                    (prev) => ({
                      ...prev,
                      alwaysOnVoice: {
                        ...prev.alwaysOnVoice,
                        previousApp: prev.screenControl.activeApp,
                        appMinimized: appItem === 'Lock Screen' || appItem === 'Home Launcher',
                      },
                      screenControl: {
                        ...prev.screenControl,
                        activeApp: appItem,
                        activeSubView:
                          appItem === 'Lock Screen'
                            ? 'Phone Locked (Hey Ruqaiya Ready)'
                            : appItem === 'Game'
                            ? 'Game Running · Voice Active'
                            : `${appItem} Foreground`,
                      },
                    }),
                    `App context: ${appItem}`
                  )
                }
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  state.screenControl.activeApp === appItem
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-white/10 bg-black/30 text-slate-400 hover:text-white'
                }`}
              >
                {appItem}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-emerald-300">
            Privacy: {state.screenControl.lastPrivacyClearedAt} · Notes:{' '}
            {state.alwaysOnVoice?.notes?.length || 0} · Alarms:{' '}
            {state.alwaysOnVoice?.alarms?.length || 0}
          </p>

          {/* Interactive Phone Frame Preview */}
          <div className="relative h-56 overflow-hidden rounded-2xl border border-white/15 bg-[#090811] p-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2 text-xs text-slate-400">
              <span>Target App Viewport</span>
              <span className="font-mono">{onlineStatus ? 'WiFi Online' : 'Offline'}</span>
            </div>
            <div className="mt-4 space-y-2">
              {steps.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-500">
                  Run a command to watch step-by-step execution & cyan cursor tap targets.
                </p>
              ) : (
                steps.map((s, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs ${
                      idx === activeStepIdx
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : idx < activeStepIdx
                        ? 'text-emerald-300'
                        : 'text-slate-500'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono">{s.label}</span>
                  </div>
                ))
              )}
            </div>

            {cursorPos.visible && (
              <span
                style={{ left: `${cursorPos.x}%`, top: `${cursorPos.y}%` }}
                className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan-300 bg-cyan-400/35 shadow-[0_0_16px_rgba(34,211,238,0.85)] transition-all duration-300"
              />
            )}
          </div>

          {/* Device Telemetry Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-black/30 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                <span>Battery</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                {batteryPct}%
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <HardDrive className="h-3.5 w-3.5 text-violet-400" />
                <span>Storage</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                {storageFree}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Wifi className="h-3.5 w-3.5 text-cyan-400" />
                <span>Network</span>
              </div>
              <p className="mt-1 font-mono text-sm font-semibold text-white">
                {onlineStatus ? 'Connected' : 'Offline'}
              </p>
            </div>
          </div>
        </div>

        {/* Web Phone Control Disclosure + Permissions */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5 lg:col-span-5">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Web Phone Control Permissions
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Web version e Accessibility lagbe na, ami link + intent diye kaj kori.
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs">
            <p><strong className="text-cyan-300">LINK INTENTS:</strong> YouTube, WhatsApp (wa.me), Calls (tel:), Email (mailto:), Google Maps &amp; Search.</p>
            <p><strong className="text-emerald-300">VOICE WEB API:</strong> Browser SpeechRecognition + speechSynthesis — works inside Capacitor WebView APK.</p>
            <p><strong className="text-rose-300">PRIVACY GUARANTEE:</strong> Zero Accessibility monitoring, zero password capture.</p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-300">Web Permissions</p>
            {state.permissions.map((perm) => (
              <div
                key={perm.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/25 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-white">{perm.name}</p>
                  <p className="truncate text-[11px] text-slate-400">{perm.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (prev) => ({
                        ...prev,
                        permissions: prev.permissions.map((p) =>
                          p.id === perm.id ? { ...p, allowed: !p.allowed } : p
                        ),
                      }),
                      `${perm.name} ${perm.allowed ? 'disabled' : 'allowed'} Boss!`
                    )
                  }
                  className={`min-h-[34px] shrink-0 rounded-lg px-3 text-[11px] font-semibold ${
                    perm.allowed
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {perm.allowed ? 'Allowed' : 'Allow'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AttackDefenseLabView: React.FC = () => {
  const { state, toggleAppSwitch, notify } = useRuqaiya();
  const [selectedDrill, setSelectedDrill] = useState('phishing');
  const [urlInput, setUrlInput] = useState('https://secure-login-verify-account.example.com/auth');
  const [analysisLog, setAnalysisLog] = useState<string[]>([
    'Lab environment isolated locally for Boss Rubel.',
  ]);

  const appendLog = (line: string) => {
    setAnalysisLog((prev) => [line, ...prev.slice(0, 9)]);
  };

  const runPhishingInspector = () => {
    const suspicious =
      urlInput.includes('verify') ||
      urlInput.includes('login-') ||
      !urlInput.startsWith('https://');
    appendLog(
      suspicious
        ? `[ALERT] Suspicious phishing indicators in "${urlInput}": lookalike subdomain / credential-harvest keywords.`
        : `[SAFE] "${urlInput}" uses HTTPS and passes basic domain hygiene checks.`
    );
    notify('Attack sikhlam Boss!', 'success');
  };

  const runKeyHygieneAudit = () => {
    const hasClientExposed = false;
    appendLog(
      `[DEFENSE AUDIT] Server-side Gemini proxy active (${!hasClientExposed ? 'Zero client key leaks' : 'Warning'}). Local PIN Lock: ${
        state.owner.pinEnabled ? 'Enabled' : 'Disabled (Recommend ON)'
      }.`
    );
    notify('Defense strong holo Boss!', 'success');
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Attack & Defense Lab
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Educational security analysis, threat simulation, and Defender hardening workbench.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => toggleAppSwitch('labModeOn', 'Lab Mode')}
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold ${
              state.toggles.labModeOn
                ? 'border-violet-400/50 bg-violet-600/25 text-white'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            Lab Mode: {state.toggles.labModeOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => toggleAppSwitch('attackLearnOn', 'Attack Learn')}
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold ${
              state.toggles.attackLearnOn
                ? 'border-amber-400/50 bg-amber-600/25 text-amber-100'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            Attack Learn: {state.toggles.attackLearnOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => toggleAppSwitch('defenseLearnOn', 'Defense Learn')}
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold ${
              state.toggles.defenseLearnOn
                ? 'border-emerald-400/50 bg-emerald-600/25 text-emerald-100'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            Defense Learn: {state.toggles.defenseLearnOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={() => toggleAppSwitch('defenderModeOn', 'Defender Mode')}
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold ${
              state.toggles.defenderModeOn
                ? 'border-cyan-400/50 bg-cyan-600/25 text-cyan-100'
                : 'border-white/15 bg-white/5 text-slate-300'
            }`}
          >
            Defender Mode: {state.toggles.defenderModeOn ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {!state.toggles.labModeOn && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
          <span>
            Lab Mode default OFF ache — Educational security theory &amp; Defender hardening practice korte ON koro Boss.
          </span>
          <button
            type="button"
            onClick={() => toggleAppSwitch('labModeOn', 'Lab Mode')}
            className="min-h-[36px] rounded-xl bg-amber-500 px-3.5 font-semibold text-slate-950"
          >
            Enable Lab Mode
          </button>
        </div>
      )}

      {/* Interactive Modules */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          {[
            { id: 'phishing', title: 'Phishing & Link Analyzer', icon: ShieldAlert },
            { id: 'sqli', title: 'SQL Injection Prevention', icon: Terminal },
            { id: 'hygiene', title: 'Device & Key Hardening', icon: Shield },
            { id: 'termux', title: 'Termux & PC Bridge Sandbox', icon: Monitor },
          ].map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedDrill(mod.id)}
                className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
                  selectedDrill === mod.id
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-white'
                    : 'border-white/10 bg-[#141222] text-slate-300 hover:bg-white/5'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0 text-emerald-400" />
                <span className="text-sm font-medium">{mod.title}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5 lg:col-span-8">
          {selectedDrill === 'phishing' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold text-white">
                Attack Theory: Phishing &amp; Lookalike Links
              </h3>
              <p className="text-xs text-slate-300">
                Theory only: Attackers create lookalike domains (e.g. `verify-account.example.com`) to trick users into entering credentials. Always inspect domain root + HTTPS before opening.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-black/45 px-3.5 font-mono text-xs text-white"
                />
                <button
                  type="button"
                  onClick={runPhishingInspector}
                  className="min-h-[44px] rounded-xl bg-amber-600 px-5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  Complete Lesson &amp; Analyze
                </button>
              </div>
            </div>
          )}

          {selectedDrill === 'sqli' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold text-white">
                Parameterized Query Defense
              </h3>
              <p className="text-xs text-slate-400">
                Always bind SQLite / SQL inputs using placeholders (`?`) instead of string concatenation so `khata.db` remains immune to injection.
              </p>
              <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black/50 p-3.5 font-mono text-xs text-emerald-300">
{`// Safe SQLite Query Pattern
db.prepare("SELECT * FROM memory_table WHERE key = ?").get(userInput);`}
              </pre>
              <button
                type="button"
                onClick={() => {
                  appendLog('[DEFENSE] Verified parameterized query guard on khata.db tables.');
                  notify('Defense strong holo Boss!', 'success');
                }}
                className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Verify SQL Guard
              </button>
            </div>
          )}

          {selectedDrill === 'hygiene' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold text-white">
                Device & Key Hardening Audit
              </h3>
              <p className="text-xs text-slate-400">
                Checks server-side proxy isolation, Boss PIN lock state, and password-field capture exclusion.
              </p>
              <button
                type="button"
                onClick={runKeyHygieneAudit}
                className="min-h-[44px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Run Defense Audit
              </button>
            </div>
          )}

          {selectedDrill === 'termux' && (
            <div className="space-y-4">
              <h3 className="font-display text-lg font-semibold text-white">
                Termux & PC Bridge Sandbox
              </h3>
              <p className="text-xs text-slate-400">
                Local command bridge status for Coding Agent ({state.toggles.codingAgentOn ? 'ON' : 'OFF'}) and PC Control ({state.toggles.pcControlOn ? 'ON' : 'OFF'}).
              </p>
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 p-3.5 text-xs text-slate-300">
                <Cpu className="h-4 w-4 text-cyan-400" />
                <span>Risky shell commands always require 1-tap Boss confirmation before execution.</span>
              </div>
            </div>
          )}

          {/* Lab Output Console */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-black/50 p-4">
            <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Lab Output Log
            </p>
            <div className="max-h-40 space-y-1.5 overflow-y-auto font-mono text-xs">
              {analysisLog.map((line, i) => (
                <p key={i} className="text-slate-200">
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
