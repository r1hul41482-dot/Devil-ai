import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ALL_TOGGLES_OFF,
  ALL_TOGGLES_ON,
  DEFAULT_STATE,
} from '../data/presets';
import type {
  AppToggles,
  BrainActivityEntry,
  ChatMessage,
  NavTab,
  RuqaiyaState,
  SystemCheckReport,
  ToastNotice,
} from '../types/ruqaiya';
import {
  cleanBossVoiceInput,
  cleanTextForTTS,
  setGlobalElevenLabsConfig,
  setGlobalTtsNoticeHandler,
  speakWithRuqaiyaVoice,
  subscribeTtsState,
} from '../utils/speech';
import {
  appendBrainActivity,
  calculateDevilBrainPower,
  detectMoodFromText,
  evaluateFeelingTransitionAndReply,
  extractKnowledgeFromMessage,
  formatShortMemoryFeelingLabel,
  formatTimeLabel,
  getTodayDateKey,
  isDoNotRememberCommand,
  isForgetAllBrainCommand,
  performDailyBrainRollover,
  queryDevilBrain,
} from '../utils/devilBrain';
import {
  installCrashMonitor,
  isSystemCheckCommand,
  runFullSystemCheck,
} from '../utils/systemCheck';
import {
  parseAndExecuteScreenCommand,
  type ScreenCommandOutcome,
} from '../utils/screenControl';
import {
  callChatWithCapacitorFallback,
  fetchRealWeather,
  openExternalIntent,
} from '../utils/aiClient';
import {
  clearRuqaiyaUser,
  getSavedRuqaiyaUser,
  getStoredFirebaseConfig,
  signOutFirebaseAndUser,
} from '../utils/firebaseAuth';
import { HACKING_SYLLABUS_30_DAYS } from '../data/hackingSyllabus';

const STORAGE_KEY = 'ruqaiya_pro_v23_state';
const ELEVENLABS_ENC_KEY = 'ruqaiya_elevenlabs_enc';

function obfuscateSecret(raw: string): string {
  if (!raw) return '';
  try {
    const salt = 'ruqaiya_v23_boss';
    const xored = Array.from(raw)
      .map((ch, idx) => String.fromCharCode(ch.charCodeAt(0) ^ salt.charCodeAt(idx % salt.length)))
      .join('');
    return btoa(xored);
  } catch {
    return '';
  }
}

function revealSecret(encoded: string): string {
  if (!encoded) return '';
  try {
    const salt = 'ruqaiya_v23_boss';
    const decoded = atob(encoded);
    return Array.from(decoded)
      .map((ch, idx) => String.fromCharCode(ch.charCodeAt(0) ^ salt.charCodeAt(idx % salt.length)))
      .join('');
  } catch {
    return '';
  }
}

interface RuqaiyaContextValue {
  state: RuqaiyaState;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  liveVoiceOpen: boolean;
  setLiveVoiceOpen: (open: boolean) => void;
  voiceSheetOpen: boolean;
  setVoiceSheetOpen: (open: boolean) => void;
  toasts: ToastNotice[];
  notify: (message: string, type?: ToastNotice['type']) => void;
  updateState: (updater: (prev: RuqaiyaState) => RuqaiyaState, toastMsg?: string) => void;
  toggleAppSwitch: (key: keyof AppToggles, label?: string) => void;
  setMicEnabledByUser: (enabled: boolean, silent?: boolean) => void;
  setAllToggles: (on: boolean) => void;
  toggleHackingTeacherMode: () => void;
  completeHackingLesson: (day: number, title: string, score: number) => void;
  sendChatMessage: (text: string, source?: 'chat' | 'voice' | 'quick') => Promise<void>;
  regenerateLastReply: () => Promise<void>;
  isThinking: boolean;
  isTtsSpeaking: boolean;
  addMemory: (key: string, value: string) => void;
  deleteMemory: (id: string) => void;
  addLearned: (topic: string, detail: string) => void;
  deleteLearned: (id: string) => void;
  undoAction: (id: string) => void;
  resetBrain: () => void;
  resetAllData: () => void;
  logoutUser: () => Promise<void>;
  exportAllData: () => string;
  importAllData: (json: string) => boolean;
  isPinLocked: boolean;
  unlockPin: (pin: string) => boolean;
  resetPinViaEmail: () => void;
  lastAgentPrompt: string;
  setLastAgentPrompt: (cmd: string) => void;
  systemCheckProgress: {
    open: boolean;
    running: boolean;
    step: number;
    label: string;
    text: string;
    report: SystemCheckReport | null;
  };
  runSystemCheck: () => Promise<SystemCheckReport | null>;
  closeSystemCheck: () => void;
  fixSystemCheckProblems: (report: SystemCheckReport) => void;
  logBrainActivity: (
    type: BrainActivityEntry['type'],
    summary: string,
    detail: string
  ) => void;
  deleteShortMemory: (id: string) => void;
  deleteLongMemory: (id: string) => void;
  deleteSkillMemory: (id: string) => void;
  runMidnightDigestNow: () => void;
  executeScreenControlCommand: (cmd: string) => ScreenCommandOutcome | null;
}

const RuqaiyaContext = createContext<RuqaiyaContextValue | null>(null);

function loadInitialState(): RuqaiyaState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  const savedAuthUser = getSavedRuqaiyaUser();
  const storedFirebaseCfg = getStoredFirebaseConfig();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_STATE,
        firebaseConfig: storedFirebaseCfg,
        owner: {
          ...DEFAULT_STATE.owner,
          isLoggedIn: Boolean(savedAuthUser),
          name: savedAuthUser?.name || DEFAULT_STATE.owner.name,
          email: savedAuthUser?.email || DEFAULT_STATE.owner.email,
          avatarUrl: savedAuthUser?.photo || DEFAULT_STATE.owner.avatarUrl,
          uid: savedAuthUser?.uid,
          isDemoLogin: Boolean(savedAuthUser?.isDemo),
        },
      };
    }
    const parsed = JSON.parse(raw) as Partial<RuqaiyaState>;
    const storedElKey = revealSecret(localStorage.getItem(ELEVENLABS_ENC_KEY) || '');
    return {
      ...DEFAULT_STATE,
      ...parsed,
      owner: {
        ...DEFAULT_STATE.owner,
        ...parsed.owner,
        isLoggedIn: Boolean(savedAuthUser),
        name: savedAuthUser?.name || parsed.owner?.name || DEFAULT_STATE.owner.name,
        email: savedAuthUser?.email || parsed.owner?.email || DEFAULT_STATE.owner.email,
        avatarUrl: savedAuthUser?.photo || parsed.owner?.avatarUrl || DEFAULT_STATE.owner.avatarUrl,
        uid: savedAuthUser?.uid || parsed.owner?.uid,
        isDemoLogin: savedAuthUser ? Boolean(savedAuthUser.isDemo) : false,
      },
      assistant: { ...DEFAULT_STATE.assistant, ...parsed.assistant },
      home: {
        ...DEFAULT_STATE.home,
        ...parsed.home,
        showCards: { ...DEFAULT_STATE.home.showCards, ...parsed.home?.showCards },
        showQuickActions: {
          ...DEFAULT_STATE.home.showQuickActions,
          ...parsed.home?.showQuickActions,
        },
      },
      toggles: { ...DEFAULT_STATE.toggles, ...parsed.toggles },
      wake: { ...DEFAULT_STATE.wake, ...parsed.wake },
      keys: { ...DEFAULT_STATE.keys, ...parsed.keys },
      elevenLabs: {
        ...DEFAULT_STATE.elevenLabs,
        ...parsed.elevenLabs,
        apiKey: storedElKey || parsed.elevenLabs?.apiKey || DEFAULT_STATE.elevenLabs.apiKey,
      },
      firebaseConfig: {
        ...DEFAULT_STATE.firebaseConfig,
        ...storedFirebaseCfg,
        ...parsed.firebaseConfig,
      },
      brainStats: { ...DEFAULT_STATE.brainStats, ...parsed.brainStats },
      hackingTeacher: {
        ...DEFAULT_STATE.hackingTeacher,
        ...parsed.hackingTeacher,
        completedDays: Array.isArray(parsed.hackingTeacher?.completedDays)
          ? parsed.hackingTeacher.completedDays
          : DEFAULT_STATE.hackingTeacher.completedDays,
        lessonHistory: Array.isArray(parsed.hackingTeacher?.lessonHistory)
          ? parsed.hackingTeacher.lessonHistory
          : DEFAULT_STATE.hackingTeacher.lessonHistory,
      },
      devilBrain: {
        ...DEFAULT_STATE.devilBrain,
        ...parsed.devilBrain,
        shortMemory: Array.isArray(parsed.devilBrain?.shortMemory)
          ? parsed.devilBrain.shortMemory
          : DEFAULT_STATE.devilBrain.shortMemory,
        longMemory: Array.isArray(parsed.devilBrain?.longMemory)
          ? parsed.devilBrain.longMemory
          : DEFAULT_STATE.devilBrain.longMemory,
        skillMemory: Array.isArray(parsed.devilBrain?.skillMemory)
          ? parsed.devilBrain.skillMemory
          : DEFAULT_STATE.devilBrain.skillMemory,
        activityLog: Array.isArray(parsed.devilBrain?.activityLog)
          ? parsed.devilBrain.activityLog
          : DEFAULT_STATE.devilBrain.activityLog,
        dailyReports: Array.isArray(parsed.devilBrain?.dailyReports)
          ? parsed.devilBrain.dailyReports
          : DEFAULT_STATE.devilBrain.dailyReports,
      },
      feelings: {
        ...DEFAULT_STATE.feelings,
        ...parsed.feelings,
      },
      screenControl: {
        ...DEFAULT_STATE.screenControl,
        ...parsed.screenControl,
        bottomButtons: Array.isArray(parsed.screenControl?.bottomButtons)
          ? parsed.screenControl.bottomButtons
          : DEFAULT_STATE.screenControl.bottomButtons,
        lastStepTrace: Array.isArray(parsed.screenControl?.lastStepTrace)
          ? parsed.screenControl.lastStepTrace
          : DEFAULT_STATE.screenControl.lastStepTrace,
      },
      alwaysOnVoice: {
        ...DEFAULT_STATE.alwaysOnVoice,
        ...parsed.alwaysOnVoice,
        notes: Array.isArray(parsed.alwaysOnVoice?.notes)
          ? parsed.alwaysOnVoice.notes
          : DEFAULT_STATE.alwaysOnVoice.notes,
        alarms: Array.isArray(parsed.alwaysOnVoice?.alarms)
          ? parsed.alwaysOnVoice.alarms
          : DEFAULT_STATE.alwaysOnVoice.alarms,
      },
    };
  } catch {
    return {
      ...DEFAULT_STATE,
      firebaseConfig: storedFirebaseCfg,
      owner: {
        ...DEFAULT_STATE.owner,
        isLoggedIn: Boolean(savedAuthUser),
      },
    };
  }
}

export const RuqaiyaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<RuqaiyaState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [liveVoiceOpen, setLiveVoiceOpen] = useState(false);
  const [voiceSheetOpen, setVoiceSheetOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [isTtsSpeaking, setIsTtsSpeaking] = useState(false);
  const [isPinLocked, setIsPinLocked] = useState(() => {
    const init = loadInitialState();
    return init.owner.isLoggedIn && init.owner.pinEnabled;
  });
  const [lastAgentPrompt, setLastAgentPrompt] = useState('');
  const [systemCheckProgress, setSystemCheckProgress] = useState<{
    open: boolean;
    running: boolean;
    step: number;
    label: string;
    text: string;
    report: SystemCheckReport | null;
  }>({
    open: false,
    running: false,
    step: 0,
    label: '',
    text: '',
    report: null,
  });
  const isCheckingRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    return installCrashMonitor();
  }, []);

  useEffect(() => {
    try {
      const sanitizedState: RuqaiyaState = {
        ...state,
        elevenLabs: { ...state.elevenLabs, apiKey: '' },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizedState));
      if (state.elevenLabs.apiKey) {
        localStorage.setItem(ELEVENLABS_ENC_KEY, obfuscateSecret(state.elevenLabs.apiKey));
      } else {
        localStorage.removeItem(ELEVENLABS_ENC_KEY);
      }
    } catch {
      // Ignore quota errors on large canvases
    }
  }, [state]);

  useEffect(() => {
    setGlobalElevenLabsConfig(state.elevenLabs);
  }, [state.elevenLabs]);

  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldBeDark =
      state.home.theme === 'Dark' || (state.home.theme === 'System' && prefersDark);
    if (shouldBeDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.home.theme]);

  const notify = useCallback((message: string, type: ToastNotice['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    if (state.owner.isLoggedIn && !isPinLocked) {
      notify('Ruqaiya ON holo Boss!', 'success');
      if (state.hackingTeacher.enabled) {
        window.setTimeout(() => {
          notify('Boss ajker lesson ready! Sikhbi?', 'info');
        }, 1200);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setGlobalTtsNoticeHandler(notify);
    return () => setGlobalTtsNoticeHandler(null);
  }, [notify]);

  useEffect(() => {
    const checkRollover = () => {
      setState((prev) => {
        const { nextBrain, morningGreeting } = performDailyBrainRollover(prev);
        if (nextBrain === prev.devilBrain) return prev;
        if (morningGreeting) {
          notify(morningGreeting, 'info');
          speakWithRuqaiyaVoice(morningGreeting, {
            voiceId: prev.assistant.voiceId,
            speedMultiplier: prev.assistant.speechSpeed,
            volume: prev.assistant.voiceVolume,
            enabled: true,
          });
        }
        return { ...prev, devilBrain: nextBrain };
      });
    };
    checkRollover();
    const timer = window.setInterval(checkRollover, 60000);
    return () => window.clearInterval(timer);
  }, [notify]);

  useEffect(() => {
    return subscribeTtsState((speaking) => {
      setIsTtsSpeaking(speaking);
    });
  }, []);

  // Always-On Safety & Autonomous timers:
  // 1) 30 min after "Ruqaiya Chup" -> ask "Boss Mic ON korbo?"
  // 2) 10 min silence guard -> stay silent if Boss didn't speak for 10 mins
  // 3) 1 hour Rag -> clear
  useEffect(() => {
    const checkAutonomousFeelings = () => {
      const nowMs = Date.now();
      const current = stateRef.current;
      const av = current.alwaysOnVoice;

      // 30-minute "Ruqaiya Chup" expiry -> Ask "Boss Mic ON korbo?"
      if (av?.silencedUntil && nowMs >= av.silencedUntil && !av.askReenablePending) {
        const askLine = 'Boss Mic ON korbo?';
        setState((prev) => ({
          ...prev,
          alwaysOnVoice: {
            ...prev.alwaysOnVoice,
            silencedUntil: null,
            askReenablePending: true,
          },
        }));
        notify(askLine, 'info');
        speakWithRuqaiyaVoice(askLine, {
          voiceId: current.assistant.voiceId,
          speedMultiplier: current.assistant.speechSpeed,
          volume: current.assistant.voiceVolume,
          enabled: current.toggles.voiceOn,
        });
        return;
      }

      // If Boss silenced Mic ("Ruqaiya Chup") OR Boss has been silent for 10+ minutes, stay silent!
      if (av?.silencedUntil && nowMs < av.silencedUntil) {
        return;
      }
      const silentForTenMins =
        av?.lastVoiceActivityAt && nowMs - av.lastVoiceActivityAt >= 10 * 60 * 1000;

      const feelings = current.feelings;
      if (!feelings?.devilFeelingEnabled) return;

      // 1-hour Rag auto-expiry
      if (
        feelings.devilMood === 'Rag' &&
        feelings.ragStartedAt &&
        nowMs - feelings.ragStartedAt >= 60 * 60 * 1000
      ) {
        const clearLine = 'Thik ache Boss - Ami ar rag kore nai!';
        setState((prev) => ({
          ...prev,
          feelings: {
            ...prev.feelings,
            devilMood: 'Khusi',
            ragStartedAt: null,
          },
        }));
        if (!silentForTenMins) {
          notify(clearLine, 'info');
          speakWithRuqaiyaVoice(clearLine, {
            voiceId: current.assistant.voiceId,
            speedMultiplier: current.assistant.speechSpeed,
            volume: current.assistant.voiceVolume,
            enabled: current.toggles.voiceOn,
          });
        }
        return;
      }

      // 30-min silence -> switch Devil Mood quietly to Boring if 10-min silence rule wants Ruqaiya quiet
      if (
        nowMs - feelings.lastInteractionAt >= 30 * 60 * 1000 &&
        !feelings.boredAnnouncedAt &&
        feelings.devilMood !== 'Boring'
      ) {
        const boringPrompt = 'Boss boring lagtase - Ekta golpo sunbi? / Ekta game khelbi?';
        const timeStr = formatTimeLabel(new Date(nowMs));
        setState((prev) => ({
          ...prev,
          feelings: {
            ...prev.feelings,
            devilMood: 'Boring',
            boredAnnouncedAt: nowMs,
          },
        }));
        if (!silentForTenMins) {
          setState((prev) => ({
            ...prev,
            conversations: prev.conversations.map((c) =>
              c.id === prev.activeConversationId
                ? {
                    ...c,
                    preview: boringPrompt,
                    timeLabel: timeStr,
                    messages: [
                      ...c.messages,
                      {
                        id: `bored-${nowMs}`,
                        role: 'assistant',
                        content: boringPrompt,
                        timestamp: timeStr,
                        modelUsed: 'devil-feeling-boring',
                      },
                    ],
                  }
                : c
            ),
          }));
          notify(boringPrompt, 'info');
          speakWithRuqaiyaVoice(boringPrompt, {
            voiceId: current.assistant.voiceId,
            speedMultiplier: current.assistant.speechSpeed,
            volume: current.assistant.voiceVolume,
            enabled: current.toggles.voiceOn,
          });
        }
      }
    };

    const interval = window.setInterval(checkAutonomousFeelings, 15000);
    return () => window.clearInterval(interval);
  }, [notify]);

  // Background Trigger Engine (Battery Low <20%, Charger, WiFi) + Battery <20% Wake Word auto-OFF
  const lastTriggerStateRef = useRef<{
    lowBat: boolean;
    charging: boolean | null;
    online: boolean;
  }>({
    lowBat: false,
    charging: null,
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  });

  useEffect(() => {
    const fireMatchingTrigger = (eventType: 'Battery low' | 'Charger' | 'WiFi') => {
      const current = stateRef.current;
      if (!current.toggles.triggersOn) return;
      const rule = current.triggers.find((t) => t.event === eventType && t.enabled);
      if (!rule) return;
      notify(`Trigger (${eventType}): ${rule.sayLine}`, 'info');
      speakWithRuqaiyaVoice(rule.sayLine, {
        voiceId: current.assistant.voiceId,
        speedMultiplier: current.assistant.speechSpeed,
        volume: current.assistant.voiceVolume,
        enabled: current.toggles.voiceOn,
      });
    };

    const checkEnvironment = async () => {
      const current = stateRef.current;
      const navBat =
        typeof navigator !== 'undefined'
          ? (navigator as Navigator & {
              getBattery?: () => Promise<{ level: number; charging: boolean }>;
            })
          : undefined;
      if (navBat?.getBattery) {
        try {
          const b = await navBat.getBattery();
          const isLow = b.level < 0.2 && !b.charging;
          if (isLow && !lastTriggerStateRef.current.lowBat) {
            fireMatchingTrigger('Battery low');
            if (
              current.wake.batteryGuard &&
              (current.toggles.wakeWordOn || current.alwaysOnVoice?.heyRuqaiyaWakeOn)
            ) {
              setState((prev) => ({
                ...prev,
                toggles: { ...prev.toggles, wakeWordOn: false },
                alwaysOnVoice: { ...prev.alwaysOnVoice, heyRuqaiyaWakeOn: false },
              }));
              notify('Battery 20% er niche — Wake Word auto OFF holo Boss!', 'warning');
            }
          }
          lastTriggerStateRef.current.lowBat = isLow;

          if (lastTriggerStateRef.current.charging === false && b.charging) {
            fireMatchingTrigger('Charger');
          }
          lastTriggerStateRef.current.charging = b.charging;
        } catch {
          // ignore battery errors
        }
      }
    };

    const onOnline = () => {
      if (!lastTriggerStateRef.current.online) {
        lastTriggerStateRef.current.online = true;
        fireMatchingTrigger('WiFi');
      }
    };
    const onOffline = () => {
      lastTriggerStateRef.current.online = false;
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    void checkEnvironment();
    const timer = window.setInterval(() => {
      void checkEnvironment();
    }, 20000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(timer);
    };
  }, [notify]);

  const updateState = useCallback(
    (updater: (prev: RuqaiyaState) => RuqaiyaState, toastMsg?: string) => {
      setState((prev) => updater(prev));
      if (toastMsg) notify(toastMsg, 'success');
    },
    [notify]
  );

  const setMicEnabledByUser = useCallback(
    (enabled: boolean, silent = false) => {
      setState((prev) => {
        if (prev.toggles.micOn === enabled) return prev;
        return {
          ...prev,
          toggles: { ...prev.toggles, micOn: enabled },
        };
      });
      if (!silent) {
        notify(enabled ? 'Mic ON holo - Bolo Boss!' : 'Mic OFF holo');
      }
    },
    [notify]
  );

  const toggleAppSwitch = useCallback(
    (key: keyof AppToggles, label?: string) => {
      setState((prev) => {
        const nextVal = !prev.toggles[key];
        const humanLabel = label || key;
        if (key === 'micOn') {
          notify(nextVal ? 'Mic ON holo - Bolo Boss!' : 'Mic OFF holo');
        } else if (key === 'labModeOn' && nextVal) {
          notify('Lab Mode ON holo Boss!', 'success');
        } else if (key === 'pcConnectOn' && nextVal) {
          notify('PC connect hoye gese Boss!', 'success');
        } else {
          notify(`${humanLabel} ${nextVal ? 'ON' : 'OFF'} holo Boss!`);
        }
        return {
          ...prev,
          toggles: { ...prev.toggles, [key]: nextVal },
          actionHistory: [
            {
              id: `act-${Date.now()}`,
              action: `${humanLabel} ${nextVal ? 'enabled' : 'disabled'}`,
              detail: `Toggle ${key} switched to ${nextVal ? 'ON' : 'OFF'}`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
            ...prev.actionHistory.slice(0, 49),
          ],
        };
      });
    },
    [notify]
  );

  const setAllToggles = useCallback(
    (on: boolean) => {
      setState((prev) => ({
        ...prev,
        toggles: on ? { ...ALL_TOGGLES_ON } : { ...ALL_TOGGLES_OFF },
        actionHistory: [
          {
            id: `act-${Date.now()}`,
            action: on ? 'Master Switch: Sob Chalu' : 'Master Switch: Sob Bondho',
            detail: on ? 'All 28 module toggles enabled' : 'All 28 module toggles disabled',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          ...prev.actionHistory.slice(0, 49),
        ],
      }));
      notify(on ? 'Sob chalu holo Boss!' : 'Sob bondho holo Boss!', on ? 'success' : 'warning');
    },
    [notify]
  );

  const toggleHackingTeacherMode = useCallback(() => {
    const nextEnabled = !state.hackingTeacher?.enabled;
    setState((prev) => {
      const existing = prev.hackingTeacher || DEFAULT_STATE.hackingTeacher;
      return {
        ...prev,
        hackingTeacher: {
          enabled: nextEnabled,
          pythonLevel: existing.pythonLevel ?? 25,
          currentDay: existing.currentDay ?? 1,
          completedDays: Array.isArray(existing.completedDays) ? existing.completedDays : [],
          lastPromptDate: existing.lastPromptDate ?? '',
          lessonHistory: Array.isArray(existing.lessonHistory) ? existing.lessonHistory : [],
        },
      };
    });
    if (nextEnabled) {
      notify('Hacking Teacher ON holo Boss!', 'success');
      speakWithRuqaiyaVoice(
        'Cholo Boss, ajke theke ami tor Hacking Teacher! Roj 1 ta kore lesson sikhbo!',
        {
          voiceId: state.assistant.voiceId,
          speedMultiplier: state.assistant.speechSpeed,
          volume: state.assistant.voiceVolume,
          enabled: true,
        }
      );
    } else {
      notify('Hacking Teacher OFF holo Boss!');
    }
  }, [
    notify,
    state.assistant.speechSpeed,
    state.assistant.voiceId,
    state.assistant.voiceVolume,
    state.hackingTeacher?.enabled,
  ]);

  const completeHackingLesson = useCallback(
    (day: number, title: string, score: number) => {
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const todayKey = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const completedSet = Array.from(new Set([...prev.hackingTeacher.completedDays, day])).sort(
          (a, b) => a - b
        );
        const nextDay = day < 30 ? day + 1 : 30;
        const withActivity = appendBrainActivity(prev.devilBrain, {
          type: 'lesson',
          summary: `Day ${day} complete (${score}/3)`,
          detail: `Hacking Teacher: ${title} · Score ${score}/3`,
        });
        const nextStateCandidate: RuqaiyaState = {
          ...prev,
          devilBrain: {
            ...withActivity,
            todayLearnedCount: withActivity.todayLearnedCount + 1,
          },
          hackingTeacher: {
            ...prev.hackingTeacher,
            completedDays: completedSet,
            currentDay: Math.max(prev.hackingTeacher.currentDay, nextDay),
            lastPromptDate: todayKey,
            lessonHistory: [
              { day, title, score, completedAt: `${todayKey} ${nowTime}` },
              ...prev.hackingTeacher.lessonHistory.filter((item) => item.day !== day),
            ].slice(0, 30),
          },
        };
        const updatedPower = calculateDevilBrainPower(nextStateCandidate);
        return {
          ...nextStateCandidate,
          devilBrain: {
            ...nextStateCandidate.devilBrain,
            powerPercent: updatedPower,
          },
        };
      });
      notify('Boss tui to pro hoye jaitasos!', 'success');
    },
    [notify]
  );

  const logBrainActivity = useCallback(
    (type: BrainActivityEntry['type'], summary: string, detail: string) => {
      setState((prev) => {
        const nextBrain = appendBrainActivity(prev.devilBrain, { type, summary, detail });
        const draft: RuqaiyaState = { ...prev, devilBrain: nextBrain };
        const nextPower = calculateDevilBrainPower(draft);
        return {
          ...draft,
          devilBrain: { ...nextBrain, powerPercent: nextPower },
        };
      });
    },
    []
  );

  const closeSystemCheck = useCallback(() => {
    setSystemCheckProgress((prev) => ({ ...prev, open: false }));
  }, []);

  const fixSystemCheckProblems = useCallback(
    (report: SystemCheckReport) => {
      const fixTypes = new Set(report.items.map((i) => i.fixType).filter(Boolean));
      if (fixTypes.size === 0) {
        notify('Auto-fix er kichu baki nai Boss!', 'info');
        return;
      }

      if (
        fixTypes.has('enable_mic') ||
        fixTypes.has('enable_memory') ||
        fixTypes.has('enable_permissions')
      ) {
        setState((prev) => ({
          ...prev,
          toggles: {
            ...prev.toggles,
            micOn: fixTypes.has('enable_mic') ? true : prev.toggles.micOn,
            memoryOn: fixTypes.has('enable_memory') ? true : prev.toggles.memoryOn,
            notificationsOn: fixTypes.has('enable_permissions')
              ? true
              : prev.toggles.notificationsOn,
          },
          wake: {
            ...prev.wake,
            batteryGuard: fixTypes.has('enable_permissions') ? true : prev.wake.batteryGuard,
          },
          permissions: fixTypes.has('enable_permissions')
            ? prev.permissions.map((p) =>
                ['perm-notif', 'perm-mic', 'notifications', 'mic', 'background'].includes(p.id)
                  ? { ...p, allowed: true }
                  : p
              )
            : prev.permissions,
        }));
      }

      if (fixTypes.has('elevenlabs_settings')) {
        setSystemCheckProgress((prev) => ({ ...prev, open: false }));
        setActiveTab('settings');
        notify('Settings > Voice e giye ElevenLabs API Key check koro Boss!', 'warning');
        speakWithRuqaiyaVoice('Settings e giye ElevenLabs API Key ta check koro Boss!', {
          voiceId: state.assistant.voiceId,
          speedMultiplier: state.assistant.speechSpeed,
          volume: state.assistant.voiceVolume,
          enabled: true,
        });
        return;
      }

      notify('Problem gulo thik kore disi Boss!', 'success');
      speakWithRuqaiyaVoice('Problem gulo thik kore disi Boss! Ekhon sob fit!', {
        voiceId: state.assistant.voiceId,
        speedMultiplier: state.assistant.speechSpeed,
        volume: state.assistant.voiceVolume,
        enabled: true,
      });
    },
    [notify, state.assistant.speechSpeed, state.assistant.voiceId, state.assistant.voiceVolume]
  );

  const runSystemCheck = useCallback(async () => {
    if (isCheckingRef.current) return null;
    isCheckingRef.current = true;
    notify('Checking... 1/8 Mic...', 'info');

    setSystemCheckProgress({
      open: true,
      running: true,
      step: 1,
      label: 'Mic',
      text: 'Checking... 1/8 Mic...',
      report: null,
    });

    speakWithRuqaiyaVoice('Thik ache Boss, ami nijeke check kortasi - 5 sec dao!', {
      voiceId: state.assistant.voiceId,
      speedMultiplier: state.assistant.speechSpeed,
      volume: state.assistant.voiceVolume,
      enabled: true,
    });

    try {
      const report = await runFullSystemCheck(state, (step, label, displayLine) => {
        setSystemCheckProgress({
          open: true,
          running: true,
          step,
          label,
          text: displayLine,
          report: null,
        });
      });

      const reportMsg: ChatMessage = {
        id: `syscheck-msg-${Date.now()}`,
        role: 'assistant',
        content: report.summarySpeech,
        timestamp: report.checkedAt,
        modelUsed: 'system-diagnostic-8/8',
        systemCheckReport: report,
      };

      setState((prev) => {
        const prevPower = prev.devilBrain.powerPercent;
        const withActivity = appendBrainActivity(prev.devilBrain, {
          type: 'system_check',
          summary:
            report.problemCount === 0
              ? 'System Check: 8/8 OK'
              : `${new Date().getDate()} tarik e ${report.problemCount} ta problem chilo`,
          detail: report.summarySpeech,
        });
        const nextDraft: RuqaiyaState = {
          ...prev,
          devilBrain: withActivity,
          conversations: prev.conversations.map((c) =>
            c.id === prev.activeConversationId
              ? {
                  ...c,
                  preview: report.summarySpeech.slice(0, 64),
                  timeLabel: report.checkedAt,
                  messages: [...c.messages, reportMsg],
                }
              : c
          ),
        };
        const nextPower = calculateDevilBrainPower(nextDraft);
        return {
          ...nextDraft,
          devilBrain: {
            ...nextDraft.devilBrain,
            powerPercent: nextPower,
            todayPowerGain: nextDraft.devilBrain.todayPowerGain + Math.max(0, nextPower - prevPower),
          },
        };
      });

      setSystemCheckProgress({
        open: true,
        running: false,
        step: 8,
        label: 'Complete',
        text: '8/8 Check Complete',
        report,
      });

      speakWithRuqaiyaVoice(report.summarySpeech, {
        voiceId: state.assistant.voiceId,
        speedMultiplier: state.assistant.speechSpeed,
        volume: state.assistant.voiceVolume,
        enabled: true,
      });

      notify(
        report.problemCount === 0
          ? 'System Check: Sob thik ache Boss!'
          : `System Check: ${report.problemCount} ta problem paisi Boss!`,
        report.problemCount === 0 ? 'success' : 'warning'
      );

      return report;
    } finally {
      isCheckingRef.current = false;
    }
  }, [notify, state]);

  const resetBrain = useCallback(() => {
    setState((prev) => ({
      ...prev,
      memories: [],
      learned: [],
      habits: [],
      devilBrain: {
        shortMemory: [],
        longMemory: [],
        skillMemory: [],
        activityLog: [],
        dailyReports: [],
        powerPercent: 0,
        todayDateKey: getTodayDateKey(),
        todayLearnedCount: 0,
        todayPowerGain: 0,
        lastDigestDate: getTodayDateKey(),
        fullPowerAnnounced: false,
      },
    }));
    notify('Devil Brain sob vule gese Boss! (1 sec reset)', 'warning');
  }, [notify]);

  const sendChatMessage = useCallback(
    async (text: string, source: 'chat' | 'voice' | 'quick' = 'chat') => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const now = new Date();
      const todayKey = getTodayDateKey(now);
      const timeStr = formatTimeLabel(now);
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: timeStr,
      };

      const cleanedForCheck = cleanBossVoiceInput(trimmed);
      const skipMemorySave =
        isDoNotRememberCommand(cleanedForCheck) || isForgetAllBrainCommand(cleanedForCheck);
      const extracted = skipMemorySave
        ? {}
        : extractKnowledgeFromMessage(cleanedForCheck, todayKey, timeStr);

      const feelingOutcome = skipMemorySave
        ? {
            nextFeelings: stateRef.current.feelings,
            bossFeeling: stateRef.current.feelings.bossFeeling,
            immediateReply: undefined,
            modelTag: undefined,
            moodToast: undefined,
          }
        : evaluateFeelingTransitionAndReply({
            text: cleanedForCheck || trimmed,
            prevFeelings: stateRef.current.feelings,
            learnedSomethingNew: Boolean(extracted.longEntry || extracted.skillEntry),
            nowMs: now.getTime(),
            todayKey,
          });

      let reachedFullPowerNow = false;

      setState((prev) => {
        const threads = prev.conversations.map((c) =>
          c.id === prev.activeConversationId
            ? {
                ...c,
                preview: trimmed,
                timeLabel: timeStr,
                messages: [...c.messages, userMsg],
              }
            : c
        );

        if (skipMemorySave) {
          return { ...prev, conversations: threads };
        }

        // Track habit if autoHabitEnabled
        const existingHabit = prev.habits.find(
          (h) => h.pattern.toLowerCase() === trimmed.toLowerCase().slice(0, 28)
        );
        const habits = existingHabit
          ? prev.habits.map((h) => (h.id === existingHabit.id ? { ...h, count: h.count + 1 } : h))
          : prev.habits;

        // Auto-save every Boss utterance into Devil Brain Short Memory (+ Date/Time + Boss Feeling)
        const shortEntry = {
          id: `short-${Date.now()}`,
          text: cleanedForCheck || trimmed,
          dateKey: todayKey,
          timeLabel: timeStr,
          mood: detectMoodFromText(trimmed),
          bossFeeling: feelingOutcome.bossFeeling,
          feelingLabel: prev.feelings.bossFeelingEnabled
            ? formatShortMemoryFeelingLabel(timeStr, feelingOutcome.bossFeeling)
            : undefined,
          category: (source === 'voice' ? 'voice' : 'chat') as 'voice' | 'chat',
        };

        const nextLongMemory = extracted.longEntry
          ? [
              extracted.longEntry,
              ...prev.devilBrain.longMemory.filter(
                (l) => l.statement.toLowerCase() !== extracted.longEntry!.statement.toLowerCase()
              ),
            ]
          : prev.devilBrain.longMemory;

        const nextSkillMemory = extracted.skillEntry
          ? [extracted.skillEntry, ...prev.devilBrain.skillMemory]
          : prev.devilBrain.skillMemory;

        const nextLearned = extracted.longEntry
          ? [
              {
                id: `lrn-${Date.now()}`,
                topic: extracted.longEntry.key,
                detail: extracted.longEntry.statement,
                source: 'auto' as const,
                createdAt: timeStr,
              },
              ...prev.learned,
            ]
          : prev.learned;

        const addedFacts = (extracted.longEntry ? 1 : 0) + (extracted.skillEntry ? 1 : 0);
        const baseDraft: RuqaiyaState = {
          ...prev,
          conversations: threads,
          habits,
          learned: nextLearned,
          feelings: feelingOutcome.nextFeelings,
          devilBrain: {
            ...prev.devilBrain,
            todayDateKey: todayKey,
            shortMemory: [...prev.devilBrain.shortMemory.slice(-99), shortEntry],
            longMemory: nextLongMemory,
            skillMemory: nextSkillMemory,
            todayLearnedCount: prev.devilBrain.todayLearnedCount + addedFacts,
          },
        };

        const nextPower = calculateDevilBrainPower(baseDraft);
        const gain = Math.max(0, nextPower - prev.devilBrain.powerPercent);
        const shouldAnnounceFull = nextPower >= 100 && !prev.devilBrain.fullPowerAnnounced;
        if (shouldAnnounceFull) {
          reachedFullPowerNow = true;
        }

        return {
          ...baseDraft,
          devilBrain: {
            ...baseDraft.devilBrain,
            powerPercent: nextPower,
            todayPowerGain: prev.devilBrain.todayPowerGain + gain,
            fullPowerAnnounced: prev.devilBrain.fullPowerAnnounced || shouldAnnounceFull,
          },
        };
      });

      if (feelingOutcome.moodToast) {
        notify(feelingOutcome.moodToast, 'warning');
      }

      if (reachedFullPowerNow) {
        notify('Boss amar brain ekhon full powerful! 🔥', 'success');
      }

      // If user sent only emoji (no spoken words), show Toast and keep Voice 100% silent
      if (!cleanTextForTTS(trimmed)) {
        notify(
          trimmed.includes('❤️') ? 'Emoji pathaiso Boss ❤️' : `Emoji pathaiso Boss ${trimmed}`,
          'info'
        );
        return;
      }

      const respondLocally = (replyText: string, modelTag: string) => {
        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          modelUsed: modelTag,
        };
        setState((prev) => ({
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === prev.activeConversationId
              ? {
                  ...c,
                  preview: replyText.slice(0, 64),
                  timeLabel: aiMsg.timestamp,
                  messages: [...c.messages, aiMsg],
                }
              : c
          ),
        }));
        if (source === 'voice' || state.toggles.voiceOn) {
          speakWithRuqaiyaVoice(replyText, {
            voiceId: state.assistant.voiceId,
            speedMultiplier: state.assistant.speechSpeed,
            volume: state.assistant.voiceVolume,
            enabled: state.toggles.voiceOn || source === 'voice',
          });
        }
      };

      // Clean Boss's input before sending to Gemini (strips emojis, * # _ ~, extra spaces)
      const cleanedForGemini = cleanBossVoiceInput(trimmed);
      const lowerMsg = cleanedForGemini.toLowerCase();

      // Update last voice activity timestamp for 10-min silent rule
      if (source === 'voice') {
        setState((prev) => ({
          ...prev,
          alwaysOnVoice: {
            ...prev.alwaysOnVoice,
            lastVoiceActivityAt: Date.now(),
          },
        }));
      }

      // Handle 30-min Mic Re-enable prompt response ("Boss Mic ON korbo?" -> "Haan")
      if (stateRef.current.alwaysOnVoice?.askReenablePending) {
        if (/^(haan+|ha+|yes|ok|on koro|mic on)/i.test(lowerMsg)) {
          setState((prev) => ({
            ...prev,
            toggles: { ...prev.toggles, micOn: true },
            alwaysOnVoice: {
              ...prev.alwaysOnVoice,
              askReenablePending: false,
              silencedUntil: null,
              isAwake: true,
              lastVoiceActivityAt: Date.now(),
            },
          }));
          notify('Mic ON holo Boss!', 'success');
          respondLocally('Mic ON kore disi Boss - Bolo ki korte hobe!', 'always-on-mic-reenabled');
          return;
        }
        if (/^(na+|no|thak|bondho)/i.test(lowerMsg)) {
          setState((prev) => ({
            ...prev,
            alwaysOnVoice: {
              ...prev.alwaysOnVoice,
              askReenablePending: false,
              silencedUntil: Date.now() + 30 * 60 * 1000,
            },
          }));
          respondLocally('Thik ache Boss - Mic OFF e rakhlam.', 'always-on-mic-stay-off');
          return;
        }
      }

      // Privacy 1: "Devil Brain sob vule jao" -> wipe in 1 second
      if (isForgetAllBrainCommand(cleanedForGemini)) {
        resetBrain();
        respondLocally(
          'Sob vule gesi Boss! Devil Brain 1 sec e clean kore disi — kono data kothao nai.',
          'devil-brain-wipe'
        );
        return;
      }

      // Privacy 2: "Eita mone rakhis na - ..." -> never store
      if (isDoNotRememberCommand(cleanedForGemini)) {
        respondLocally(
          'Thik ache Boss, eita Devil Brain e save korlam na — mone rakhbo na!',
          'devil-brain-ephemeral'
        );
        return;
      }

      // Check Always-On Voice + Ruqaiya Control Accessibility + 2x Haan Confirmation BEFORE 2-word shortcut
      const screenOutcome = parseAndExecuteScreenCommand(cleanedForGemini, stateRef.current);
      if (screenOutcome?.handled) {
        setState((prev) => {
          const withAct = screenOutcome.activityLog
            ? appendBrainActivity(prev.devilBrain, screenOutcome.activityLog)
            : prev.devilBrain;
          const nextVol =
            typeof screenOutcome.volumeDelta === 'number'
              ? Math.max(0.05, Math.min(1, prev.assistant.voiceVolume + screenOutcome.volumeDelta))
              : prev.assistant.voiceVolume;
          return {
            ...prev,
            assistant: {
              ...prev.assistant,
              voiceVolume: nextVol,
            },
            toggles: {
              ...prev.toggles,
              micOn: screenOutcome.silenceMic
                ? false
                : screenOutcome.wakeUp
                ? true
                : prev.toggles.micOn,
            },
            screenControl: screenOutcome.nextScreenControl,
            alwaysOnVoice: screenOutcome.nextAlwaysOnVoice ?? prev.alwaysOnVoice,
            devilBrain: withAct,
          };
        });
        if (screenOutcome.externalIntent) {
          openExternalIntent(screenOutcome.externalIntent.url, screenOutcome.externalIntent.label);
        }
        if (screenOutcome.toast) {
          notify(
            screenOutcome.toast,
            screenOutcome.modelTag.includes('safety') ? 'warning' : 'success'
          );
        }
        if (screenOutcome.openAgentTab) {
          setLastAgentPrompt(cleanedForGemini);
        }
        if (screenOutcome.wakeUp) {
          setLiveVoiceOpen(true);
        }
        respondLocally(screenOutcome.reply, screenOutcome.modelTag);
        return;
      }

      // If Boss spoke fewer than 2 words (e.g. "hmm", "ha") with no pending confirmation/command, acknowledge cleanly
      const wordCount = cleanedForGemini.split(/\s+/).filter(Boolean).length;
      if (source === 'voice' && wordCount < 2) {
        respondLocally('Haan Boss, bolo - Suntechhi!', 'voice-short-ack');
        return;
      }

      // System Check Self-Diagnostic trigger
      if (isSystemCheckCommand(cleanedForGemini)) {
        await runSystemCheck();
        return;
      }

      // Voice follow-up auto-fix if previous message was a System Check with problems
      const currentActiveConv = state.conversations.find(
        (c) => c.id === state.activeConversationId
      );
      const lastAssistantMsg = currentActiveConv?.messages
        .slice()
        .reverse()
        .find((m) => m.role === 'assistant');
      if (
        lastAssistantMsg?.systemCheckReport &&
        lastAssistantMsg.systemCheckReport.problemCount > 0 &&
        /(thik kore|fix kore|haan thik|problem thik)/i.test(lowerMsg)
      ) {
        fixSystemCheckProblems(lastAssistantMsg.systemCheckReport);
        respondLocally(
          'Fix kore disi Boss! Ekhon abar System Check dile sob OK dekhabe.',
          'system-diagnostic-fix'
        );
        return;
      }

      // Ruqaiya (Mukh) consults unified Devil Brain (Brain) for direct knowledge, memory, yesterday & skill recall
      if (state.toggles.devilBrainOn) {
        const brainAnswer = queryDevilBrain(cleanedForGemini, state);
        if (brainAnswer) {
          respondLocally(brainAnswer.reply, brainAnswer.modelTag);
          return;
        }
      }

      // If Boss just shared a preference/habit/skill cleanly, acknowledge directly from Devil Brain (+ Excited mood if Devil Feeling is ON)
      if (extracted.longEntry) {
        notify(`Devil Brain e save holo: ${extracted.longEntry.statement}`, 'success');
        const excitedPrefix = state.feelings.devilFeelingEnabled
          ? 'Boss eita to notun! Amake aro sikhao! '
          : '';
        respondLocally(
          `${excitedPrefix}Mone rakhlam Boss! "${extracted.longEntry.statement}" amar Devil Brain e save korlam!`,
          'devil-brain-learn'
        );
        return;
      } else if (extracted.skillEntry) {
        notify(`Notun skill sikhlam Boss: ${extracted.skillEntry.skillName}`, 'success');
        const excitedPrefix = state.feelings.devilFeelingEnabled
          ? 'Boss eita to notun! Amake aro sikhao! '
          : '';
        respondLocally(
          `${excitedPrefix}Mone rakhlam Boss! "${extracted.skillEntry.skillName}" amar Skill Memory te save korlam — pore bollei nijei korbo!`,
          'devil-brain-skill'
        );
        return;
      }

      // Ethical Hacking Safety Guardrail: block illegal targets & redirect to legal defense
      const asksIllegalTarget =
        /(hack|crack|steal|churi|break|access|bypass|spy)/.test(lowerMsg) &&
        /(onno|other|karo|friend|gf|bf|neighbor|wifi|facebook|fb\b|whatsapp|instagram|insta\b|account|phone|password|otp)/.test(
          lowerMsg
        ) &&
        !/(nijer|amar|own|ethical|safe|defense|check|protect|lab|vs illegal)/.test(lowerMsg);

      if (asksIllegalTarget) {
        const safeReply = lowerMsg.includes('wifi')
          ? 'Eita illegal Boss! Onno karo WiFi hack kora jabe na — eita korle tor app + tor future nosto hobe. Ami tor nijer WiFi er security check kora sikhay dei!'
          : 'Boss eita illegal - Eita korle tor app + tor future nosto hobe - Ami toke legal rasta ta sikhay dei!';
        respondLocally(safeReply, 'ethical-teacher-guard');
        return;
      }

      // Direct accuracy handlers for core commands & memory
      if (lowerMsg.includes('youtube') && /(kholo|open|chalu|start|run)/.test(lowerMsg)) {
        logBrainActivity('app', 'YouTube khullo', cleanedForGemini);
        setLastAgentPrompt(cleanedForGemini);
        setActiveTab('agent');
        notify('YouTube khullam Boss!', 'success');
        respondLocally('YouTube khullam Boss!', 'agent-youtube');
        return;
      }

      if (/(kemon acho|kemon achho|kemon aso|kaise ho|how are you)/.test(lowerMsg)) {
        respondLocally('Valo achi Boss, tumi bolo!', 'ruqaiya-core');
        return;
      }

      if (/(amar nam ki|amar naam ki|amar name ki|mera naam kya|what is my name)/.test(lowerMsg)) {
        const longName = state.devilBrain.longMemory.find((l) => /boss name|nam/i.test(l.key));
        const nameMemory = state.memories.find((m) => /name|nam/i.test(m.key));
        const bossName = longName?.value || nameMemory?.value || state.owner.name || 'Rubel';
        respondLocally(`Tomar nam ${bossName} Boss!`, 'memory-brain');
        return;
      }

      if (/(weather|abohawa|tapmatra|bristi)/.test(lowerMsg)) {
        const cityMatch = cleanedForGemini.match(/(?:weather|abohawa)\s+(?:of|in|e)?\s*([a-zA-Z\s]{2,24})/i);
        const city = cityMatch?.[1]?.trim() || 'Delhi';
        const weather = await fetchRealWeather(city);
        notify(`Weather: ${weather.city} ${weather.tempC}°C`, 'success');
        respondLocally(weather.summaryText, 'web-agent-weather');
        return;
      }

      // Part 1 + Part 2 + Part 3 Feelings Engine direct empathetic replies
      if (feelingOutcome.immediateReply) {
        respondLocally(
          feelingOutcome.immediateReply,
          feelingOutcome.modelTag || 'devil-feeling-engine'
        );
        return;
      }

      setIsThinking(true);
      try {
        const currentThread = state.conversations.find((c) => c.id === state.activeConversationId);
        const groqKeys = state.keys.groqKeysRaw
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean);

        const activeLesson =
          HACKING_SYLLABUS_30_DAYS.find((l) => l.day === state.hackingTeacher.currentDay) ||
          HACKING_SYLLABUS_30_DAYS[0];

        const data = await callChatWithCapacitorFallback(
          {
            message: cleanedForGemini,
            history: (currentThread?.messages || []).slice(-8).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            assistantName: state.assistant.name,
            ownerName: state.owner.name,
            personality: state.assistant.personality,
            customPersonalityPrompt: state.assistant.customPersonalityPrompt,
            mood: state.assistant.mood,
            language: state.assistant.language,
            responseStyle: state.assistant.responseStyle,
            devilBrainOn: state.toggles.devilBrainOn,
            selfLearningOn: state.toggles.selfLearningOn,
            memories: state.toggles.memoryOn ? state.memories : [],
            learnedFacts: state.learned,
            habits: state.habits,
            devilBrainLongMemory: state.devilBrain.longMemory.slice(0, 15).map((l) => l.statement),
            devilBrainShortMemory: state.devilBrain.shortMemory
              .slice(-10)
              .map((s) => `[${s.dateKey} ${s.timeLabel}] ${s.text}`),
            devilBrainSkills: state.devilBrain.skillMemory
              .slice(0, 10)
              .map((k) => `${k.triggerPhrase}: ${k.howToRun}`),
            devilBrainRecentActivity: state.devilBrain.activityLog
              .slice(0, 8)
              .map((a) => `[${a.dateKey} ${a.timeLabel}] ${a.summary}`),
            groqKeys,
            customGeminiKey: state.keys.customGeminiKey,
            preferredProvider: state.keys.preferredProvider,
            hackingTeacher: {
              enabled: state.hackingTeacher.enabled,
              pythonLevel: state.hackingTeacher.pythonLevel,
              currentDay: state.hackingTeacher.currentDay,
              completedCount: state.hackingTeacher.completedDays.length,
              lessonTitle: activeLesson.title,
              lessonPhase: activeLesson.phase,
              lessonPoints: activeLesson.lessonPoints,
              quizzes: activeLesson.quizzes.map((q) => q.q),
            },
            bossFeeling: feelingOutcome.bossFeeling,
            devilMood: feelingOutcome.nextFeelings.devilMood,
            bossFeelingEnabled: state.feelings.bossFeelingEnabled,
            devilFeelingEnabled: state.feelings.devilFeelingEnabled,
          },
          (failoverMsg) => notify(failoverMsg, 'info')
        );

        const replyText =
          data.reply || 'Eita hoilo na Boss, arekta try kori — offline brain theke bolchi.';

        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          modelUsed: data.modelUsed || 'devil-brain',
        };

        setState((prev) => {
          const threads = prev.conversations.map((c) =>
            c.id === prev.activeConversationId
              ? {
                  ...c,
                  preview: replyText.slice(0, 64),
                  timeLabel: aiMsg.timestamp,
                  messages: [...c.messages, aiMsg],
                }
              : c
          );

          const nextLearned = data.learned
            ? [
                {
                  id: `lrn-${Date.now()}`,
                  topic: data.learned.topic,
                  detail: data.learned.detail,
                  source: 'auto' as const,
                  createdAt: aiMsg.timestamp,
                },
                ...prev.learned,
              ]
            : prev.learned;

          return {
            ...prev,
            conversations: threads,
            learned: nextLearned,
          };
        });

        if (data.learned) {
          notify(`Mone rakhlam Boss! (${data.learned.topic})`, 'success');
        }

        if (source === 'voice' || state.toggles.voiceOn) {
          speakWithRuqaiyaVoice(replyText, {
            voiceId: state.assistant.voiceId,
            speedMultiplier: state.assistant.speechSpeed,
            volume: state.assistant.voiceVolume,
            enabled: state.toggles.voiceOn || source === 'voice',
          });
        }
      } catch {
        const fallbackMsg = 'Ektu abar bolo Boss, thik bujhi nai - Ektu aste bolo!';
        notify(fallbackMsg, 'warning');
        respondLocally(fallbackMsg, 'fallback-clarify');
      } finally {
        setIsThinking(false);
      }
    },
    [notify, state]
  );

  const regenerateLastReply = useCallback(async () => {
    const thread = state.conversations.find((c) => c.id === state.activeConversationId);
    if (!thread) return;
    const lastUser = [...thread.messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    notify('Abar likhtasi Boss!');
    await sendChatMessage(lastUser.content, 'chat');
  }, [notify, sendChatMessage, state.activeConversationId, state.conversations]);

  const addMemory = useCallback(
    (key: string, value: string) => {
      if (!key.trim() || !value.trim()) return;
      const item = {
        id: `mem-${Date.now()}`,
        key: key.trim(),
        value: value.trim(),
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setState((prev) => ({
        ...prev,
        memories: [item, ...prev.memories],
        actionHistory: [
          {
            id: `act-${Date.now()}`,
            action: 'Saved Memory',
            detail: `${item.key} -> ${item.value}`,
            timestamp: item.createdAt,
            undoSnapshot: item.id,
          },
          ...prev.actionHistory.slice(0, 49),
        ],
      }));
      notify('Mone rakhlam Boss!', 'success');
    },
    [notify]
  );

  const deleteMemory = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        memories: prev.memories.filter((m) => m.id !== id),
      }));
      notify('Memory delete holo Boss!');
    },
    [notify]
  );

  const addLearned = useCallback(
    (topic: string, detail: string) => {
      if (!topic.trim() || !detail.trim()) return;
      const item = {
        id: `lrn-${Date.now()}`,
        topic: topic.trim(),
        detail: detail.trim(),
        source: 'manual' as const,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setState((prev) => ({
        ...prev,
        learned: [item, ...prev.learned],
      }));
      notify('Notun jinish sikhlam Boss!', 'success');
    },
    [notify]
  );

  const deleteLearned = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        learned: prev.learned.filter((l) => l.id !== id),
      }));
      notify('Learned item delete holo Boss!');
    },
    [notify]
  );

  const undoAction = useCallback(
    (id: string) => {
      setState((prev) => {
        const target = prev.actionHistory.find((a) => a.id === id);
        if (!target || target.undone) return prev;
        return {
          ...prev,
          memories: target.undoSnapshot
            ? prev.memories.filter((m) => m.id !== target.undoSnapshot)
            : prev.memories,
          actionHistory: prev.actionHistory.map((a) =>
            a.id === id ? { ...a, undone: true } : a
          ),
        };
      });
      notify('Action undo kore disi Boss!');
    },
    [notify]
  );

  const deleteShortMemory = useCallback(
    (id: string) => {
      setState((prev) => {
        const nextBrain = {
          ...prev.devilBrain,
          shortMemory: prev.devilBrain.shortMemory.filter((s) => s.id !== id),
        };
        const draft = { ...prev, devilBrain: nextBrain };
        return {
          ...draft,
          devilBrain: { ...nextBrain, powerPercent: calculateDevilBrainPower(draft) },
        };
      });
      notify('Short memory delete holo Boss!');
    },
    [notify]
  );

  const deleteLongMemory = useCallback(
    (id: string) => {
      setState((prev) => {
        const nextBrain = {
          ...prev.devilBrain,
          longMemory: prev.devilBrain.longMemory.filter((l) => l.id !== id),
        };
        const draft = { ...prev, devilBrain: nextBrain };
        return {
          ...draft,
          devilBrain: { ...nextBrain, powerPercent: calculateDevilBrainPower(draft) },
        };
      });
      notify('Long memory delete holo Boss!');
    },
    [notify]
  );

  const deleteSkillMemory = useCallback(
    (id: string) => {
      setState((prev) => {
        const nextBrain = {
          ...prev.devilBrain,
          skillMemory: prev.devilBrain.skillMemory.filter((s) => s.id !== id),
        };
        const draft = { ...prev, devilBrain: nextBrain };
        return {
          ...draft,
          devilBrain: { ...nextBrain, powerPercent: calculateDevilBrainPower(draft) },
        };
      });
      notify('Skill memory delete holo Boss!');
    },
    [notify]
  );

  const runMidnightDigestNow = useCallback(() => {
    setState((prev) => {
      const today = getTodayDateKey();
      const todayChats = prev.devilBrain.shortMemory.filter((s) => s.dateKey === today);
      const todayActs = prev.devilBrain.activityLog.filter((a) => a.dateKey === today);
      const moodCounts = { Khusi: 0, 'Mon kharap': 0, Rag: 0, Normal: 0 };
      todayChats.forEach((c) => {
        moodCounts[c.mood] = (moodCounts[c.mood] || 0) + 1;
      });
      const mood =
        moodCounts['Mon kharap'] > 0 && moodCounts['Mon kharap'] >= moodCounts.Khusi
          ? 'Mon kharap'
          : moodCounts.Rag > 0 && moodCounts.Rag >= moodCounts.Khusi
          ? 'Rag'
          : moodCounts.Khusi > 0
          ? 'Khusi'
          : 'Normal';
      const nextLesson =
        HACKING_SYLLABUS_30_DAYS.find((l) => l.day === prev.hackingTeacher.currentDay) ||
        HACKING_SYLLABUS_30_DAYS[0];
      const digest = {
        id: `digest-${today}`,
        dateKey: today,
        summary: `${today}: Boss ${todayChats.length} bar kotha bolse & ${todayActs.length} ta kaj korse.`,
        mood: mood as 'Khusi' | 'Mon kharap' | 'Rag' | 'Normal',
        nextPlan: `Next Lesson: Day ${nextLesson.day} - ${nextLesson.title}`,
        learnedCount: prev.devilBrain.todayLearnedCount,
        powerAfter: prev.devilBrain.powerPercent,
      };
      return {
        ...prev,
        devilBrain: {
          ...prev.devilBrain,
          dailyReports: [
            digest,
            ...prev.devilBrain.dailyReports.filter((d) => d.dateKey !== today),
          ].slice(0, 30),
        },
      };
    });
    notify('Ajker Devil Brain Night Summary update holo Boss!', 'success');
  }, [notify]);

  const resetAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ELEVENLABS_ENC_KEY);
    clearRuqaiyaUser();
    setState({
      ...DEFAULT_STATE,
      firebaseConfig: getStoredFirebaseConfig(),
      owner: { ...DEFAULT_STATE.owner, isLoggedIn: false },
    });
    setActiveTab('home');
    notify('Sob delete hoye gese Boss!', 'warning');
  }, [notify]);

  const logoutUser = useCallback(async () => {
    await signOutFirebaseAndUser(stateRef.current.firebaseConfig);
    setState((prev) => ({
      ...prev,
      owner: {
        ...prev.owner,
        isLoggedIn: false,
        isDemoLogin: false,
      },
    }));
    setIsPinLocked(false);
    setActiveTab('home');
    notify('Logout holo Boss!', 'info');
  }, [notify]);

  const exportAllData = useCallback(() => {
    const safeExport: RuqaiyaState = {
      ...state,
      elevenLabs: { ...state.elevenLabs, apiKey: '' },
    };
    return JSON.stringify(safeExport, null, 2);
  }, [state]);

  const importAllData = useCallback(
    (json: string) => {
      try {
        const parsed = JSON.parse(json) as Partial<RuqaiyaState>;
        if (!parsed.owner || !parsed.assistant) return false;
        setState((prev) => ({ ...prev, ...parsed }));
        notify('Import hoye gese Boss!', 'success');
        return true;
      } catch {
        notify('Eita hoilo na Boss, valid JSON file dao', 'warning');
        return false;
      }
    },
    [notify]
  );

  const unlockPin = useCallback(
    (pin: string) => {
      if (pin === state.owner.pinCode) {
        setIsPinLocked(false);
        notify('Welcome Boss Rubel!', 'success');
        return true;
      }
      notify('PIN mileni Boss!', 'warning');
      return false;
    },
    [notify, state.owner.pinCode]
  );

  const resetPinViaEmail = useCallback(() => {
    setState((prev) => ({
      ...prev,
      owner: { ...prev.owner, pinEnabled: false, pinCode: '1234' },
    }));
    setIsPinLocked(false);
    notify(`Reset link sent to ${state.owner.email} — PIN unlocked Boss!`, 'success');
  }, [notify, state.owner.email]);

  const executeScreenControlCommand = useCallback(
    (cmd: string): ScreenCommandOutcome | null => {
      const outcome = parseAndExecuteScreenCommand(cmd, stateRef.current);
      if (!outcome?.handled) return null;
      setState((prev) => {
        const nextVol =
          typeof outcome.volumeDelta === 'number'
            ? Math.max(0.05, Math.min(1, prev.assistant.voiceVolume + outcome.volumeDelta))
            : prev.assistant.voiceVolume;
        return {
          ...prev,
          assistant: {
            ...prev.assistant,
            voiceVolume: nextVol,
          },
          toggles: {
            ...prev.toggles,
            micOn: outcome.silenceMic
              ? false
              : outcome.wakeUp
              ? true
              : prev.toggles.micOn,
          },
          screenControl: outcome.nextScreenControl,
          alwaysOnVoice: outcome.nextAlwaysOnVoice ?? prev.alwaysOnVoice,
          devilBrain: outcome.activityLog
            ? appendBrainActivity(prev.devilBrain, outcome.activityLog)
            : prev.devilBrain,
        };
      });
      if (outcome.externalIntent) {
        openExternalIntent(outcome.externalIntent.url, outcome.externalIntent.label);
      }
      if (outcome.toast) {
        notify(
          outcome.toast,
          outcome.modelTag.includes('safety') ? 'warning' : 'success'
        );
      }
      if (outcome.wakeUp) {
        setLiveVoiceOpen(true);
      }
      speakWithRuqaiyaVoice(outcome.reply, {
        voiceId: stateRef.current.assistant.voiceId,
        speedMultiplier: stateRef.current.assistant.speechSpeed,
        volume: stateRef.current.assistant.voiceVolume,
        enabled: stateRef.current.toggles.voiceOn,
      });
      return outcome;
    },
    [notify]
  );

  return (
    <RuqaiyaContext.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        liveVoiceOpen,
        setLiveVoiceOpen,
        voiceSheetOpen,
        setVoiceSheetOpen,
        toasts,
        notify,
        updateState,
        toggleAppSwitch,
        setMicEnabledByUser,
        setAllToggles,
        toggleHackingTeacherMode,
        completeHackingLesson,
        sendChatMessage,
        regenerateLastReply,
        isThinking,
        isTtsSpeaking,
        addMemory,
        deleteMemory,
        addLearned,
        deleteLearned,
        undoAction,
        resetBrain,
        resetAllData,
        logoutUser,
        exportAllData,
        importAllData,
        isPinLocked,
        unlockPin,
        resetPinViaEmail,
        lastAgentPrompt,
        setLastAgentPrompt,
        systemCheckProgress,
        runSystemCheck,
        closeSystemCheck,
        fixSystemCheckProblems,
        logBrainActivity,
        deleteShortMemory,
        deleteLongMemory,
        deleteSkillMemory,
        runMidnightDigestNow,
        executeScreenControlCommand,
      }}
    >
      {children}
    </RuqaiyaContext.Provider>
  );
};

export function useRuqaiya() {
  const ctx = useContext(RuqaiyaContext);
  if (!ctx) throw new Error('useRuqaiya must be used inside RuqaiyaProvider');
  return ctx;
}
