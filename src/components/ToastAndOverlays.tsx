import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Mic, MicOff, Minimize2, PhoneOff, Send, Volume2, X } from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import {
  cleanBossVoiceInput,
  createBrowserSpeechRecognizer,
  speakWithRuqaiyaVoice,
  type SpeechRecognitionInstance,
} from '../utils/speech';
import { GoogleFourColorMicIcon, RuqaiyaOrb } from './RuqaiyaOrb';

function playSoftWakeDing() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1046.5, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 450);
  } catch {
    // ignore audio block
  }
}

export const ToastAndOverlays: React.FC = () => {
  const {
    state,
    toasts,
    notify,
    updateState,
    liveVoiceOpen,
    setLiveVoiceOpen,
    voiceSheetOpen,
    setVoiceSheetOpen,
    sendChatMessage,
    setActiveTab,
    isThinking,
    isTtsSpeaking,
    toggleAppSwitch,
    setMicEnabledByUser,
  } = useRuqaiya();

  const [isUserMuted, setIsUserMuted] = useState(false);
  const [micPausedReason, setMicPausedReason] = useState<string | null>(null);
  const [heardSpeechActive, setHeardSpeechActive] = useState(false);
  const [isSoundActive, setIsSoundActive] = useState(false);
  const [waveTick, setWaveTick] = useState(0);
  const [listenSessionKey, setListenSessionKey] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [orbMode, setOrbMode] = useState<'idle' | 'listening' | 'speaking'>('listening');

  const recognizerRef = useRef<SpeechRecognitionInstance | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const speechEndTimerRef = useRef<number | null>(null);
  const pendingFinalRef = useRef('');
  const acceptingAfterRef = useRef(0);
  const localeOverrideRef = useRef<'bn-BD' | 'en-IN' | undefined>(undefined);
  const isListeningRef = useRef(false);
  const processedIndexRef = useRef(0);
  const permissionDeniedRef = useRef(false);
  const lastOutcomeRef = useRef<'result' | 'error' | 'idle'>('idle');

  // Keep latest callbacks/flags in refs so the mic engine never tears down and restarts on unrelated UI state changes
  const sendChatRef = useRef(sendChatMessage);
  const setVoiceSheetRef = useRef(setVoiceSheetOpen);
  const setActiveTabRef = useRef(setActiveTab);
  const voiceSheetOpenRef = useRef(voiceSheetOpen);
  sendChatRef.current = sendChatMessage;
  setVoiceSheetRef.current = setVoiceSheetOpen;
  setActiveTabRef.current = setActiveTab;
  voiceSheetOpenRef.current = voiceSheetOpen;

  const isSilencedNow = Boolean(
    state.alwaysOnVoice?.silencedUntil && Date.now() < state.alwaysOnVoice.silencedUntil
  );

  // Persistent user-controlled flag: stays active across minimize & background when Always-On is enabled until Boss turns Mic OFF
  const isMicEnabledByUser =
    !isSilencedNow && (state.toggles.micOn || voiceSheetOpen) && !isUserMuted;
  const isMicOff = !state.toggles.micOn && !voiceSheetOpen;

  const [kbListening, setKbListening] = useState(false);
  const lastFocusedInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const kbDictateRef = useRef<SpeechRecognitionInstance | null>(null);

  // Draggable positions for Floating Orb, Floating Ghost Avatar & Floating "Ruqaiya Mic" Button
  const [ghostPos, setGhostPos] = useState({ x: 20, y: 120 });
  const [orbPos, setOrbPos] = useState({ x: 20, y: 245 });
  const [ruqaiyaMicPos, setRuqaiyaMicPos] = useState(() => ({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 96) : 260,
    y: 130,
  }));
  const draggingRef = useRef<'ghost' | 'orb' | 'ruqaiyaMic' | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; moved: boolean }>({
    x: 0,
    y: 0,
    moved: false,
  });

  // Track active text inputs so Voice Keyboard ("Mic diye likho") works on ANY screen
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        if (target.type !== 'password' && target.type !== 'range' && target.type !== 'color') {
          lastFocusedInputRef.current = target;
        }
      }
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, []);

  // Show Connecting... toast when Live Voice overlay opens
  useEffect(() => {
    if (liveVoiceOpen) {
      notify('Connecting...', 'info');
    }
  }, [liveVoiceOpen, notify]);

  const clearRestartTimer = () => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  };

  const clearSpeechEndTimer = () => {
    if (speechEndTimerRef.current !== null) {
      window.clearTimeout(speechEndTimerRef.current);
      speechEndTimerRef.current = null;
    }
  };

  // Subtle gentle movement for the 5 wave bars when Voice UI is active and quiet (zero AudioContext)
  useEffect(() => {
    if ((!liveVoiceOpen && !voiceSheetOpen) || (!isMicEnabledByUser && !isTtsSpeaking)) return;
    const id = window.setInterval(() => {
      setWaveTick((t) => (t + 1) % 1000);
    }, 180);
    return () => window.clearInterval(id);
  }, [liveVoiceOpen, voiceSheetOpen, isMicEnabledByUser, isTtsSpeaking]);

  // Ensure mic resumes silently across tab/app switches & low-power background standby when Background Mic ON
  useEffect(() => {
    const onVisChange = () => {
      if (
        (document.visibilityState === 'visible' || state.alwaysOnVoice?.backgroundMicOn) &&
        isMicEnabledByUser &&
        !isTtsSpeaking &&
        !isListeningRef.current &&
        !permissionDeniedRef.current
      ) {
        setListenSessionKey((k) => k + 1);
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, [isMicEnabledByUser, isTtsSpeaking, state.alwaysOnVoice?.backgroundMicOn]);

  // Continuous SpeechRecognition:
  // - 600ms post-TTS resume (100% OFF during TTS so Ruqaiya never hears her own voice echo)
  // - 800ms post-start settle window before accepting speech
  // - 1200ms end-of-speech buffer (partials display only; final full sentence sends after 1200ms pause)
  // - 30s+ silence resilience (never turns off unless user taps Mic OFF / Mute / End)
  useEffect(() => {
    if (!isMicEnabledByUser || isTtsSpeaking) {
      clearRestartTimer();
      clearSpeechEndTimer();
      pendingFinalRef.current = '';
      isListeningRef.current = false;
      setHeardSpeechActive(false);
      setIsSoundActive(false);
      if (recognizerRef.current) {
        try {
          recognizerRef.current.onstart = null;
          recognizerRef.current.onsoundstart = null;
          recognizerRef.current.onsoundend = null;
          recognizerRef.current.onspeechstart = null;
          recognizerRef.current.onspeechend = null;
          recognizerRef.current.onresult = null;
          recognizerRef.current.onerror = null;
          recognizerRef.current.onend = null;
          if (recognizerRef.current.abort) {
            recognizerRef.current.abort();
          } else {
            recognizerRef.current.stop();
          }
        } catch {
          // ignore
        }
        recognizerRef.current = null;
      }
      setOrbMode(isTtsSpeaking ? 'speaking' : 'idle');
      return;
    }

    let cancelled = false;
    setMicPausedReason(null);
    setOrbMode('listening');
    processedIndexRef.current = 0;
    lastOutcomeRef.current = 'idle';
    pendingFinalRef.current = '';

    // Wait 600ms after TTS finishes before silently resuming Mic
    const startDelayTimer = window.setTimeout(() => {
      if (cancelled) return;

      const rec = createBrowserSpeechRecognizer(state.assistant.language, localeOverrideRef.current);
      if (!rec) {
        setMicPausedReason('Voice input unavailable in this browser');
        setOrbMode('idle');
        return;
      }

      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      const flushPendingSentence = () => {
        if (cancelled) return;
        const rawSentence = pendingFinalRef.current;
        pendingFinalRef.current = '';
        const cleaned = cleanBossVoiceInput(rawSentence);
        if (!cleaned) {
          setHeardSpeechActive(false);
          setIsSoundActive(false);
          if (!isTtsSpeaking) setOrbMode('listening');
          return;
        }
        setOrbMode('speaking');
        setIsSoundActive(false);
        void sendChatRef.current(cleaned, 'voice').then(() => {
          if (!cancelled) {
            setHeardSpeechActive(false);
            if (!isTtsSpeaking) setOrbMode('listening');
          }
        });
        if (voiceSheetOpenRef.current) {
          setVoiceSheetRef.current(false);
          setActiveTabRef.current('chat');
        }
      };

      // Silent lifecycle hooks — zero beep/ding/tone in any callback
      rec.onstart = () => {
        if (cancelled) return;
        isListeningRef.current = true;
        // 800ms startup settle window so startup noise/artifacts don't clip Boss's speech
        acceptingAfterRef.current = Date.now() + 800;
        setOrbMode('listening');
      };

      rec.onsoundstart = () => {
        if (!cancelled) setIsSoundActive(true);
      };

      rec.onsoundend = () => {
        if (!cancelled) setIsSoundActive(false);
      };

      rec.onspeechstart = () => {
        if (!cancelled) {
          setIsSoundActive(true);
          setHeardSpeechActive(true);
        }
      };

      rec.onspeechend = () => {
        if (!cancelled) setIsSoundActive(false);
      };

      rec.onresult = (event) => {
        if (cancelled || isTtsSpeaking) return;
        setMicPausedReason(null);
        setHeardSpeechActive(true);
        setIsSoundActive(true);
        lastOutcomeRef.current = 'result';

        let latest = '';
        let newlyFinalized = '';
        for (let i = processedIndexRef.current; i < event.results.length; i++) {
          const res = event.results[i];
          latest = res[0]?.transcript || '';
          if (res.isFinal) {
            newlyFinalized += `${latest} `;
            processedIndexRef.current = i + 1;
          }
        }

        // Partial results update live screen text ONLY — never send partial chunks to Gemini
        const previewText = `${pendingFinalRef.current} ${latest}`.trim();
        if (previewText) {
          setTranscript(previewText);
        }

        if (newlyFinalized.trim()) {
          pendingFinalRef.current = `${pendingFinalRef.current} ${newlyFinalized}`.trim();
        }

        // Wait 1200ms after Boss stops speaking (and never before the 800ms startup settle window)
        if (pendingFinalRef.current || latest.trim()) {
          clearSpeechEndTimer();
          const settleRemaining = Math.max(0, acceptingAfterRef.current - Date.now());
          speechEndTimerRef.current = window.setTimeout(() => {
            if (pendingFinalRef.current) {
              flushPendingSentence();
            }
          }, Math.max(1200, settleRemaining + 600));
        }
      };

      rec.onerror = (event) => {
        if (cancelled) return;
        const err = event?.error || 'unknown';
        isListeningRef.current = false;
        setIsSoundActive(false);

        if (err === 'language-not-supported') {
          localeOverrideRef.current = 'en-IN';
          lastOutcomeRef.current = 'error';
          return;
        }

        if (err === 'not-allowed' || err === 'service-not-allowed') {
          permissionDeniedRef.current = true;
          setOrbMode('idle');
          setMicPausedReason('Microphone permission needed');
          return;
        }
        lastOutcomeRef.current = 'error';
      };

      rec.onend = () => {
        isListeningRef.current = false;
        if (!cancelled) {
          setHeardSpeechActive(false);
          setIsSoundActive(false);
          if (pendingFinalRef.current && !isTtsSpeaking) {
            clearSpeechEndTimer();
            flushPendingSentence();
          }
        }
        if (cancelled || !isMicEnabledByUser || isTtsSpeaking || permissionDeniedRef.current) {
          return;
        }
        clearRestartTimer();
        // Stay continuously alive across 30+ sec silence: silent restart 600ms after speech / 800ms after silence/error
        const delayMs = lastOutcomeRef.current === 'result' ? 600 : 800;
        restartTimerRef.current = window.setTimeout(() => {
          if (cancelled || isListeningRef.current || permissionDeniedRef.current) return;
          setListenSessionKey((k) => k + 1);
        }, delayMs);
      };

      try {
        isListeningRef.current = true;
        acceptingAfterRef.current = Date.now() + 800;
        rec.start();
        recognizerRef.current = rec;
      } catch {
        isListeningRef.current = false;
        clearRestartTimer();
        restartTimerRef.current = window.setTimeout(() => {
          if (!cancelled) setListenSessionKey((k) => k + 1);
        }, 800);
      }
    }, 600);

    return () => {
      cancelled = true;
      window.clearTimeout(startDelayTimer);
      clearRestartTimer();
      clearSpeechEndTimer();
      isListeningRef.current = false;
      if (recognizerRef.current) {
        try {
          recognizerRef.current.onstart = null;
          recognizerRef.current.onsoundstart = null;
          recognizerRef.current.onsoundend = null;
          recognizerRef.current.onspeechstart = null;
          recognizerRef.current.onspeechend = null;
          recognizerRef.current.onresult = null;
          recognizerRef.current.onerror = null;
          recognizerRef.current.onend = null;
          recognizerRef.current.stop();
        } catch {
          // ignore
        }
        recognizerRef.current = null;
      }
    };
  }, [isMicEnabledByUser, isTtsSpeaking, listenSessionKey, state.assistant.language]);

  const handleOrbToggle = () => {
    if (isMicOff) {
      permissionDeniedRef.current = false;
      setMicPausedReason(null);
      setIsUserMuted(false);
      setMicEnabledByUser(true);
      return;
    }
    if (isUserMuted) {
      permissionDeniedRef.current = false;
      setMicPausedReason(null);
      setIsUserMuted(false);
      return;
    }
    setIsUserMuted(true);
  };

  const handleManualVoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transcript.trim()) return;
    const text = transcript.trim();
    setTranscript('');
    if (voiceSheetOpen) {
      setVoiceSheetOpen(false);
      setActiveTab('chat');
    }
    setOrbMode('speaking');
    await sendChatMessage(text, 'voice');
    setOrbMode(!isMicEnabledByUser ? 'idle' : 'listening');
  };

  const handleWakeWordTrigger = async () => {
    if (state.wake.batteryGuard && typeof navigator !== 'undefined') {
      const navBat = navigator as Navigator & {
        getBattery?: () => Promise<{ level: number; charging: boolean }>;
      };
      if (navBat.getBattery) {
        try {
          const b = await navBat.getBattery();
          if (b.level < 0.2 && !b.charging) {
            updateState((prev) => ({
              ...prev,
              toggles: { ...prev.toggles, wakeWordOn: false },
              alwaysOnVoice: { ...prev.alwaysOnVoice, heyRuqaiyaWakeOn: false },
            }));
            notify('Battery 20% er niche — Wake Word auto OFF korlam Boss!', 'warning');
            return;
          }
        } catch {
          // ignore battery check failure
        }
      }
    }

    if (state.wake.wakeSound) {
      playSoftWakeDing();
    }
    if (state.wake.wakeToast) notify('Hey Ruqaiya sunlam Boss!', 'success');
    if (state.wake.wakeVibration && 'vibrate' in navigator) {
      navigator.vibrate([60, 40, 80]);
    }
    setMicPausedReason(null);
    setIsUserMuted(false);
    updateState((prev) => ({
      ...prev,
      toggles: { ...prev.toggles, micOn: true },
      alwaysOnVoice: {
        ...prev.alwaysOnVoice,
        isAwake: true,
        silencedUntil: null,
        askReenablePending: false,
        lastVoiceActivityAt: Date.now(),
      },
    }));
    setLiveVoiceOpen(true);
    speakWithRuqaiyaVoice('Haan Boss, bolo ki korbo?', {
      voiceId: state.assistant.voiceId,
      speedMultiplier: state.assistant.speechSpeed,
      volume: state.assistant.voiceVolume,
      enabled: true,
    });
  };

  const handleGlobalVoiceKeyboard = () => {
    if (kbListening && kbDictateRef.current) {
      try {
        kbDictateRef.current.stop();
      } catch {
        // ignore
      }
      setKbListening(false);
      return;
    }

    const injectTextIntoFocused = (dictated: string) => {
      const el = lastFocusedInputRef.current;
      if (el && document.contains(el)) {
        const nextVal = `${el.value ? `${el.value} ` : ''}${dictated}`;
        const proto =
          el instanceof HTMLTextAreaElement
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) {
          setter.call(el, nextVal);
        } else {
          el.value = nextVal;
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.focus();
        notify(`Voice typed: "${dictated}"`, 'success');
      } else {
        void navigator.clipboard?.writeText(dictated);
        notify(`Copied to clipboard: "${dictated}"`, 'info');
      }
    };

    const rec = createBrowserSpeechRecognizer(state.assistant.language);
    if (!rec) {
      injectTextIntoFocused('Assalamu alaikum Boss');
      return;
    }
    kbDictateRef.current = rec;
    setKbListening(true);
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript?.trim() || '';
      if (text) injectTextIntoFocused(text);
      setKbListening(false);
    };
    rec.onerror = () => setKbListening(false);
    rec.onend = () => {
      setKbListening(false);
      if (kbDictateRef.current === rec) kbDictateRef.current = null;
    };
    try {
      rec.start();
    } catch {
      setKbListening(false);
    }
  };

  const handleFloatingRuqaiyaMicClick = () => {
    if (dragStartRef.current.moved) return;
    permissionDeniedRef.current = false;
    setMicPausedReason(null);

    if (isMicEnabledByUser) {
      setIsUserMuted(false);
      setMicEnabledByUser(false, true);
      notify('Ruqaiya Mic OFF (Lal)', 'warning');
    } else {
      setIsUserMuted(false);
      updateState((prev) => ({
        ...prev,
        toggles: { ...prev.toggles, micOn: true },
        alwaysOnVoice: {
          ...prev.alwaysOnVoice,
          silencedUntil: null,
          askReenablePending: false,
          lastVoiceActivityAt: Date.now(),
        },
      }));
      notify('Ruqaiya Mic ON (Sobuj) — Background e suntechhi Boss!', 'success');
    }
  };

  // Drag handler for floating overlays
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = Math.abs(e.clientX - dragStartRef.current.x);
      const dy = Math.abs(e.clientY - dragStartRef.current.y);
      if (dx > 6 || dy > 6) {
        dragStartRef.current.moved = true;
      }
      const x = Math.max(12, Math.min(window.innerWidth - 78, e.clientX - 28));
      const y = Math.max(64, Math.min(window.innerHeight - 90, e.clientY - 28));
      if (draggingRef.current === 'ghost') setGhostPos({ x, y });
      if (draggingRef.current === 'orb') setOrbPos({ x, y });
      if (draggingRef.current === 'ruqaiyaMic') setRuqaiyaMicPos({ x, y });
    };
    const onUp = () => {
      draggingRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <>
      {/* Listening Glow perimeter border when Mic + Listening Glow are ON */}
      {state.toggles.listeningGlowOn && (state.toggles.micOn || liveVoiceOpen) && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 border-4 border-cyan-400/50 shadow-[inset_0_0_40px_rgba(6,182,212,0.28)]"
        />
      )}

      {/* 30-Minute Silence Expiry Ask: "Boss Mic ON korbo?" */}
      {state.alwaysOnVoice?.askReenablePending && (
        <div className="fixed top-16 left-1/2 z-[65] flex w-[92%] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-emerald-400/45 bg-slate-950/95 px-4 py-3 text-xs text-white shadow-2xl backdrop-blur-md">
          <div>
            <p className="font-semibold text-emerald-300">Boss Mic ON korbo?</p>
            <p className="text-[11px] text-slate-400">30 min chup chilo — abar sunbo?</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => {
                setIsUserMuted(false);
                updateState((prev) => ({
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
              }}
              className="rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
            >
              Haan ON Koro
            </button>
            <button
              type="button"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  alwaysOnVoice: {
                    ...prev.alwaysOnVoice,
                    askReenablePending: false,
                    silencedUntil: Date.now() + 30 * 60 * 1000,
                  },
                }))
              }
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-slate-300 hover:bg-white/10"
            >
              Na
            </button>
          </div>
        </div>
      )}

      {/* Boss Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 left-1/2 z-[70] flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-2 px-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-white/15 bg-slate-950/95 px-4 py-2.5 text-xs font-medium text-white shadow-xl backdrop-blur-md"
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                toast.type === 'success'
                  ? 'bg-emerald-400'
                  : toast.type === 'warning'
                  ? 'bg-amber-400'
                  : 'bg-violet-400'
              }`}
            />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Floating Round "Ruqaiya Mic" Button — Lal (OFF) / Sobuj (ON) */}
      <button
        type="button"
        onPointerDown={(e) => {
          dragStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
          draggingRef.current = 'ruqaiyaMic';
        }}
        onClick={handleFloatingRuqaiyaMicClick}
        style={{ left: `${ruqaiyaMicPos.x}px`, top: `${ruqaiyaMicPos.y}px` }}
        title="Ruqaiya Mic — Tap to toggle Always-On Mic (Sobuj ON / Lal OFF)"
        aria-label="Ruqaiya Mic"
        className={`fixed z-40 flex h-16 w-16 cursor-grab flex-col items-center justify-center rounded-full border-2 text-white transition-all active:scale-95 active:cursor-grabbing ${
          isMicEnabledByUser
            ? 'border-emerald-200 bg-emerald-600 shadow-[0_0_24px_rgba(16,185,129,0.65)]'
            : 'border-rose-200 bg-rose-600 shadow-[0_0_20px_rgba(244,63,94,0.5)]'
        }`}
      >
        {isMicEnabledByUser ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
        <span className="mt-0.5 text-[9px] leading-none font-bold tracking-tight">
          Ruqaiya Mic
        </span>
      </button>

      {/* Floating Ghost Avatar ("Choto Bhoot Avatar" — 108px draggable circle) */}
      {state.toggles.floatingAvatarOn && (
        <button
          type="button"
          onPointerDown={(e) => {
            dragStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
            draggingRef.current = 'ghost';
          }}
          onClick={() => {
            if (dragStartRef.current.moved) return;
            notify(`${state.assistant.name}: ${state.assistant.greeting}`);
            speakWithRuqaiyaVoice(state.assistant.greeting, {
              voiceId: state.assistant.voiceId,
              speedMultiplier: state.assistant.speechSpeed,
              volume: state.assistant.voiceVolume,
              enabled: true,
            });
          }}
          style={{ left: `${ghostPos.x}px`, top: `${ghostPos.y}px` }}
          title="Drag or tap 108px Ruqaiya Floating Avatar"
          className="fixed z-40 flex h-[108px] w-[108px] cursor-grab items-center justify-center overflow-hidden rounded-full border-2 border-violet-400/60 bg-slate-950 shadow-[0_0_28px_rgba(139,92,246,0.5)] active:cursor-grabbing"
        >
          <img
            src={state.assistant.avatarUrl}
            alt={state.assistant.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </button>
      )}

      {/* Floating Cyan Orb */}
      {state.toggles.floatingOrbOn && (
        <button
          type="button"
          onPointerDown={(e) => {
            dragStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
            draggingRef.current = 'orb';
          }}
          onClick={() => {
            if (dragStartRef.current.moved) return;
            setLiveVoiceOpen(true);
          }}
          style={{ left: `${orbPos.x}px`, top: `${orbPos.y}px` }}
          title="Drag or tap Floating Cyan Orb"
          className="fixed z-40 flex h-12 w-12 cursor-grab items-center justify-center rounded-full border-2 border-cyan-300/80 bg-gradient-to-br from-cyan-500/80 to-violet-700/80 text-white shadow-[0_0_24px_rgba(6,182,212,0.55)] active:cursor-grabbing"
        >
          <Mic className="h-5 w-5" />
        </button>
      )}

      {/* Global Voice Keyboard Trigger ("Mic diye likho") when voiceKeyboardOn is ON */}
      {state.toggles.voiceKeyboardOn && !liveVoiceOpen && (
        <button
          type="button"
          onClick={handleGlobalVoiceKeyboard}
          className={`fixed bottom-24 left-4 z-30 flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md lg:bottom-6 ${
            kbListening
              ? 'border-cyan-300 bg-cyan-500 text-slate-950'
              : 'border-violet-400/45 bg-slate-900/90 text-violet-200 hover:bg-slate-800'
          }`}
        >
          <Keyboard className="h-4 w-4" />
          <span>{kbListening ? 'Sunche Boss...' : 'Mic diye likho'}</span>
        </button>
      )}

      {/* Wake Word Quick Simulation Trigger (when Hey Ruqaiya diye Dak or Wake Word is ON) */}
      {(state.toggles.wakeWordOn || state.alwaysOnVoice?.heyRuqaiyaWakeOn) && !liveVoiceOpen && (
        <button
          type="button"
          onClick={() => void handleWakeWordTrigger()}
          className="fixed right-4 bottom-24 z-30 flex min-h-[44px] items-center gap-2 rounded-xl border border-cyan-400/35 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-cyan-200 shadow-lg backdrop-blur-md hover:bg-slate-800 lg:bottom-6"
        >
          <Volume2 className="h-4 w-4 text-cyan-400" />
          <span className="whitespace-nowrap">Say &ldquo;Hey {state.assistant.name}&rdquo;</span>
        </button>
      )}

      {/* Google 4-Color Voice Search Sheet */}
      {voiceSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl border border-white/10 bg-[#12101c] p-6 text-white shadow-2xl sm:rounded-3xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10">
                  <GoogleFourColorMicIcon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold">
                    {state.assistant.name} Voice Search
                  </h3>
                  <p className="text-xs text-slate-400">
                    Speak Bangla, Hinglish or English · {state.assistant.language}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVoiceSheetOpen(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close voice sheet"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 4-color animated audio-reactive bars */}
            <div className="my-6 flex h-16 items-center justify-center gap-2">
              {['#4285F4', '#EA4335', '#FBBC05', '#34A853', '#4285F4', '#EA4335', '#FBBC05', '#34A853'].map(
                (color, idx) => {
                  const waveAmp =
                    isSoundActive || heardSpeechActive || isTtsSpeaking
                      ? Math.round((Math.sin(waveTick * 1.4 + idx * 1.1) + 1) * 14) + 18
                      : Math.round((Math.sin(waveTick * 0.7 + idx * 1.2) + 1) * 4) + 14;
                  return (
                    <span
                      key={idx}
                      style={{
                        backgroundColor: color,
                        height: !isMicEnabledByUser ? '12px' : `${waveAmp}px`,
                      }}
                      className="w-2 rounded-full transition-all duration-150"
                    />
                  );
                }
              )}
            </div>

            {micPausedReason && (
              <div className="mb-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-slate-300">
                <span>{micPausedReason}</span>
                <button
                  type="button"
                  onClick={handleOrbToggle}
                  className="ml-3 shrink-0 font-semibold text-cyan-300 hover:underline"
                >
                  Tap to listen
                </button>
              </div>
            )}

            <form onSubmit={handleManualVoiceSubmit} className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Listening... or type your voice command"
                  className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-black/40 px-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!transcript.trim() || isThinking}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    setVoiceSheetOpen(false);
                    setLiveVoiceOpen(true);
                  }}
                  className="text-cyan-400 hover:underline"
                >
                  Switch to Full-Screen Live Voice
                </button>
                <button
                  type="button"
                  onClick={() => toggleAppSwitch('micOn', 'Mic')}
                  className="text-slate-300 hover:text-white"
                >
                  Mic: {state.toggles.micOn ? 'ON' : 'OFF'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Live Voice Mode */}
      {liveVoiceOpen && (() => {
        const visualState = isMicOff
          ? 'off'
          : isUserMuted
          ? 'mute'
          : isTtsSpeaking
          ? 'speaking'
          : 'listening';

        const statusLabel =
          visualState === 'off'
            ? 'Mic OFF - Tap to Talk'
            : visualState === 'mute'
            ? 'Mic Mute - Tap to Unmute'
            : visualState === 'speaking'
            ? `${state.assistant.name} Bolche...`
            : heardSpeechActive || isThinking
            ? 'Sunlam Boss... Bujhtesi...'
            : 'Suntechhi Boss... Bolo';

        const statusColorClass =
          visualState === 'off'
            ? 'text-slate-400'
            : visualState === 'mute'
            ? 'text-rose-400'
            : visualState === 'speaking'
            ? 'text-pink-300'
            : 'text-cyan-300';

        const barColorClass =
          visualState === 'off'
            ? 'bg-slate-500'
            : visualState === 'mute'
            ? 'bg-rose-500'
            : visualState === 'speaking'
            ? 'bg-pink-400'
            : 'bg-gradient-to-t from-emerald-400 to-cyan-300';

        const waveMultipliers = [0.65, 0.9, 1.15, 0.85, 0.6];

        return (
          <div
            className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#04030a] p-6 text-white"
            style={{
              backgroundImage: [
                'radial-gradient(1.5px 1.5px at 14% 22%, rgba(255,255,255,0.75), transparent)',
                'radial-gradient(1px 1px at 32% 14%, rgba(255,255,255,0.6), transparent)',
                'radial-gradient(1.5px 1.5px at 56% 18%, rgba(165,243,252,0.85), transparent)',
                'radial-gradient(1px 1px at 78% 28%, rgba(255,255,255,0.65), transparent)',
                'radial-gradient(1.5px 1.5px at 86% 62%, rgba(216,180,254,0.8), transparent)',
                'radial-gradient(1px 1px at 22% 76%, rgba(255,255,255,0.6), transparent)',
                'radial-gradient(1.5px 1.5px at 66% 84%, rgba(255,255,255,0.7), transparent)',
                'radial-gradient(circle at 20% 25%, rgba(6,182,212,0.16), transparent 42%)',
                'radial-gradient(circle at 80% 75%, rgba(139,92,246,0.18), transparent 48%)',
              ].join(', '),
            }}
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-lg font-semibold">
                  {state.assistant.name} Live
                </p>
                <p className="text-xs text-cyan-300">
                  {visualState === 'listening'
                    ? 'Ruqaiya is listening...'
                    : visualState === 'speaking'
                    ? `${state.assistant.name} is speaking...`
                    : `${state.assistant.name} paused · ${state.assistant.personality}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLiveVoiceOpen(false);
                  if (!state.toggles.floatingOrbOn) {
                    toggleAppSwitch('floatingOrbOn', 'Floating Orb');
                  }
                  notify('Minimized to Floating Orb Boss!');
                }}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <Minimize2 className="h-4 w-4" />
                <span>Minimize</span>
              </button>
            </div>

            {/* Center Orb + 5 Live Wave Bars + Status & Live Transcript */}
            <div className="flex flex-col items-center gap-5 text-center">
              <RuqaiyaOrb
                styleName={state.home.orbStyle}
                mode={
                  visualState === 'off' || visualState === 'mute'
                    ? 'idle'
                    : visualState === 'speaking' || isThinking
                    ? 'speaking'
                    : orbMode
                }
                size="lg"
                reduceMotion={state.home.reduceMotion}
                onClick={handleOrbToggle}
                label={statusLabel}
              />

              {/* 5 Wave Bars: subtle movement when quiet, tall when loud */}
              <div className="flex h-12 items-center justify-center gap-2" aria-hidden="true">
                {waveMultipliers.map((mult, idx) => {
                  const gentleIdleNudge = Math.round((Math.sin(waveTick * 0.8 + idx * 1.3) + 1) * 2.5);
                  const activeSpeechPulse = Math.round(
                    (Math.sin(waveTick * 1.5 + idx * 1.1) + 1) * 14 * mult
                  );
                  const speakingPulse = Math.round((Math.sin(waveTick * 1.4 + idx * 1.1) + 1) * 7);
                  const activeBoost =
                    visualState === 'off' || visualState === 'mute'
                      ? 0
                      : visualState === 'speaking'
                      ? 14 + speakingPulse
                      : isSoundActive || heardSpeechActive
                      ? 12 + activeSpeechPulse
                      : gentleIdleNudge;
                  const barHeight =
                    visualState === 'off' || visualState === 'mute'
                      ? 8
                      : Math.max(10, Math.round(10 * mult + activeBoost));
                  return (
                    <span
                      key={idx}
                      style={{ height: `${barHeight}px` }}
                      className={`w-2 rounded-full transition-all duration-150 ${barColorClass}`}
                    />
                  );
                })}
              </div>

              <div className="max-w-md space-y-1.5">
                <p className={`font-display text-xl font-semibold ${statusColorClass}`}>
                  {statusLabel}
                </p>
                <p className="text-sm text-slate-400">
                  {transcript ? `Tumi bolla: ${transcript}` : 'Tumi bolla: ...'}
                </p>
              </div>

              <form onSubmit={handleManualVoiceSubmit} className="flex w-full max-w-md gap-2">
                <input
                  type="text"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Or type to speak right here..."
                  className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-white/5 px-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!transcript.trim() || isThinking}
                  className="flex min-h-[44px] items-center justify-center rounded-xl bg-cyan-500 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* Bottom Controls */}
            <div className="flex items-center justify-center gap-3 pb-2">
              <button
                type="button"
                onClick={handleOrbToggle}
                className={`flex min-h-[48px] items-center gap-2 rounded-2xl border px-5 text-sm font-medium transition-colors ${
                  visualState === 'mute'
                    ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                    : visualState === 'off'
                    ? 'border-slate-500/40 bg-slate-800/60 text-slate-200'
                    : 'border-white/15 bg-white/10 text-white hover:bg-white/15'
                }`}
              >
                {visualState === 'mute' || visualState === 'off' ? (
                  <MicOff className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
                <span>
                  {visualState === 'off'
                    ? 'Mic ON'
                    : visualState === 'mute'
                    ? 'Unmute'
                    : 'Mute'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsUserMuted(false);
                  setMicEnabledByUser(false);
                }}
                className="flex min-h-[48px] items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                <span>Mic OFF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsUserMuted(false);
                  setLiveVoiceOpen(false);
                  setMicEnabledByUser(false, true);
                  notify('Mic OFF holo');
                }}
                className="flex min-h-[48px] items-center gap-2 rounded-2xl bg-rose-600 px-5 text-sm font-semibold text-white hover:bg-rose-500"
              >
                <PhoneOff className="h-4 w-4" />
                <span>End</span>
              </button>
            </div>
          </div>
        );
      })()}
    </>
  );
};
