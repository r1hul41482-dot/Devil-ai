import React, { useRef, useState } from 'react';
import {
  Camera,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Lock,
  Power,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import {
  ASSET_BOSS_AVATAR,
  ASSET_GHOST_AVATAR,
  ASSET_RUQAIYA_PORTRAIT,
  ORB_STYLES,
  PERSONALITIES,
  TEN_VOICES,
  TOGGLE_METADATA,
} from '../data/presets';
import type {
  HomeBgPreset,
  LanguageType,
  MoodType,
  OrbStyle,
  PersonalityType,
} from '../types/ruqaiya';
import {
  isFirebaseConfigured,
  saveStoredFirebaseConfig,
} from '../utils/firebaseAuth';
import { detectKeyPrefix } from '../utils/keyDetect';
import { speakWithRuqaiyaVoice } from '../utils/speech';

export const OwnerControlView: React.FC = () => {
  const {
    state,
    updateState,
    toggleAppSwitch,
    setAllToggles,
    notify,
    exportAllData,
    importAllData,
    resetAllData,
    resetBrain,
    logoutUser,
  } = useRuqaiya();

  const [section, setSection] = useState<
    'profile' | 'ruqaiya' | 'home' | 'toggles' | 'keys' | 'firebase' | 'data' | 'privacy'
  >('profile');

  // Local editable inputs
  const [ownerName, setOwnerName] = useState(state.owner.name);
  const [ownerUsername, setOwnerUsername] = useState(state.owner.username);
  const [ownerEmail, setOwnerEmail] = useState(state.owner.email);
  const [ownerBio, setOwnerBio] = useState(state.owner.bio);
  const [pinInput, setPinInput] = useState(state.owner.pinCode);

  const [ruqaiyaName, setRuqaiyaName] = useState(state.assistant.name);
  const [ruqaiyaGreeting, setRuqaiyaGreeting] = useState(state.assistant.greeting);
  const [customPers, setCustomPers] = useState(state.assistant.customPersonalityPrompt);

  const [headLeft, setHeadLeft] = useState(state.home.headlineLeft);
  const [headRight, setHeadRight] = useState(state.home.headlineRight);

  const [geminiBox, setGeminiBox] = useState(state.keys.customGeminiKey);
  const [groqBox, setGroqBox] = useState(state.keys.groqKeysRaw);
  const [showKeys, setShowKeys] = useState(false);
  const [fbApiKey, setFbApiKey] = useState(state.firebaseConfig?.apiKey || 'PUT_YOUR_KEY');
  const [fbAuthDomain, setFbAuthDomain] = useState(state.firebaseConfig?.authDomain || '...');
  const [fbProjectId, setFbProjectId] = useState(state.firebaseConfig?.projectId || '...');
  const [fbClientId, setFbClientId] = useState(state.firebaseConfig?.clientId || '...');
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const ownerPicRef = useRef<HTMLInputElement | null>(null);
  const assistantPicRef = useRef<HTMLInputElement | null>(null);
  const homePortraitRef = useRef<HTMLInputElement | null>(null);
  const importAllRef = useRef<HTMLInputElement | null>(null);

  const readImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    cb: (dataUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const sections = [
    { id: 'profile', label: '1.1 Owner Profile' },
    { id: 'ruqaiya', label: '1.2 Ruqaiya' },
    { id: 'home', label: '1.3 Home' },
    { id: 'toggles', label: '1.4 App Toggles (28)' },
    { id: 'keys', label: '1.5 Key Control' },
    { id: 'firebase', label: '1.6 Firebase Config' },
    { id: 'data', label: '1.7 Data Control' },
    { id: 'privacy', label: '1.8 Privacy' },
  ] as const;

  const detected = detectKeyPrefix(geminiBox || groqBox.split(',')[0] || '');

  return (
    <div className="space-y-6 rounded-3xl border border-violet-500/25 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            OWNER CONTROL - Boss {state.owner.name} - Full Control
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Full Control — App er sob kichur control sudhu Boss Rubel er hate.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAllToggles(true)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            <Power className="h-3.5 w-3.5" />
            <span>Sob Chalu</span>
          </button>
          <button
            type="button"
            onClick={() => setAllToggles(false)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
          >
            <Power className="h-3.5 w-3.5" />
            <span>Sob Bondho</span>
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl bg-black/35 p-1.5">
        {sections.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSection(s.id)}
            className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              section === s.id
                ? 'bg-violet-600 text-white'
                : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* 1.1 OWNER PROFILE FULL CONTROL */}
      {section === 'profile' && (
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex flex-wrap items-center gap-4">
            <img
              src={state.owner.avatarUrl}
              alt={state.owner.name}
              referrerPolicy="no-referrer"
              className="h-20 w-20 rounded-2xl border border-violet-400/40 object-cover"
            />
            <div className="space-y-2">
              <input
                ref={ownerPicRef}
                type="file"
                accept="image/*"
                onChange={(e) =>
                  readImageUpload(e, (url) =>
                    updateState(
                      (p) => ({ ...p, owner: { ...p.owner, avatarUrl: url } }),
                      'Profile pic change holo Boss!'
                    )
                  )
                }
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => ownerPicRef.current?.click()}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Change Pic</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, owner: { ...p.owner, avatarUrl: ASSET_BOSS_AVATAR } }),
                      'Default profile pic restored Boss!'
                    )
                  }
                  className="min-h-[40px] rounded-xl border border-white/15 px-3.5 text-xs text-slate-300"
                >
                  Reset Default
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Owner Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, owner: { ...p.owner, name: ownerName } }),
                      'Nam change holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Username</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ownerUsername}
                  onChange={(e) => setOwnerUsername(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, owner: { ...p.owner, username: ownerUsername } }),
                      'Username change holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, owner: { ...p.owner, email: ownerEmail } }),
                      'Email change holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">4-Digit PIN Lock</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="1234"
                  className="min-h-[42px] w-24 rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({
                        ...p,
                        owner: {
                          ...p.owner,
                          pinCode: pinInput.length === 4 ? pinInput : p.owner.pinCode,
                          pinEnabled: !p.owner.pinEnabled,
                        },
                      }),
                      `PIN Lock ${state.owner.pinEnabled ? 'OFF' : 'ON'} holo Boss!`
                    )
                  }
                  className={`flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
                    state.owner.pinEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'border border-white/15 bg-white/5 text-slate-200'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{state.owner.pinEnabled ? 'PIN ON' : 'Enable PIN'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Bio / About Me</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={ownerBio}
                onChange={(e) => setOwnerBio(e.target.value)}
                className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
              />
              <button
                type="button"
                onClick={() =>
                  updateState(
                    (p) => ({ ...p, owner: { ...p.owner, bio: ownerBio } }),
                    'Bio save holo Boss!'
                  )
                }
                className="min-h-[42px] rounded-xl bg-white/10 px-4 text-xs font-semibold text-white"
              >
                Save Bio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1.2 RUQAIYA CONTROL */}
      {section === 'ruqaiya' && (
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex flex-wrap items-center gap-4">
            <img
              src={state.assistant.avatarUrl}
              alt={state.assistant.name}
              referrerPolicy="no-referrer"
              className="h-16 w-16 rounded-2xl border border-violet-400/40 object-cover"
            />
            <input
              ref={assistantPicRef}
              type="file"
              accept="image/*"
              onChange={(e) =>
                readImageUpload(e, (url) =>
                  updateState(
                    (p) => ({ ...p, assistant: { ...p.assistant, avatarUrl: url } }),
                    'Ruqaiya er pic change holo Boss!'
                  )
                )
              }
              className="hidden"
            />
            <button
              type="button"
              onClick={() => assistantPicRef.current?.click()}
              className="flex min-h-[42px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white"
            >
              <Camera className="h-4 w-4" />
              <span>Change Floating Avatar</span>
            </button>
            <button
              type="button"
              onClick={() =>
                updateState(
                  (p) => ({ ...p, assistant: { ...p.assistant, avatarUrl: ASSET_GHOST_AVATAR } }),
                  'Ruqaiya er pic reset holo Boss!'
                )
              }
              className="min-h-[42px] rounded-xl border border-white/15 px-3.5 text-xs text-slate-300"
            >
              Reset Avatar
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Assistant Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ruqaiyaName}
                  onChange={(e) => setRuqaiyaName(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, assistant: { ...p.assistant, name: ruqaiyaName } }),
                      'Nam change holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Greeting Line</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ruqaiyaGreeting}
                  onChange={(e) => setRuqaiyaGreeting(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, assistant: { ...p.assistant, greeting: ruqaiyaGreeting } }),
                      'Greeting save holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">10 Voice Presets</label>
              <div className="flex gap-2">
                <select
                  value={state.assistant.voiceId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    const v = TEN_VOICES.find((item) => item.id === id) || TEN_VOICES[0];
                    updateState(
                      (p) => ({ ...p, assistant: { ...p.assistant, voiceId: id } }),
                      `Voice change holo - ${v.name}`
                    );
                  }}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                >
                  {TEN_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id}. {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    speakWithRuqaiyaVoice(state.assistant.greeting, {
                      voiceId: state.assistant.voiceId,
                      speedMultiplier: state.assistant.speechSpeed,
                      volume: state.assistant.voiceVolume,
                      enabled: true,
                    })
                  }
                  className="flex min-h-[42px] items-center gap-1 rounded-xl bg-cyan-500 px-3 text-xs font-semibold text-slate-950"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Test</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Language</label>
                <select
                  value={state.assistant.language}
                  onChange={(e) =>
                    updateState(
                      (p) => ({
                        ...p,
                        assistant: { ...p.assistant, language: e.target.value as LanguageType },
                      }),
                      `Language: ${e.target.value}`
                    )
                  }
                  className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                >
                  <option value="Auto">Auto</option>
                  <option value="Bangla">Bangla</option>
                  <option value="Hinglish">Hinglish</option>
                  <option value="English">English</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">Mood</label>
                <select
                  value={state.assistant.mood}
                  onChange={(e) =>
                    updateState(
                      (p) => ({
                        ...p,
                        assistant: { ...p.assistant, mood: e.target.value as MoodType },
                      }),
                      `Mood: ${e.target.value}`
                    )
                  }
                  className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                >
                  <option value="GF">GF</option>
                  <option value="Normal">Normal</option>
                  <option value="Friendly">Friendly</option>
                  <option value="Serious">Serious</option>
                </select>
              </div>
            </div>
          </div>

          {/* 9+ Custom Personality */}
          <div className="space-y-3">
            <label className="text-xs font-medium text-slate-300">
              Personality (9 + Custom)
            </label>
            <div className="grid gap-2 sm:grid-cols-3">
              {PERSONALITIES.map((pItem) => (
                <button
                  key={pItem.id}
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({
                        ...p,
                        assistant: { ...p.assistant, personality: pItem.id as PersonalityType },
                      }),
                      `Personality change holo - ${pItem.label}`
                    )
                  }
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    state.assistant.personality === pItem.id
                      ? 'border-violet-400 bg-violet-600/20 text-white'
                      : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <p className="text-xs font-semibold">{pItem.label}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{pItem.desc}</p>
                </button>
              ))}
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5">
              <label className="text-xs font-medium text-violet-300">
                + Create your custom personality
              </label>
              <textarea
                rows={2}
                value={customPers}
                onChange={(e) => setCustomPers(e.target.value)}
                placeholder="Tap to write how you want her to talk"
                className="w-full rounded-xl border border-white/15 bg-black/40 p-3 text-xs text-white"
              />
              <button
                type="button"
                onClick={() =>
                  updateState(
                    (p) => ({
                      ...p,
                      assistant: {
                        ...p.assistant,
                        personality: 'Custom',
                        customPersonalityPrompt: customPers,
                      },
                    }),
                    'Personality change holo - Custom'
                  )
                }
                className="min-h-[38px] rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white"
              >
                Save Custom Personality
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1.3 HOME CONTROL */}
      {section === 'home' && (
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex flex-wrap items-center gap-4">
            <img
              src={state.home.portraitUrl}
              alt="Home Portrait"
              referrerPolicy="no-referrer"
              className="h-20 w-16 rounded-xl border border-white/15 object-cover"
            />
            <input
              ref={homePortraitRef}
              type="file"
              accept="image/*"
              onChange={(e) =>
                readImageUpload(e, (url) =>
                  updateState(
                    (p) => ({ ...p, home: { ...p.home, portraitUrl: url } }),
                    'Ruqaiya er pic change holo Boss!'
                  )
                )
              }
              className="hidden"
            />
            <button
              type="button"
              onClick={() => homePortraitRef.current?.click()}
              className="min-h-[42px] rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white"
            >
              Change Home Portrait
            </button>
            <button
              type="button"
              onClick={() =>
                updateState(
                  (p) => ({ ...p, home: { ...p.home, portraitUrl: ASSET_RUQAIYA_PORTRAIT } }),
                  'Home portrait reset holo Boss!'
                )
              }
              className="min-h-[42px] rounded-xl border border-white/15 px-3.5 text-xs text-slate-300"
            >
              Reset Default
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Home Background</label>
              <div className="flex flex-wrap gap-2">
                {(['Dark', 'Purple', 'Blue', 'Pink', 'Custom'] as HomeBgPreset[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() =>
                      updateState(
                        (p) => ({ ...p, home: { ...p.home, bgPreset: bg } }),
                        `Theme change holo (${bg})`
                      )
                    }
                    className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium ${
                      state.home.bgPreset === bg
                        ? 'border-violet-400 bg-violet-600/25 text-white'
                        : 'border-white/15 bg-black/30 text-slate-300'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
                {state.home.bgPreset === 'Custom' && (
                  <input
                    type="color"
                    value={state.home.customBgColor}
                    onChange={(e) =>
                      updateState((p) => ({
                        ...p,
                        home: { ...p.home, customBgColor: e.target.value },
                      }))
                    }
                    className="h-9 w-12 cursor-pointer rounded-lg border border-white/15 bg-transparent"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Orb Style (13 Styles)</label>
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

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Headline Left</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={headLeft}
                  onChange={(e) => setHeadLeft(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, home: { ...p.home, headlineLeft: headLeft } }),
                      'Home text update holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Headline Right</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={headRight}
                  onChange={(e) => setHeadRight(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({ ...p, home: { ...p.home, headlineRight: headRight } }),
                      'Home text update holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-white/10 px-3.5 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </div>
          </div>

          {/* Home Cards & Quick Actions Show/Hide */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5">
              <p className="text-xs font-semibold text-slate-300">Show / Hide Home Cards</p>
              {(['chat', 'createImage', 'write'] as const).map((cardKey) => (
                <button
                  key={cardKey}
                  type="button"
                  onClick={() =>
                    updateState((p) => ({
                      ...p,
                      home: {
                        ...p.home,
                        showCards: {
                          ...p.home.showCards,
                          [cardKey]: !p.home.showCards[cardKey],
                        },
                      },
                    }))
                  }
                  className="flex min-h-[38px] w-full items-center justify-between rounded-lg px-2.5 text-xs text-white hover:bg-white/5"
                >
                  <span className="capitalize">{cardKey}</span>
                  <span className="font-mono text-violet-300">
                    {state.home.showCards[cardKey] ? 'SHOW' : 'HIDE'}
                  </span>
                </button>
              ))}
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3.5">
              <p className="text-xs font-semibold text-slate-300">Show / Hide 7 Quick Actions</p>
              {(
                [
                  ['openApp', 'Open an app'],
                  ['callSomeone', 'Call someone'],
                  ['sendMessage', 'Send a message'],
                  ['buildWebsite', 'Build a website'],
                  ['sketchPhoto', 'Sketch a photo'],
                  ['talkToRuqaiya', 'Talk to Ruqaiya'],
                  ['askAnything', 'Ask anything'],
                ] as const
              ).map(([qaKey, label]) => (
                <button
                  key={qaKey}
                  type="button"
                  onClick={() =>
                    updateState((p) => ({
                      ...p,
                      home: {
                        ...p.home,
                        showQuickActions: {
                          ...p.home.showQuickActions,
                          [qaKey]: !p.home.showQuickActions[qaKey],
                        },
                      },
                    }))
                  }
                  className="flex min-h-[34px] w-full items-center justify-between rounded-lg px-2.5 text-xs text-white hover:bg-white/5"
                >
                  <span>{label}</span>
                  <span className="font-mono text-cyan-300">
                    {state.home.showQuickActions[qaKey] ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 1.4 APP CONTROL — ALL 28 TOGGLES */}
      {section === 'toggles' && (
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {TOGGLE_METADATA.map((item) => {
              const isOn = state.toggles[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleAppSwitch(item.key, item.label)}
                  className={`flex min-h-[52px] items-center justify-between rounded-xl border px-3.5 text-left transition-colors ${
                    isOn
                      ? 'border-violet-400/50 bg-violet-600/20 text-white'
                      : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold">{item.label}</p>
                    <p className="text-[10px] text-slate-400">{item.group}</p>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      isOn ? 'text-emerald-300' : 'text-slate-500'
                    }`}
                  >
                    {isOn ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 1.5 KEY CONTROL & AUTO-DETECT */}
      {section === 'keys' && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Model Routing &amp; Key Control
              </h3>
              <p className="text-xs text-slate-400">
                Auto-failover Gemini (gemini-2.0-flash &rarr; 2.5-flash &rarr; 2.0-flash-lite &rarr; 1.5-flash) &amp; Groq (llama-3.1-8b-instant &rarr; gpt-oss-120b &rarr; llama-4-scout-17b). Auto-shows &ldquo;Model auto thik korlam&rdquo; on switch.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowKeys((s) => !s)}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs text-slate-200"
            >
              {showKeys ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showKeys ? 'Hide' : 'Show'}</span>
            </button>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            Auto-Detect: <span className="font-mono">{detected.toastText}</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Optional Gemini Key Box (AIza...)
              </label>
              <div className="flex gap-2">
                <input
                  type={showKeys ? 'text' : 'password'}
                  value={geminiBox}
                  onChange={(e) => setGeminiBox(e.target.value)}
                  placeholder="Optional — built-in server Gemini ready"
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const info = detectKeyPrefix(geminiBox);
                    updateState(
                      (p) => ({
                        ...p,
                        keys: {
                          ...p.keys,
                          customGeminiKey: geminiBox.trim(),
                          detectedProvider: info.toastText,
                        },
                      }),
                      'Key save holo - Gemini Ready!'
                    );
                  }}
                  className="min-h-[42px] rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGeminiBox('');
                    updateState(
                      (p) => ({ ...p, keys: { ...p.keys, customGeminiKey: '' } }),
                      'Custom Gemini key deleted Boss!'
                    );
                  }}
                  className="min-h-[42px] rounded-xl border border-white/15 px-3 text-xs text-rose-300"
                >
                  Delete
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Groq Multi-Keys Box (comma separated — auto rotates on rate limit)
              </label>
              <div className="flex gap-2">
                <input
                  type={showKeys ? 'text' : 'password'}
                  value={groqBox}
                  onChange={(e) => setGroqBox(e.target.value)}
                  placeholder="gsk_key1, gsk_key2"
                  className="min-h-[42px] flex-1 rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateState(
                      (p) => ({
                        ...p,
                        keys: { ...p.keys, groqKeysRaw: groqBox.trim() },
                      }),
                      'Groq key save holo Boss!'
                    )
                  }
                  className="min-h-[42px] rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <KeyRound className="h-3.5 w-3.5 text-violet-300" />
            <span>Preferred Provider:</span>
            {(['auto', 'gemini', 'groq'] as const).map((prov) => (
              <button
                key={prov}
                type="button"
                onClick={() =>
                  updateState(
                    (p) => ({ ...p, keys: { ...p.keys, preferredProvider: prov } }),
                    `Provider switched to ${prov}`
                  )
                }
                className={`rounded-lg px-3 py-1 font-medium capitalize ${
                  state.keys.preferredProvider === prov
                    ? 'bg-violet-600 text-white'
                    : 'bg-white/5 text-slate-300'
                }`}
              >
                {prov}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 1.6 FIREBASE CONFIG (REAL GMAIL LOGIN) */}
      {section === 'firebase' && (
        <div className="space-y-4 rounded-2xl border border-violet-400/30 bg-[#141222] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Firebase Config · Real Gmail Login
              </h3>
              <p className="text-xs text-slate-400">
                Owner Control &gt; Firebase Config — Real Firebase Auth + Google Identity Services keys ekhane save koro.
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                isFirebaseConfigured({
                  apiKey: fbApiKey,
                  authDomain: fbAuthDomain,
                  projectId: fbProjectId,
                  clientId: fbClientId,
                })
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-200'
              }`}
            >
              {isFirebaseConfigured({
                apiKey: fbApiKey,
                authDomain: fbAuthDomain,
                projectId: fbProjectId,
                clientId: fbClientId,
              })
                ? 'Configured ✅'
                : 'Empty / Placeholder'}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Firebase apiKey</label>
              <input
                type="text"
                value={fbApiKey}
                onChange={(e) => setFbApiKey(e.target.value)}
                placeholder="PUT_YOUR_KEY (AIzaSy...)"
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-xs text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">authDomain</label>
              <input
                type="text"
                value={fbAuthDomain}
                onChange={(e) => setFbAuthDomain(e.target.value)}
                placeholder="your-app.firebaseapp.com"
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-xs text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">projectId</label>
              <input
                type="text"
                value={fbProjectId}
                onChange={(e) => setFbProjectId(e.target.value)}
                placeholder="your-project-id"
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-xs text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-300">Google Client ID</label>
              <input
                type="text"
                value={fbClientId}
                onChange={(e) => setFbClientId(e.target.value)}
                placeholder="123456-abc.apps.googleusercontent.com"
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-black/40 px-3 font-mono text-xs text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                const nextCfg = {
                  apiKey: fbApiKey.trim(),
                  authDomain: fbAuthDomain.trim(),
                  projectId: fbProjectId.trim(),
                  clientId: fbClientId.trim(),
                };
                saveStoredFirebaseConfig(nextCfg);
                updateState(
                  (p) => ({
                    ...p,
                    firebaseConfig: nextCfg,
                  }),
                  'Firebase save holo Boss!'
                );
              }}
              className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Save Firebase Config
            </button>

            <button
              type="button"
              onClick={() => {
                const resetCfg = {
                  apiKey: 'PUT_YOUR_KEY',
                  authDomain: '...',
                  projectId: '...',
                  clientId: '...',
                };
                setFbApiKey(resetCfg.apiKey);
                setFbAuthDomain(resetCfg.authDomain);
                setFbProjectId(resetCfg.projectId);
                setFbClientId(resetCfg.clientId);
                saveStoredFirebaseConfig(resetCfg);
                updateState(
                  (p) => ({ ...p, firebaseConfig: resetCfg }),
                  'Firebase placeholder restored!'
                );
              }}
              className="min-h-[42px] rounded-xl border border-white/15 px-4 text-xs text-slate-300 hover:bg-white/5"
            >
              Reset Placeholder
            </button>

            <button
              type="button"
              onClick={() => void logoutUser()}
              className="min-h-[42px] rounded-xl border border-violet-400/40 bg-violet-600/20 px-4 text-xs font-semibold text-violet-200 hover:bg-violet-600/30"
            >
              Logout &amp; Test Real Gmail
            </button>
          </div>
        </div>
      )}

      {/* 1.7 DATA CONTROL */}
      {section === 'data' && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                const json = exportAllData();
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `ruqaiya_v23_backup_${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
                notify('Export hoye gese Boss!', 'success');
              }}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white"
            >
              <Download className="h-4 w-4" />
              <span>Export All (Chat / Memory / Settings)</span>
            </button>

            <input
              ref={importAllRef}
              type="file"
              accept=".json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => importAllData(String(reader.result));
                reader.readAsText(file);
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importAllRef.current?.click()}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-medium text-white"
            >
              <Upload className="h-4 w-4" />
              <span>Import Backup JSON</span>
            </button>

            <button
              type="button"
              onClick={resetBrain}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/15 px-4 text-xs font-medium text-amber-200"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Brain Reset</span>
            </button>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
            <p className="text-sm font-semibold text-rose-200">RESET: Clear all app data</p>
            <p className="mt-1 text-xs text-rose-200/80">
              Erases everything {state.assistant.name} stored and restarts it.
            </p>
            {!confirmResetAll ? (
              <button
                type="button"
                onClick={() => setConfirmResetAll(true)}
                className="mt-3 flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All App Data</span>
              </button>
            ) : (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmResetAll(false);
                    resetAllData();
                  }}
                  className="min-h-[40px] rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white"
                >
                  Confirm Delete Everything
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(false)}
                  className="min-h-[40px] rounded-xl border border-white/15 px-4 text-xs text-white"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1.7 PRIVACY CONTROL */}
      {section === 'privacy' && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#141222] p-5 text-xs text-slate-300">
          <div className="flex items-start gap-3">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-white">Local-First Boss Privacy Guarantee</p>
              <p>Your keys, chats, memories, sketches, and settings stay stored locally on this device.</p>
              <p>Password fields are never read. Background monitoring never runs silently. Auto-reply never fires without Boss Rubel command.</p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {state.permissions.map((perm) => (
              <div
                key={perm.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
              >
                <div>
                  <p className="font-semibold text-white">{perm.name}</p>
                  <p className="text-[11px] text-slate-400">{perm.description}</p>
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
                      `${perm.name} updated Boss!`
                    )
                  }
                  className={`min-h-[34px] rounded-lg px-3 text-[11px] font-semibold ${
                    perm.allowed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'
                  }`}
                >
                  {perm.allowed ? 'Allowed' : 'OFF'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
