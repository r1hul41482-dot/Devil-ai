export interface KeyDetectionResult {
  provider: 'Gemini' | 'Groq' | 'Grok' | 'OpenAI' | 'Unknown';
  autoModel: string;
  toastText: string;
}

export function detectKeyPrefix(raw: string): KeyDetectionResult {
  const key = raw.trim();
  if (!key) {
    return {
      provider: 'Unknown',
      autoModel: 'gemini-4-hydrogen',
      toastText: 'Built-in Server Engine active (No API key needed)',
    };
  }
  if (key.startsWith('AIza')) {
    return {
      provider: 'Gemini',
      autoModel: 'gemini-2.0-flash',
      toastText: 'Detected: Gemini er Key! Failover: gemini-2.0-flash -> 2.5-flash -> 2.0-flash-lite -> 1.5-flash',
    };
  }
  if (key.startsWith('gsk_')) {
    return {
      provider: 'Groq',
      autoModel: 'llama-3.1-8b-instant',
      toastText: 'Detected: Groq er Key! Failover: llama-3.1-8b-instant -> gpt-oss-120b -> llama-4-scout-17b',
    };
  }
  if (key.startsWith('xai-')) {
    return {
      provider: 'Grok',
      autoModel: 'grok-2-latest',
      toastText: 'Detected: Grok er Key!',
    };
  }
  if (key.startsWith('sk-')) {
    return {
      provider: 'OpenAI',
      autoModel: 'gpt-4o-mini',
      toastText: 'Detected: OpenAI er Key!',
    };
  }
  return {
    provider: 'Unknown',
    autoModel: 'gemini-4-hydrogen',
    toastText: 'Custom token saved Boss!',
  };
}
