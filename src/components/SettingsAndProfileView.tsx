import React, { useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Brain,
  ChevronRight,
  Crown,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Keyboard,
  LogOut,
  MapPin,
  Mic,
  Radio,
  Shield,
  Sliders,
  Smartphone,
  Trash2,
  User,
  Volume2,
  Zap,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { ORB_STYLES, TEN_VOICES } from '../data/presets';
import type { ElevenLabsConfig, OrbStyle, ThemeMode } from '../types/ruqaiya';
import { setGlobalElevenLabsConfig, speakWithRuqaiyaVoice } from '../utils/speech';
import { HackingTeacherPanel } from './HackingTeacherPanel';
import { ProjectBackupBox } from './ProjectBackupBox';

export const ProfileView: React.FC = () => {
  const { state, updateState, setActiveTab, resetAllData, logoutUser, notify } = useRuqaiya();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const picRef = useRef<HTMLInputElement | null>(null);

  const currentVoice = TEN_VOICES.find((v) => v.id === state.assistant.voiceId) || TEN_VOICES[0];

  const handlePicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateState(
          (p) => ({ ...p, owner: { ...p.owner, avatarUrl: reader.result as string } }),
          'Profile pic change holo Boss!'
        );
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      {/* Top Profile Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div className="flex items-center gap-4">
          <input
            ref={picRef}
            type="file"
            accept="image/*"
            onChange={handlePicUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => picRef.current?.click()}
            title="Tap to change Boss Rubel profile picture"
            className="group relative h-20 w-20 overflow-hidden rounded-3xl border-2 border-violet-400/50"
          >
            <img
              src={state.owner.avatarUrl}
              alt={state.owner.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </button>
          <div>
            <p className="text-xs font-medium tracking-wider text-violet-300 uppercase">
              RUQAIYA AI · OWNER
            </p>
            <h2 className="font-display text-2xl font-bold text-white">{state.owner.name}</h2>
            <p className="text-sm text-slate-400">{state.owner.username}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('owner')}
          className="flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500"
        >
          <Crown className="h-4 w-4" />
          <span>Edit in Owner Control</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* YOU */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">YOU</h3>
          <div className="space-y-2.5 text-sm">
            <div>
              <p className="text-xs text-slate-400">Your name</p>
              <p className="font-semibold text-white">{state.owner.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Bio</p>
              <p className="text-xs text-slate-200">{state.owner.bio}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('owner')}
              className="text-xs font-medium text-violet-300 hover:underline"
            >
              Privacy controls &rarr;
            </button>
          </div>
        </div>

        {/* ACCOUNT */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">ACCOUNT</h3>
          <div className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-slate-400">Signed in as</p>
              <p className="truncate font-medium text-white">{state.owner.email}</p>
              {state.owner.uid && (
                <p className="truncate font-mono text-[10px] text-slate-400">
                  UID: {state.owner.uid} {state.owner.isDemoLogin ? '(Demo)' : '(Real Gmail)'}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-slate-400">Username</p>
              <p className="font-medium text-white">{state.owner.username}</p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => void logoutUser()}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-white hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log out</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete account</span>
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-rose-500/35 bg-rose-950/40 p-3">
                <p className="text-[11px] text-rose-200">
                  Erases your username, invitations and rooms.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      resetAllData();
                      notify('Account deleted Boss!', 'warning');
                    }}
                    className="flex-1 rounded-lg bg-rose-600 py-1.5 text-xs font-semibold text-white"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="flex-1 rounded-lg border border-white/15 py-1.5 text-xs text-white"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* YOUR ASSISTANT */}
        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
            YOUR ASSISTANT
          </h3>
          <div className="space-y-2.5 text-sm">
            <div>
              <p className="text-xs text-slate-400">Name</p>
              <p className="font-semibold text-white">{state.assistant.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Personality</p>
              <p className="font-medium text-violet-300">{state.assistant.personality}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Language</p>
              <p className="font-medium text-white">{state.assistant.language}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Voice</p>
              <p className="font-medium text-cyan-300">{currentVoice.name}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    state,
    updateState,
    toggleAppSwitch,
    toggleHackingTeacherMode,
    setActiveTab,
    notify,
    runSystemCheck,
    systemCheckProgress,
    logBrainActivity,
  } = useRuqaiya();
  const [showDevilBrainSettings, setShowDevilBrainSettings] = useState(false);
  const [elApiKeyInput, setElApiKeyInput] = useState(state.elevenLabs.apiKey);
  const [elVoiceIdInput, setElVoiceIdInput] = useState(
    state.elevenLabs.voiceId || '21m00Tcm4TlvDq8ikWAM'
  );
  const [showElKey, setShowElKey] = useState(false);
  const currentVoice = TEN_VOICES.find((v) => v.id === state.assistant.voiceId) || TEN_VOICES[0];

  const handleSaveElevenLabs = () => {
    const cleanKey = elApiKeyInput.trim();
    const cleanVoiceId = elVoiceIdInput.trim() || '21m00Tcm4TlvDq8ikWAM';
    const nextCfg: ElevenLabsConfig = {
      ...state.elevenLabs,
      apiKey: cleanKey,
      voiceId: cleanVoiceId,
      enabled: Boolean(cleanKey),
    };
    setGlobalElevenLabsConfig(nextCfg);
    updateState((p) => ({
      ...p,
      elevenLabs: nextCfg,
    }));
    logBrainActivity(
      'settings',
      cleanKey ? 'ElevenLabs Encrypted Key & Voice ID saved' : 'ElevenLabs API Key cleared',
      `Voice ID: ${cleanVoiceId} (Key encrypted locally)`
    );
    if (cleanKey) {
      notify('ElevenLabs Voice ON holo Boss!', 'success');
    } else {
      notify('API Key clear holo - System TTS active!', 'info');
    }
  };

  const handleToggleElevenLabs = () => {
    const nextEnabled = !state.elevenLabs.enabled;
    const nextCfg: ElevenLabsConfig = {
      ...state.elevenLabs,
      apiKey: elApiKeyInput.trim(),
      voiceId: elVoiceIdInput.trim() || '21m00Tcm4TlvDq8ikWAM',
      enabled: nextEnabled,
    };
    setGlobalElevenLabsConfig(nextCfg);
    updateState((p) => ({
      ...p,
      elevenLabs: nextCfg,
    }));
    if (nextEnabled) {
      if (nextCfg.apiKey) {
        notify('ElevenLabs Voice ON holo Boss!', 'success');
      } else {
        notify('API Key dao Boss - Ekhon System TTS cholbe', 'info');
      }
    } else {
      notify('ElevenLabs Voice OFF - System TTS ON holo Boss!', 'info');
    }
  };

  const handleTestElevenLabsVoice = () => {
    const trimmedKey = elApiKeyInput.trim();
    const isNewKey = Boolean(trimmedKey && trimmedKey !== state.elevenLabs.apiKey);
    const activeCfg: ElevenLabsConfig = {
      ...state.elevenLabs,
      apiKey: trimmedKey,
      voiceId: elVoiceIdInput.trim() || '21m00Tcm4TlvDq8ikWAM',
      enabled: isNewKey ? true : state.elevenLabs.enabled,
    };
    setGlobalElevenLabsConfig(activeCfg);
    updateState((p) => ({
      ...p,
      elevenLabs: activeCfg,
    }));
    speakWithRuqaiyaVoice('Haan Boss, ami Ruqaiya - Kemon lagche amar notun voice?', {
      voiceId: state.assistant.voiceId,
      speedMultiplier: 1.0,
      volume: state.assistant.voiceVolume,
      enabled: true,
    });
  };

  const renderHackingSwitch = () => (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/35 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-white">Hacking Sikhao Mode</p>
        <p className="mt-0.5 text-xs text-slate-400">
          Ethical Hacking Teacher · Python {state.hackingTeacher.pythonLevel}% base · Day {state.hackingTeacher.currentDay}/30
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={state.hackingTeacher.enabled}
        aria-label="Hacking Sikhao Mode"
        onClick={toggleHackingTeacherMode}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
          state.hackingTeacher.enabled
            ? 'border-emerald-400 bg-emerald-500'
            : 'border-white/20 bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            state.hackingTeacher.enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );

  const renderFeelingSwitches = () => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/35 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">Boss er Feeling Bujho</p>
          <p className="mt-0.5 text-xs text-slate-400">
            8 ta Boss feeling detect kore empathy diye kotha bolbe · Current: {state.feelings.bossFeeling}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={state.feelings.bossFeelingEnabled}
          aria-label="Boss er Feeling Bujho"
          onClick={() =>
            updateState(
              (p) => ({
                ...p,
                feelings: {
                  ...p.feelings,
                  bossFeelingEnabled: !p.feelings.bossFeelingEnabled,
                },
              }),
              state.feelings.bossFeelingEnabled
                ? 'Boss er Feeling OFF holo Boss!'
                : 'Boss er Feeling ON holo Boss!'
            )
          }
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
            state.feelings.bossFeelingEnabled
              ? 'border-violet-400 bg-violet-500'
              : 'border-white/20 bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              state.feelings.bossFeelingEnabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/35 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">Devil er Nijer Feeling</p>
          <p className="mt-0.5 text-xs text-slate-400">
            Khusi / Mon Kharap / Rag / Boring / Excited · Current Mood: {state.feelings.devilMood}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={state.feelings.devilFeelingEnabled}
          aria-label="Devil er Nijer Feeling"
          onClick={() =>
            updateState(
              (p) => ({
                ...p,
                feelings: {
                  ...p.feelings,
                  devilFeelingEnabled: !p.feelings.devilFeelingEnabled,
                },
              }),
              state.feelings.devilFeelingEnabled
                ? 'Devil er Nijer Feeling OFF holo Boss!'
                : 'Devil er Nijer Feeling ON holo Boss!'
            )
          }
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
            state.feelings.devilFeelingEnabled
              ? 'border-amber-400 bg-amber-500'
              : 'border-white/20 bg-slate-700'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
              state.feelings.devilFeelingEnabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );

  if (showDevilBrainSettings) {
    return (
      <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowDevilBrainSettings(false)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-medium text-white hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Settings</span>
            </button>
            <div>
              <p className="text-[11px] font-medium text-violet-300 uppercase">Settings &gt; Devil Brain</p>
              <h2 className="font-display text-xl font-bold text-white">Devil Brain Settings</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('brain')}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-600/20 px-3.5 text-xs font-medium text-violet-200 hover:bg-violet-600/30"
          >
            <Brain className="h-4 w-4" />
            <span>Open Full Devil Brain</span>
          </button>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex items-center gap-2 text-emerald-300">
            <Brain className="h-4 w-4" />
            <h3 className="font-display text-sm font-semibold text-white">Ethical Hacking Teacher &amp; Feelings</h3>
          </div>
          {renderHackingSwitch()}
          {renderFeelingSwitches()}
        </div>

        {state.hackingTeacher.enabled && <HackingTeacherPanel />}
      </div>
    );
  }

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      {/* Top Brand Card */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#1a1430] to-[#12101e] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">RUQAIYA AI</h2>
            <p className="mt-1 text-xs text-slate-300">
              com.devil.ruqaiya · Version 5.0 · Your Personal AI Assistant · Made in India
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={systemCheckProgress.running}
              onClick={() => void runSystemCheck()}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-4 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-60"
            >
              <Activity className="h-4 w-4 text-cyan-300" />
              <span>
                {systemCheckProgress.running ? systemCheckProgress.text : 'System Check'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-white hover:bg-white/10"
            >
              <User className="h-4 w-4 text-violet-300" />
              <span>Boss Profile</span>
            </button>
          </div>
        </div>
      </div>

      {/* OWNER CONTROL CARD — Topmost Priority */}
      <button
        type="button"
        onClick={() => setActiveTab('owner')}
        className="flex w-full items-center justify-between gap-4 rounded-2xl border border-violet-400/45 bg-gradient-to-r from-violet-700/25 via-indigo-900/30 to-amber-600/20 p-5 text-left transition-colors hover:border-violet-400"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white">
            <Crown className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-base font-bold text-white">
              OWNER CONTROL · Boss {state.owner.name} · Full Control
            </p>
            <p className="mt-0.5 text-xs text-slate-300">
              Profile, {state.assistant.name} Voice & Personality, Home, 28 App Toggles, Keys, Data & Privacy
            </p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-violet-300" />
      </button>

      {/* AI SETTINGS & APP SETTINGS */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="font-display text-base font-semibold text-white">AI Settings</h3>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 p-3">
              <span className="text-slate-300">Voice · Gemini Engine</span>
              <span className="font-mono text-emerald-300">Ready</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 p-3">
              <span className="text-slate-300">Chat · Groq Multi-Keys</span>
              <button
                type="button"
                onClick={() => setActiveTab('owner')}
                className="font-medium text-violet-300 hover:underline"
              >
                {state.keys.groqKeysRaw ? 'Configured' : 'Add a key'}
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>Speech Speed</span>
                <span className="font-mono tabular-nums">{state.assistant.speechSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={state.assistant.speechSpeed}
                onChange={(e) =>
                  updateState((p) => ({
                    ...p,
                    assistant: { ...p.assistant, speechSpeed: Number(e.target.value) },
                  }))
                }
                className="w-full accent-violet-500"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>Voice Volume</span>
                <span className="font-mono tabular-nums">
                  {Math.round(state.assistant.voiceVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={state.assistant.voiceVolume}
                onChange={(e) =>
                  updateState((p) => ({
                    ...p,
                    assistant: { ...p.assistant, voiceVolume: Number(e.target.value) },
                  }))
                }
                className="w-full accent-cyan-400"
              />
            </div>

            <button
              type="button"
              onClick={() => toggleAppSwitch('listenOnOpen', 'Listen When App Opens')}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 text-xs text-white"
            >
              <span>Listen when the app opens</span>
              <span className="font-mono text-violet-300">
                {state.toggles.listenOnOpen ? 'ON' : 'OFF'}
              </span>
            </button>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">Screen Dekhte Parbe</p>
                <p className="text-[11px] text-slate-400">
                  100% phone er vitore thake · OFF korle Ruqaiya screen dekhbe na
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.screenControl.screenViewEnabled}
                aria-label="Screen Dekhte Parbe"
                onClick={() =>
                  updateState(
                    (p) => ({
                      ...p,
                      screenControl: {
                        ...p.screenControl,
                        screenViewEnabled: !p.screenControl.screenViewEnabled,
                      },
                    }),
                    state.screenControl.screenViewEnabled
                      ? 'Screen Dekha OFF holo Boss!'
                      : 'Screen Dekha ON holo Boss!'
                  )
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                  state.screenControl.screenViewEnabled
                    ? 'border-cyan-400 bg-cyan-500'
                    : 'border-white/20 bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    state.screenControl.screenViewEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs">
              <span className="text-slate-300">
                Active Voice: <strong className="text-white">{currentVoice.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('owner')}
                className="text-violet-300 hover:underline"
              >
                Change
              </button>
            </div>
          </div>
        </div>

        {/* Look & Feel + Navigation Shortcuts */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <h3 className="font-display text-base font-semibold text-white">App Settings</h3>

          <div className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Theme</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Dark', 'Light', 'System'] as ThemeMode[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      updateState(
                        (p) => ({ ...p, home: { ...p.home, theme: t } }),
                        'Theme change holo'
                      )
                    }
                    className={`min-h-[40px] rounded-xl border text-xs font-medium ${
                      state.home.theme === t
                        ? 'border-violet-400 bg-violet-600/25 text-white'
                        : 'border-white/15 bg-black/30 text-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Orb Style</label>
              <select
                value={state.home.orbStyle}
                onChange={(e) => {
                  const orb = e.target.value as OrbStyle;
                  updateState(
                    (p) => ({ ...p, home: { ...p.home, orbStyle: orb } }),
                    `Orb change holo - ${orb}`
                  );
                }}
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
              >
                {ORB_STYLES.map((orb) => (
                  <option key={orb} value={orb}>
                    {orb}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                updateState((p) => ({
                  ...p,
                  home: { ...p.home, reduceMotion: !p.home.reduceMotion },
                }))
              }
              className="flex min-h-[42px] w-full items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 text-xs text-white"
            >
              <span>Reduce motion</span>
              <span className="font-mono text-cyan-300">
                {state.home.reduceMotion ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {[
              { id: 'agent', label: 'Phone control', icon: Smartphone },
              { id: 'keyboard', label: 'Voice keyboard', icon: Keyboard },
              { id: 'rooms', label: 'Voice rooms', icon: Radio },
              { id: 'triggers', label: 'Triggers', icon: Zap },
              { id: 'maps', label: 'Maps', icon: MapPin },
              { id: 'lab', label: 'Defense lab', icon: Shield },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as Parameters<typeof setActiveTab>[0])}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 text-xs font-medium text-slate-200 hover:bg-white/5"
                >
                  <Icon className="h-3.5 w-3.5 text-violet-300" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SETTINGS > VOICE > ELEVENLABS VOICE */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
              <Volume2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-cyan-300 uppercase">Settings &gt; Voice</p>
              <h3 className="font-display text-base font-semibold text-white">ElevenLabs Voice</h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-300">
              {state.elevenLabs.enabled && state.elevenLabs.apiKey.trim()
                ? 'ElevenLabs ON'
                : 'System TTS'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={state.elevenLabs.enabled}
              aria-label="ElevenLabs Voice Toggle"
              onClick={handleToggleElevenLabs}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                state.elevenLabs.enabled
                  ? 'border-cyan-400 bg-cyan-500'
                  : 'border-white/20 bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  state.elevenLabs.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* API Key Input Box */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5">
            <label
              htmlFor="elevenlabs-api-key"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <KeyRound className="h-3.5 w-3.5 text-cyan-300" />
              <span>ElevenLabs API Key</span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  id="elevenlabs-api-key"
                  type={showElKey ? 'text' : 'password'}
                  value={elApiKeyInput}
                  onChange={(e) => setElApiKeyInput(e.target.value)}
                  placeholder="sk_... (ekhane paste koro)"
                  autoComplete="off"
                  className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/50 pr-10 pl-3 font-mono text-xs text-white placeholder:text-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowElKey((v) => !v)}
                  aria-label={showElKey ? 'Hide API key' : 'Show API key'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-white"
                >
                  {showElKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleSaveElevenLabs}
                className="min-h-[42px] shrink-0 rounded-xl bg-cyan-600 px-4 text-xs font-semibold text-white hover:bg-cyan-500"
              >
                Save Key
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Encrypted local vault e save thake — API key na thakle safe System TTS e bolbe.
            </p>
          </div>

          {/* Voice ID Box + Test Button */}
          <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5">
            <label htmlFor="elevenlabs-voice-id" className="block text-xs font-medium text-slate-300">
              Voice ID (Default: Rachel - Bangla + Hindi + English best)
            </label>
            <div className="flex gap-2">
              <input
                id="elevenlabs-voice-id"
                type="text"
                value={elVoiceIdInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setElVoiceIdInput(val);
                  updateState((p) => ({
                    ...p,
                    elevenLabs: { ...p.elevenLabs, voiceId: val },
                  }));
                }}
                placeholder="21m00Tcm4TlvDq8ikWAM"
                className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/50 px-3 font-mono text-xs text-white placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={handleTestElevenLabsVoice}
                className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Voice Test Koro</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Default Voice ID: <code className="text-cyan-300">21m00Tcm4TlvDq8ikWAM</code> (Rachel)
            </p>
          </div>
        </div>

        {/* Sliders: Stability (0.5), Similarity (0.75), Style (0.0) */}
        <div className="grid gap-4 rounded-xl border border-white/10 bg-black/30 p-4 sm:grid-cols-3">
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-300">
              <span>Stability</span>
              <span className="font-mono tabular-nums">{state.elevenLabs.stability.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.elevenLabs.stability}
              onChange={(e) =>
                updateState((p) => ({
                  ...p,
                  elevenLabs: { ...p.elevenLabs, stability: Number(e.target.value) },
                }))
              }
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-300">
              <span>Similarity</span>
              <span className="font-mono tabular-nums">
                {state.elevenLabs.similarityBoost.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.elevenLabs.similarityBoost}
              onChange={(e) =>
                updateState((p) => ({
                  ...p,
                  elevenLabs: { ...p.elevenLabs, similarityBoost: Number(e.target.value) },
                }))
              }
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-300">
              <span>Style</span>
              <span className="font-mono tabular-nums">{state.elevenLabs.style.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={state.elevenLabs.style}
              onChange={(e) =>
                updateState((p) => ({
                  ...p,
                  elevenLabs: { ...p.elevenLabs, style: Number(e.target.value) },
                }))
              }
              className="w-full accent-cyan-400"
            />
          </div>
        </div>

        {/* Quota Info + Bottom Help Link */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="space-y-1">
            <p className="font-medium text-amber-200">
              ElevenLabs Free te 10,000 character / mas free - Tarpor taka lage
            </p>
            <p className="text-[11px] text-slate-300">
              Sign Up koro &gt; API Keys &gt; Create Key &gt; Copy kore ekhane paste koro.
            </p>
          </div>
          <a
            href="https://elevenlabs.io/app/settings/api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            <span>API Key Kivabe Pabo?</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* SETTINGS > DEVIL BRAIN */}
      <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Brain className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-base font-semibold text-white">Devil Brain</h3>
              <p className="text-xs text-slate-400">Settings &gt; Devil Brain</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('brain')}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-500"
            >
              <Brain className="h-4 w-4" />
              <span>Brain Dekho</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDevilBrainSettings(true)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              <span>Hacking Teacher Settings</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Devil Brain Power Meter */}
        <div className="space-y-2 rounded-xl border border-violet-400/25 bg-black/35 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-white">
              Devil Brain Power:{' '}
              <strong className="font-mono text-violet-300 tabular-nums">
                {state.devilBrain.powerPercent}%
              </strong>
            </span>
            <span className="text-[11px] text-emerald-300">
              {state.devilBrain.todayPowerGain > 0
                ? `Ajke +${state.devilBrain.todayPowerGain}% barse (${state.devilBrain.todayLearnedCount} ta notun kotha)`
                : 'Sudhu local phone e save thake · Zero cloud sync'}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 transition-all duration-300"
              style={{ width: `${state.devilBrain.powerPercent}%` }}
            />
          </div>
        </div>

        {renderHackingSwitch()}
        {renderFeelingSwitches()}
      </div>

      {/* SETTINGS > WEB PHONE CONTROL & ALWAYS-ON VOICE */}
      <div
        id="accessibility-ruqaiya-control"
        className="space-y-4 rounded-2xl border border-emerald-400/30 bg-[#141222] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <Mic className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-medium text-emerald-300 uppercase">
                Settings &gt; Web Phone Control &amp; Always-On Voice
              </p>
              <h3 className="font-display text-base font-semibold text-white">
                Web Speech &amp; Link Intents (No Accessibility Needed)
              </h3>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
              state.alwaysOnVoice?.backgroundMicOn && state.alwaysOnVoice?.heyRuqaiyaWakeOn
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-white/10 text-slate-300'
            }`}
          >
            {state.alwaysOnVoice?.backgroundMicOn && state.alwaysOnVoice?.heyRuqaiyaWakeOn
              ? 'Web Mic Active'
              : 'Standby'}
          </span>
        </div>

        {/* Web Phone Control Notice + 4 Web Permissions */}
        <div className="space-y-3 rounded-xl border border-cyan-400/30 bg-black/35 p-4">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 shrink-0 text-cyan-300" />
            <p className="text-sm font-semibold text-white">
              Web version e Accessibility lagbe na, ami link + intent diye kaj kori
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {state.permissions
              .filter((p) =>
                ['perm-mic', 'perm-contacts', 'perm-calls', 'perm-notif'].includes(p.id)
              )
              .map((perm) => (
                <div
                  key={perm.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white">{perm.name}</p>
                    <p className="truncate text-[11px] text-slate-400">{perm.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState(
                        (p) => ({
                          ...p,
                          permissions: p.permissions.map((item) =>
                            item.id === perm.id ? { ...item, allowed: !item.allowed } : item
                          ),
                        }),
                        `${perm.name} ${perm.allowed ? 'OFF' : 'ON'} holo Boss!`
                      )
                    }
                    className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                      perm.allowed
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {perm.allowed ? 'Allowed' : 'OFF'}
                  </button>
                </div>
              ))}
          </div>
        </div>

        {/* 2 Always-On Voice Toggles */}
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Toggle 1: Background Mic ON */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/35 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">Background Mic ON</p>
              <p className="mt-0.5 text-xs text-slate-400">
                App theke ber holeo low-power e sunbe
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(state.alwaysOnVoice?.backgroundMicOn)}
              aria-label="Background Mic ON"
              onClick={() => {
                const nextBg = !state.alwaysOnVoice?.backgroundMicOn;
                updateState(
                  (p) => ({
                    ...p,
                    toggles: {
                      ...p.toggles,
                      micOn: nextBg ? true : p.toggles.micOn,
                    },
                    alwaysOnVoice: {
                      ...p.alwaysOnVoice,
                      backgroundMicOn: nextBg,
                      silencedUntil: nextBg ? null : p.alwaysOnVoice.silencedUntil,
                    },
                  }),
                  nextBg ? 'Background Mic ON holo Boss!' : 'Background Mic OFF holo!'
                );
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                state.alwaysOnVoice?.backgroundMicOn
                  ? 'border-emerald-400 bg-emerald-500'
                  : 'border-white/20 bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  state.alwaysOnVoice?.backgroundMicOn ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Toggle 2: Hey Ruqaiya diye Dak */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/35 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">Hey Ruqaiya diye Dak</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Lock thakleo &ldquo;Hey Ruqaiya&rdquo; bolle jagbe
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(state.alwaysOnVoice?.heyRuqaiyaWakeOn)}
              aria-label="Hey Ruqaiya diye Dak"
              onClick={() => {
                const nextWake = !state.alwaysOnVoice?.heyRuqaiyaWakeOn;
                updateState(
                  (p) => ({
                    ...p,
                    toggles: {
                      ...p.toggles,
                      wakeWordOn: nextWake,
                    },
                    alwaysOnVoice: {
                      ...p.alwaysOnVoice,
                      heyRuqaiyaWakeOn: nextWake,
                    },
                  }),
                  nextWake
                    ? 'Hey Ruqaiya diye Dak ON holo Boss!'
                    : 'Hey Ruqaiya diye Dak OFF holo!'
                );
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                state.alwaysOnVoice?.heyRuqaiyaWakeOn
                  ? 'border-emerald-400 bg-emerald-500'
                  : 'border-white/20 bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  state.alwaysOnVoice?.heyRuqaiyaWakeOn ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          Safety &amp; Privacy: 2 tai ON thakle sob somoy sunbe · Kono kotha Internet e pathay na · Msg/Taka/Delete/Call e 2 bar &ldquo;Haan&rdquo; lagbe · 10 min chup thakle birokto korbe na.
        </p>
      </div>

      {/* ABOUT & CEO CARD */}
      <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#141222] p-5 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-7">
          <div className="flex items-center gap-2 text-violet-300">
            <Info className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase">About Ruqaiya AI</span>
          </div>
          <h3 className="font-display text-lg font-bold text-white">
            RUQAIYA AI · com.devil.ruqaiya · Version 5.0 · Smart · Fast · Always With You · Made in India
          </h3>
          <p className="text-xs leading-relaxed text-slate-300">
            {state.assistant.name} is a voice-first AI assistant built with offline Sobel sketching, Website Forge, Devil Brain 3-layer memory, Full Agent automation, and Attack & Defense security lab.
          </p>
          <p className="text-xs text-slate-400">
            Developer & Creator: <strong className="text-white">Boss Rubel</strong> · From Delhi, India · Release Date: Oct 2026
          </p>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-black/35 p-4 lg:col-span-5">
          <img
            src={state.owner.avatarUrl}
            alt="Boss Rubel"
            referrerPolicy="no-referrer"
            className="h-16 w-16 shrink-0 rounded-2xl object-cover"
          />
          <div>
            <p className="text-xs font-semibold text-amber-300">Creator & CEO · Boss Rubel</p>
            <p className="mt-1 text-xs text-slate-300">
              &ldquo;I build {state.assistant.name} — a voice-first AI assistant that lives on your phone and stays under your full control.&rdquo;
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Your keys, chats and settings stay on this phone.</span>
        <button
          type="button"
          onClick={() => setActiveTab('owner')}
          className="inline-flex items-center gap-1 text-violet-300 hover:underline"
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>Full Control</span>
        </button>
      </div>

      {/* SETTINGS ER SOBAR NICHE: PROJECT BACKUP */}
      <ProjectBackupBox />
    </div>
  );
};
