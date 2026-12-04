import { TEN_VOICES } from '../data/presets';
import type { ElevenLabsConfig } from '../types/ruqaiya';

type TtsListener = (speaking: boolean) => void;
const ttsListeners = new Set<TtsListener>();

export function subscribeTtsState(listener: TtsListener): () => void {
  ttsListeners.add(listener);
  return () => {
    ttsListeners.delete(listener);
  };
}

function emitTtsState(speaking: boolean) {
  ttsListeners.forEach((fn) => {
    try {
      fn(speaking);
    } catch {
      // ignore listener error
    }
  });
}

let globalElevenLabsConfig: ElevenLabsConfig = {
  enabled: false,
  apiKey: '',
  voiceId: '21m00Tcm4TlvDq8ikWAM',
  stability: 0.5,
  similarityBoost: 0.75,
  style: 0.0,
};

let globalTtsNoticeHandler: ((msg: string, type?: 'info' | 'success' | 'warning') => void) | null = null;

export function setGlobalElevenLabsConfig(cfg: ElevenLabsConfig) {
  globalElevenLabsConfig = cfg;
}

export function setGlobalTtsNoticeHandler(
  handler: ((msg: string, type?: 'info' | 'success' | 'warning') => void) | null
) {
  globalTtsNoticeHandler = handler;
}

/**
 * Strips all emojis, variation selectors, ZWJ, markdown symbols, and 3+ dots
 * before TTS speaks. Chat text remains untouched with emojis intact.
 */
export function cleanTextForTTS(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[\u2600-\u27BF\u2300-\u23FF\u2B00-\u2BFF\u200D\uFE00-\uFE0F\u20E3]/g, '')
    .replace(/[*#_~`|<>[\]]/g, '')
    .replace(/\.{3,}/g, '.')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits long text (>500 chars) into natural chunks so ElevenLabs is never sent oversized payloads.
 */
export function splitTextIntoChunks(text: string, maxLen = 500): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLen) return [trimmed];

  const chunks: string[] = [];
  let remaining = trimmed;
  while (remaining.length > maxLen) {
    let splitAt = remaining.lastIndexOf('. ', maxLen);
    if (splitAt < maxLen * 0.4) {
      splitAt = remaining.lastIndexOf(' ', maxLen);
    }
    if (splitAt <= 0) {
      splitAt = maxLen;
    } else {
      splitAt += 1;
    }
    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks.filter(Boolean);
}

let activePlaybackGen = 0;
let activeAbortController: AbortController | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeBlobUrl: string | null = null;

function stopActiveElevenLabsPlayback() {
  activePlaybackGen += 1;
  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // ignore
    }
    activeAbortController = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.src = '';
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeBlobUrl) {
    try {
      URL.revokeObjectURL(activeBlobUrl);
    } catch {
      // ignore
    }
    activeBlobUrl = null;
  }
}

function speakWithSystemTts(
  cleanText: string,
  options: {
    voiceId: number;
    speedMultiplier?: number;
    volume?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    emitTtsState(false);
    options.onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    if (!cleanText) {
      emitTtsState(false);
      options.onEnd?.();
      return;
    }

    const preset = TEN_VOICES.find((v) => v.id === options.voiceId) || TEN_VOICES[0];
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = preset.lang;
    utterance.pitch = preset.pitch;
    utterance.rate = Math.min(2, Math.max(0.5, preset.rate * (options.speedMultiplier || 1)));
    utterance.volume = options.volume ?? 0.8;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(preset.lang.toLowerCase())) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('bn')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));

    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      emitTtsState(false);
      options.onEnd?.();
    };

    utterance.onstart = () => {
      emitTtsState(true);
      options.onStart?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    emitTtsState(true);
    options.onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    emitTtsState(false);
    options.onEnd?.();
  }
}

async function playElevenLabsChunks(
  chunks: string[],
  cfg: ElevenLabsConfig,
  volume: number,
  gen: number,
  options: {
    voiceId: number;
    speedMultiplier?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
) {
  const controller = new AbortController();
  activeAbortController = controller;

  try {
    emitTtsState(true);
    options.onStart?.();

    for (const chunk of chunks) {
      if (gen !== activePlaybackGen) return;

      const voiceId = cfg.voiceId.trim() || '21m00Tcm4TlvDq8ikWAM';
      let res = await fetch('/api/ruqaiya/elevenlabs-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          text: chunk,
          apiKey: cfg.apiKey.trim(),
          voiceId,
          stability: cfg.stability,
          similarityBoost: cfg.similarityBoost,
          style: cfg.style,
        }),
      }).catch(() => null);

      const contentType = res?.headers.get('content-type') || '';
      if (!res || (!res.ok && res.status === 404) || contentType.includes('text/html')) {
        res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'xi-api-key': cfg.apiKey.trim(),
            Accept: 'audio/mpeg',
          },
          signal: controller.signal,
          body: JSON.stringify({
            text: chunk,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: cfg.stability ?? 0.5,
              similarity_boost: cfg.similarityBoost ?? 0.75,
              style: cfg.style ?? 0.0,
            },
          }),
        });
      }

      if (gen !== activePlaybackGen) return;

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { errorType?: string };
        if (errJson.errorType === 'invalid_key') {
          const warnText = 'Boss API Key ta vul mone hocche - Abar check koro!';
          globalTtsNoticeHandler?.(warnText, 'warning');
          speakWithSystemTts(`${warnText} ${chunks.join(' ')}`, {
            voiceId: options.voiceId,
            speedMultiplier: options.speedMultiplier,
            volume,
            onEnd: options.onEnd,
          });
          return;
        }
        if (errJson.errorType === 'quota_exceeded') {
          const quotaText = 'Boss amar voice quota sesh - Ami ager voice e boltasi!';
          globalTtsNoticeHandler?.(quotaText, 'warning');
          speakWithSystemTts(`${quotaText} ${chunks.join(' ')}`, {
            voiceId: options.voiceId,
            speedMultiplier: options.speedMultiplier,
            volume,
            onEnd: options.onEnd,
          });
          return;
        }
        throw new Error('ElevenLabs error');
      }

      const blob = await res.blob();
      if (gen !== activePlaybackGen) return;

      const blobUrl = URL.createObjectURL(blob);
      activeBlobUrl = blobUrl;

      await new Promise<void>((resolve, reject) => {
        if (gen !== activePlaybackGen) {
          URL.revokeObjectURL(blobUrl);
          resolve();
          return;
        }
        const el = document.createElement('audio');
        activeAudioEl = el;
        el.src = blobUrl;
        el.volume = Math.min(1, Math.max(0, volume));
        // Normal 1.0x speed for crisp Bangla + Hinglish speech
        el.playbackRate = 1.0;

        const cleanup = () => {
          el.onended = null;
          el.onerror = null;
          if (activeAudioEl === el) activeAudioEl = null;
          if (activeBlobUrl === blobUrl) activeBlobUrl = null;
          try {
            URL.revokeObjectURL(blobUrl);
          } catch {
            // ignore
          }
        };

        el.onended = () => {
          cleanup();
          resolve();
        };
        el.onerror = () => {
          cleanup();
          reject(new Error('Audio playback failed'));
        };

        void el.play().catch((err) => {
          cleanup();
          reject(err);
        });
      });
    }

    if (gen === activePlaybackGen) {
      emitTtsState(false);
      options.onEnd?.();
    }
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError' || gen !== activePlaybackGen) {
      return;
    }
    // Safe fallback to System TTS — never crashes
    speakWithSystemTts(chunks.join(' '), {
      voiceId: options.voiceId,
      speedMultiplier: options.speedMultiplier,
      volume,
      onEnd: options.onEnd,
    });
  } finally {
    if (activeAbortController === controller) {
      activeAbortController = null;
    }
  }
}

export function speakWithRuqaiyaVoice(
  text: string,
  options: {
    voiceId: number;
    speedMultiplier?: number;
    volume?: number;
    enabled?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  }
) {
  stopActiveElevenLabsPlayback();

  if (!options.enabled) {
    emitTtsState(false);
    options.onEnd?.();
    return;
  }

  const cleanText = cleanTextForTTS(text);
  if (!cleanText) {
    emitTtsState(false);
    options.onEnd?.();
    return;
  }

  const elCfg = globalElevenLabsConfig;
  if (elCfg.enabled && elCfg.apiKey.trim()) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    const chunks = splitTextIntoChunks(cleanText, 500);
    const gen = activePlaybackGen;
    void playElevenLabsChunks(chunks, elCfg, options.volume ?? 0.85, gen, options);
    return;
  }

  speakWithSystemTts(cleanText, options);
}

/**
 * Cleans Boss's voice/chat transcript before sending to Gemini:
 * strips emojis, markdown symbols (* # _ ~ ` | < > [ ]), and collapses extra whitespace.
 */
export function cleanBossVoiceInput(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[\u2600-\u27BF\u2300-\u23FF\u2B00-\u2BFF\u200D\uFE00-\uFE0F\u20E3]/g, '')
    .replace(/[*#_~`|<>[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onstart?: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onsoundend?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onspeechend?: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

interface SpeechRecognitionResultEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

export function createBrowserSpeechRecognizer(
  lang: string,
  overrideLocale?: 'bn-BD' | 'en-IN'
): SpeechRecognitionInstance | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;
  const instance = new Ctor();
  // bn-BD first for Bangla + Hinglish mix, fallback to en-IN if needed
  instance.lang = overrideLocale || (lang === 'English' ? 'en-IN' : 'bn-BD');
  instance.continuous = true;
  instance.interimResults = true;
  instance.maxAlternatives = 1;
  return instance;
}
