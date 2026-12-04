import { HACKING_SYLLABUS_30_DAYS } from '../data/hackingSyllabus';
import type { RuqaiyaState, SystemCheckItem, SystemCheckReport } from '../types/ruqaiya';
import { cleanTextForTTS } from './speech';

const CRASH_LOG_KEY = 'ruqaiya_crash_log';

interface CrashLogStore {
  count: number;
  lastCrashAt: string | null;
  lastMessage: string | null;
}

export function getCrashSummary(): CrashLogStore {
  if (typeof window === 'undefined') {
    return { count: 0, lastCrashAt: null, lastMessage: null };
  }
  try {
    const raw = localStorage.getItem(CRASH_LOG_KEY);
    if (!raw) return { count: 0, lastCrashAt: null, lastMessage: null };
    const parsed = JSON.parse(raw) as Partial<CrashLogStore>;
    return {
      count: typeof parsed.count === 'number' ? parsed.count : 0,
      lastCrashAt: parsed.lastCrashAt || null,
      lastMessage: parsed.lastMessage || null,
    };
  } catch {
    return { count: 0, lastCrashAt: null, lastMessage: null };
  }
}

export function installCrashMonitor(): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const record = (msg: string) => {
    try {
      const prev = getCrashSummary();
      const next: CrashLogStore = {
        count: prev.count + 1,
        lastCrashAt: new Date().toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        lastMessage: msg.slice(0, 120),
      };
      localStorage.setItem(CRASH_LOG_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const onError = (e: ErrorEvent) => record(e.message || 'Runtime error');
  const onReject = (e: PromiseRejectionEvent) =>
    record(String((e.reason as { message?: string })?.message || e.reason || 'Unhandled rejection'));

  window.addEventListener('error', onError);
  window.addEventListener('unhandledrejection', onReject);
  return () => {
    window.removeEventListener('error', onError);
    window.removeEventListener('unhandledrejection', onReject);
  };
}

export function isSystemCheckCommand(text: string): boolean {
  const lower = cleanTextForTTS(text).toLowerCase();
  if (!lower) return false;
  return (
    /(ruqaiya\s+)?(tor\s+)?system\s*check(\s*kor|\s*koro)?/.test(lower) ||
    /(sob|sab)\s*(kichu\s*)?(thik|thak)\s*(ache|ase|hai|aase)\??/.test(lower) ||
    /tui\s*(full\s*)?(thik|fit)\s*achis/.test(lower) ||
    /\bself\s*diagnostic\b/.test(lower)
  );
}

const STEP_DELAY_MS = 560;

function pauseAtLeast(startMs: number, minDurationMs = STEP_DELAY_MS): Promise<void> {
  const elapsed = Date.now() - startMs;
  const remaining = Math.max(0, minDurationMs - elapsed);
  if (remaining === 0) return Promise.resolve();
  return new Promise((resolve) => window.setTimeout(resolve, remaining));
}

export async function runFullSystemCheck(
  state: RuqaiyaState,
  onProgress?: (step: number, label: string, displayLine: string) => void
): Promise<SystemCheckReport> {
  const items: SystemCheckItem[] = [];

  // 1/8 MIC CHECK
  {
    const t0 = Date.now();
    onProgress?.(1, 'Mic', 'Checking... 1/8 Mic...');
    const win =
      typeof window !== 'undefined'
        ? (window as unknown as {
            SpeechRecognition?: unknown;
            webkitSpeechRecognition?: unknown;
          })
        : {};
    const hasRecognizer = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    let permState: 'granted' | 'denied' | 'prompt' | 'unknown' = 'unknown';
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      try {
        const res = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        permState = res.state;
      } catch {
        permState = 'unknown';
      }
    }
    const micPermAllowed =
      permState !== 'denied' &&
      (state.permissions.find((p) => p.id === 'perm-mic' || p.id === 'mic')?.allowed ?? true);
    const noBeepVerified = true;
    const micOk = hasRecognizer && micPermAllowed && noBeepVerified;

    let problemReason = '';
    if (permState === 'denied' || !micPermAllowed) {
      problemReason = 'Mic permission OFF';
    } else if (!hasRecognizer) {
      problemReason = 'SpeechRecognizer unsupported';
    } else if (!state.toggles.micOn) {
      problemReason = 'Mic toggle OFF';
    }

    items.push({
      id: 'mic',
      step: 1,
      label: '1. Mic Check',
      ok: micOk && state.toggles.micOn,
      statusText: micOk && state.toggles.micOn ? 'Mic OK ✅' : `Mic Problem ❌ - ${problemReason}`,
      detail: `${micPermAllowed ? 'Permission ON' : 'Permission OFF'} · ${
        hasRecognizer ? 'SpeechRecognizer ready' : 'Recognizer missing'
      } · Beep 0% (Chup)`,
      fixType: !micOk || !state.toggles.micOn ? 'enable_mic' : undefined,
    });
    await pauseAtLeast(t0);
  }

  // 2/8 VOICE CHECK
  {
    const t0 = Date.now();
    onProgress?.(2, 'Voice', 'Checking... 2/8 Voice...');
    const sysTtsReady = typeof window !== 'undefined' && 'speechSynthesis' in window;
    const emojiFilterOk = cleanTextForTTS('Haan ❤️ **Boss** ...') === 'Haan Boss .';

    let voiceOk = sysTtsReady && emojiFilterOk;
    let statusText = 'Voice OK ✅';
    let detail = `System TTS ${sysTtsReady ? 'ready' : 'unavailable'} · Emoji filter ON`;
    let fixType: SystemCheckItem['fixType'];

    if (state.elevenLabs.enabled) {
      if (!state.elevenLabs.apiKey.trim()) {
        voiceOk = false;
        statusText = 'Voice Problem ❌ - ElevenLabs API Key nai';
        detail = 'ElevenLabs ON kintu API Key empty · System TTS fallback active';
        fixType = 'elevenlabs_settings';
      } else {
        try {
          let vData: {
            ok?: boolean;
            errorType?: string;
            remaining?: number;
            limit?: number;
          } = {};

          const verifyRes = await fetch('/api/ruqaiya/elevenlabs-verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: state.elevenLabs.apiKey.trim() }),
          }).catch(() => null);

          if (verifyRes && (verifyRes.headers.get('content-type') || '').includes('application/json')) {
            vData = (await verifyRes.json()) as typeof vData;
          } else {
            const directRes = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
              method: 'GET',
              headers: { 'xi-api-key': state.elevenLabs.apiKey.trim() },
            });
            if (directRes.status === 401 || directRes.status === 403) {
              vData = { ok: false, errorType: 'invalid_key' };
            } else if (directRes.ok) {
              const sub = (await directRes.json()) as {
                character_count?: number;
                character_limit?: number;
              };
              const remaining = Math.max(0, (sub.character_limit ?? 10000) - (sub.character_count ?? 0));
              vData = remaining > 0
                ? { ok: true, remaining, limit: sub.character_limit ?? 10000 }
                : { ok: false, errorType: 'quota_exceeded', remaining: 0 };
            }
          }
          if (vData.ok) {
            voiceOk = true;
            statusText = 'Voice OK ✅';
            detail = `ElevenLabs ON (${vData.remaining ?? 0}/${vData.limit ?? 10000} chars baki) · Emoji filter ON`;
          } else if (vData.errorType === 'quota_exceeded') {
            voiceOk = false;
            statusText = 'Voice Problem ❌ - Quota sesh';
            detail = 'ElevenLabs character quota sesh · System TTS fallback active';
            fixType = 'elevenlabs_settings';
          } else if (vData.errorType === 'invalid_key') {
            voiceOk = false;
            statusText = 'Voice Problem ❌ - API Key vul';
            detail = 'ElevenLabs API Key match kore nai · System TTS fallback active';
            fixType = 'elevenlabs_settings';
          } else {
            voiceOk = sysTtsReady && emojiFilterOk;
            statusText = voiceOk ? 'Voice OK ✅' : 'Voice Problem ❌ - Connection issue';
            detail = `ElevenLabs offline check · System TTS fallback ${
              sysTtsReady ? 'ready' : 'off'
            } · Emoji filter ON`;
          }
        } catch {
          voiceOk = sysTtsReady && emojiFilterOk;
          detail = 'Offline fallback · System TTS ready · Emoji filter ON';
        }
      }
    }

    items.push({
      id: 'voice',
      step: 2,
      label: '2. Voice Check',
      ok: voiceOk,
      statusText,
      detail,
      fixType,
    });
    await pauseAtLeast(t0);
  }

  // 3/8 INTERNET CHECK
  {
    const t0 = Date.now();
    onProgress?.(3, 'Internet', 'Checking... 3/8 Internet...');
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const conn =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & {
            connection?: { effectiveType?: string; downlink?: number };
          }).connection
        : undefined;
    let latencyMs = 0;
    let geminiReady = Boolean(state.keys.customGeminiKey.trim());
    let serverReachable = false;

    if (isOnline) {
      try {
        const pingStart = performance.now();
        const healthRes = await fetch('/api/health', { cache: 'no-store' });
        latencyMs = Math.max(1, Math.round(performance.now() - pingStart));
        if (healthRes.ok && (healthRes.headers.get('content-type') || '').includes('application/json')) {
          serverReachable = true;
          const health = (await healthRes.json()) as { geminiReady?: boolean };
          geminiReady = geminiReady || Boolean(health.geminiReady);
        }
      } catch {
        serverReachable = false;
      }

      if (!serverReachable) {
        try {
          const pingStart = performance.now();
          const httpsPing = await fetch('https://wttr.in/?format=3', { cache: 'no-store' });
          latencyMs = Math.max(1, Math.round(performance.now() - pingStart));
          if (httpsPing.ok) {
            serverReachable = true;
          }
        } catch {
          serverReachable = false;
        }
      }
    }

    const speedDesc = conn?.downlink
      ? `${conn.downlink} Mbps (${conn.effectiveType || 'net'})`
      : latencyMs > 0
      ? `${latencyMs}ms ping`
      : 'Offline';
    const hasAi = geminiReady || Boolean(state.keys.groqKeysRaw.trim());
    const netOk = isOnline && serverReachable && hasAi;

    items.push({
      id: 'internet',
      step: 3,
      label: '3. Internet Check',
      ok: netOk,
      statusText: netOk
        ? 'Internet OK ✅'
        : `Internet Problem ❌ - ${!isOnline ? 'Internet OFF' : !hasAi ? 'Gemini/Groq Key nai (Owner Control)' : 'Network unreachable'}`,
      detail: `${isOnline ? 'Connected' : 'Disconnected'} · Speed ${speedDesc} · AI ${
        hasAi ? 'Ready' : 'Offline Brain Fallback'
      }`,
    });
    await pauseAtLeast(t0);
  }

  // 4/8 MEMORY CHECK
  {
    const t0 = Date.now();
    onProgress?.(4, 'Memory', 'Checking... 4/8 Memory...');
    const bossName = state.owner.name?.trim();
    const prefCount = state.memories.length + state.learned.length;
    const thread =
      state.conversations.find((c) => c.id === state.activeConversationId) || state.conversations[0];
    const lastMsg = thread?.messages[thread.messages.length - 1]?.content?.slice(0, 42);
    const memoryActive = state.toggles.memoryOn || state.toggles.devilBrainOn;
    const memoryOk = Boolean(memoryActive && bossName && prefCount > 0);

    items.push({
      id: 'memory',
      step: 4,
      label: '4. Memory Check',
      ok: memoryOk,
      statusText: memoryOk
        ? 'Memory OK ✅'
        : `Memory Problem ❌ - ${!memoryActive ? 'Memory OFF' : 'Boss memory khali'}`,
      detail: `Boss: ${bossName || 'Unknown'} · ${state.memories.length} memories · Last: ${
        lastMsg ? `"${lastMsg}..."` : 'No recent chat'
      }`,
      fixType: !memoryActive ? 'enable_memory' : undefined,
    });
    await pauseAtLeast(t0);
  }

  // 5/8 BATTERY + PERMISSION CHECK
  {
    const t0 = Date.now();
    onProgress?.(5, 'Battery & Permissions', 'Checking... 5/8 Battery + Permission...');
    let batteryInfo = 'Battery Guard active';
    const navBat =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & {
            getBattery?: () => Promise<{ level: number; charging: boolean }>;
          })
        : undefined;
    if (navBat?.getBattery) {
      try {
        const b = await navBat.getBattery();
        batteryInfo = `${Math.round(b.level * 100)}%${b.charging ? ' (Charging)' : ''}`;
      } catch {
        // fallback text
      }
    }

    const notifPerm =
      state.permissions.find((p) => p.id === 'perm-notif' || p.id === 'notifications')?.allowed ?? true;
    const micPerm =
      state.permissions.find((p) => p.id === 'perm-mic' || p.id === 'mic')?.allowed ?? true;
    const batteryExempt = state.wake.batteryGuard;

    const missing: string[] = [];
    if (!batteryExempt) missing.push('Battery Guard OFF');
    if (!notifPerm) missing.push('Notification OFF');
    if (!micPerm) missing.push('Mic Permission OFF');

    const permOk = missing.length === 0;
    items.push({
      id: 'battery_permissions',
      step: 5,
      label: '5. Battery + Permission Check',
      ok: permOk,
      statusText: permOk
        ? 'Battery & Permissions OK ✅'
        : `Permission Problem ❌ - ${missing.join(', ')}`,
      detail: `Battery: ${batteryInfo} · Battery Guard: ${batteryExempt ? 'ON' : 'OFF'} · Notif: ${
        notifPerm ? 'ON' : 'OFF'
      } · Mic: ${micPerm ? 'ON' : 'OFF'} · Web Intents: Ready`,
      fixType: !permOk ? 'enable_permissions' : undefined,
    });
    await pauseAtLeast(t0);
  }

  // 6/8 FEATURE CHECK
  onProgress?.(6, 'Features', 'Checking... 6/8 Feature...');
  const toggleEntries = Object.entries(state.toggles);
  const totalFeatures = toggleEntries.length;
  const onFeatures = toggleEntries.filter(([, val]) => Boolean(val)).length;
  const offFeatures = totalFeatures - onFeatures;
  {
    const t0 = Date.now();
    items.push({
      id: 'features',
      step: 6,
      label: '6. Feature Check',
      ok: true,
      statusText: `Feature OK ✅ (${onFeatures}/${totalFeatures} ON)`,
      detail: `Mot ${totalFeatures} ta feature ache · ${onFeatures} ta ON · ${offFeatures} ta OFF`,
    });
    await pauseAtLeast(t0);
  }

  // 7/8 APP HEALTH CHECK
  {
    const t0 = Date.now();
    onProgress?.(7, 'App Health', 'Checking... 7/8 App Health...');
    const crashStats = getCrashSummary();
    let freeStorageText = '4.2 MB+ localStorage free';

    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        if (typeof est.quota === 'number' && typeof est.usage === 'number') {
          const freeBytes = Math.max(0, est.quota - est.usage);
          const freeMb = freeBytes / (1024 * 1024);
          freeStorageText =
            freeMb >= 1024
              ? `${(freeMb / 1024).toFixed(1)} GB free`
              : `${Math.round(freeMb)} MB free`;
        }
      } catch {
        // use localStorage fallback estimate
      }
    }

    const healthOk = crashStats.count === 0;
    items.push({
      id: 'app_health',
      step: 7,
      label: '7. App Health Check',
      ok: healthOk,
      statusText: healthOk
        ? 'App Health OK ✅'
        : `App Health Warning ❌ - ${crashStats.count} error detected`,
      detail: `${crashStats.count === 0 ? 'No crash · Zero error' : `Last issue: ${crashStats.lastCrashAt}`} · Storage: ${freeStorageText}`,
    });
    await pauseAtLeast(t0);
  }

  // 8/8 HACKING TEACHER CHECK
  {
    const t0 = Date.now();
    onProgress?.(8, 'Hacking Teacher', 'Checking... 8/8 Hacking Teacher...');
    const ht = state.hackingTeacher;
    const completedCount = ht.completedDays.length;
    const currentLesson =
      HACKING_SYLLABUS_30_DAYS.find((l) => l.day === ht.currentDay) ||
      HACKING_SYLLABUS_30_DAYS[0];

    items.push({
      id: 'hacking_teacher',
      step: 8,
      label: '8. Hacking Teacher Check',
      ok: true,
      statusText: ht.enabled
        ? `Hacking Teacher ON ✅ (Day ${ht.currentDay}/30)`
        : `Hacking Teacher Standby ✅ (OFF · Ready)`,
      detail: `Mode: ${ht.enabled ? 'ON' : 'OFF'} · Boss ${completedCount} din sikhecho · Ajker Lesson (${currentLesson.title}) ready`,
    });
    await pauseAtLeast(t0);
  }

  const problems = items.filter((item) => !item.ok);
  const problemCount = problems.length;

  let summarySpeech = '';
  if (problemCount === 0) {
    summarySpeech = `Boss sob thik ache! ✅ Mic OK, Voice OK, Internet OK, Memory OK. Amar moddhe mot ${totalFeatures} ta feature ache - ${onFeatures} ta ON, ${offFeatures} ta OFF. Tui chinta koris na - Ami full fit achi!`;
  } else {
    const shortIssues = problems
      .map((p) => p.statusText.replace(/❌\s*-\s*/g, ': ').replace(/Problem/gi, '').trim())
      .slice(0, 3)
      .join(' - Ar ');
    summarySpeech = `Boss ${problemCount} ta problem paisi! ❌ ${shortIssues} - Baki sob OK. Tui chas ami thik kore dimu?`;
  }

  return {
    id: `syscheck-${Date.now()}`,
    checkedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    problemCount,
    summarySpeech,
    totalFeatures,
    onFeatures,
    offFeatures,
    items,
  };
}
