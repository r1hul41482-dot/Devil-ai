export const CLIENT_GEMINI_WHITELIST = [
  'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-flash',
] as const;

export const CLIENT_GROQ_WHITELIST = [
  'llama-3.1-8b-instant',
  'openai/gpt-oss-120b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
] as const;

export function isStaticCapacitorWebView(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  return proto === 'capacitor:' || proto === 'file:' || proto === 'ionic:';
}

export function openExternalIntent(url: string, label: string): { opened: boolean; url: string; label: string } {
  if (typeof window === 'undefined' || !url) {
    return { opened: false, url, label };
  }
  try {
    if (url.startsWith('tel:') || url.startsWith('mailto:')) {
      const a = document.createElement('a');
      a.href = url;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return { opened: true, url, label };
    }
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) {
      return { opened: true, url, label };
    }
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { opened: true, url, label };
  } catch {
    return { opened: false, url, label };
  }
}

export interface WeatherSnapshot {
  city: string;
  tempC: string;
  condition: string;
  feelsLikeC?: string;
  humidity?: string;
  summaryText: string;
}

export async function fetchRealWeather(city = 'Delhi'): Promise<WeatherSnapshot> {
  const cleanCity = city.trim() || 'Delhi';
  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(cleanCity)}?format=j1`);
    if (res.ok) {
      const data = (await res.json()) as {
        current_condition?: Array<{
          temp_C?: string;
          FeelsLikeC?: string;
          humidity?: string;
          weatherDesc?: Array<{ value?: string }>;
        }>;
      };
      const cur = data.current_condition?.[0];
      if (cur) {
        const tempC = cur.temp_C || '28';
        const feelsLikeC = cur.FeelsLikeC || tempC;
        const humidity = cur.humidity || '55';
        const condition = cur.weatherDesc?.[0]?.value || 'Clear';
        return {
          city: cleanCity,
          tempC,
          feelsLikeC,
          humidity,
          condition,
          summaryText: `${cleanCity} er weather ekhon ${tempC}°C (${condition}), feels like ${feelsLikeC}°C ar humidity ${humidity}% Boss!`,
        };
      }
    }
  } catch {
    // Fallback to plain format=3 or friendly fallback
  }

  try {
    const resText = await fetch(`https://wttr.in/${encodeURIComponent(cleanCity)}?format=3`);
    if (resText.ok) {
      const line = (await resText.text()).trim();
      if (line) {
        return {
          city: cleanCity,
          tempC: '--',
          condition: line,
          summaryText: `Weather update Boss: ${line}`,
        };
      }
    }
  } catch {
    // offline fallback
  }

  return {
    city: cleanCity,
    tempC: '--',
    condition: 'Unavailable',
    summaryText: 'Eita hoilo na Boss, arekta try kori — live weather ekhon fetch hoy nai.',
  };
}

export function buildLocalWebsiteHtml(description: string): string {
  const safeDesc = description.replace(/</g, '&lt;').trim() || 'Modern Portfolio Website';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeDesc}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, sans-serif; background: #0c0916; color: #f4f1fb; line-height: 1.6; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 22px 7%; border-bottom: 1px solid rgba(255,255,255,0.1); }
  .brand { font-size: 1.15rem; font-weight: 700; letter-spacing: 0.04em; color: #fbbf24; }
  nav a { color: #cbd5e1; text-decoration: none; margin-left: 20px; font-size: 0.9rem; }
  .hero { padding: 80px 7% 56px; max-width: 960px; }
  h1 { font-size: clamp(2.1rem, 5vw, 3.8rem); line-height: 1.1; margin-bottom: 18px; }
  p { color: #a7a3b8; max-width: 60ch; margin-bottom: 28px; font-size: 1.02rem; }
  .btn { display: inline-block; background: linear-gradient(135deg, #8b5cf6, #f59e0b); color: #fff; padding: 14px 28px; border-radius: 12px; font-weight: 600; border: none; cursor: pointer; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 20px; padding: 28px 7% 80px; }
  .card { background: #161226; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 24px; }
  .card h3 { color: #fbbf24; margin-bottom: 8px; }
</style>
</head>
<body>
  <header>
    <div class="brand">RUQAIYA FORGE</div>
    <nav>
      <a href="#work">Features</a>
      <a href="#story">About</a>
    </nav>
  </header>
  <section class="hero">
    <h1>${safeDesc}</h1>
    <p>Forged cleanly for Boss Rubel. Single-file HTML5 + CSS + Vanilla JS that runs offline inside Capacitor WebView or desktop browser.</p>
    <button class="btn" onclick="document.getElementById('work').scrollIntoView({behavior:'smooth'})">Explore Now</button>
  </section>
  <section id="work" class="grid">
    <div class="card"><h3>01. Responsive Layout</h3><p>Mobile-first grid tuned for 390px phones and desktop monitors.</p></div>
    <div class="card"><h3>02. Zero Dependencies</h3><p>Pure inline styling and scripts ready to save or share instantly.</p></div>
    <div class="card"><h3>03. Boss Control</h3><p>Built by Ruqaiya Pro V23 Website Forge Studio.</p></div>
  </section>
</body>
</html>`;
}

export function buildLocalWriteDraft(prompt: string, format: string, language: string): string {
  const cleanPrompt = prompt.trim();
  if (/code|script|python|js|html/i.test(format) || /code|python|script/i.test(cleanPrompt)) {
    return `# ${cleanPrompt}\n# Format: ${format} (${language})\n\ndef run_boss_task():\n    print("Assalamu alaikum Boss Rubel! Task ready: ${cleanPrompt.replace(/"/g, "'")}")\n\nif __name__ == "__main__":\n    run_boss_task()`;
  }
  return `# ${cleanPrompt}\n\nFormat: ${format} | Language: ${language}\n\n1. Main Point: ${cleanPrompt}\n2. Key Steps for Boss Rubel:\n   - Suru koro clean plan diye\n   - Proti step test koro aste aste\n   - Complete hole Devil Brain e save koro`;
}

async function tryGroqDirect(
  groqKeys: string[],
  systemInstruction: string,
  userMessage: string,
  history: Array<{ role: string; content: string }>,
  onFailover?: (msg: string) => void
): Promise<{ reply: string; modelUsed: string } | null> {
  for (const rawKey of groqKeys) {
    const key = rawKey.trim();
    if (!key) continue;
    for (let idx = 0; idx < CLIENT_GROQ_WHITELIST.length; idx++) {
      const model = CLIENT_GROQ_WHITELIST[idx];
      if (idx > 0) onFailover?.('Model auto thik korlam');
      try {
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${key}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemInstruction },
              ...history.slice(-8).map((h) => ({ role: h.role, content: h.content })),
              { role: 'user', content: userMessage },
            ],
            max_tokens: 650,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = data.choices?.[0]?.message?.content?.trim();
          if (text) return { reply: text, modelUsed: `groq:${model}` };
        }
      } catch {
        // rotate silently
      }
    }
  }
  return null;
}

async function tryGeminiRestDirect(
  apiKey: string,
  systemInstruction: string,
  userMessage: string,
  onFailover?: (msg: string) => void
): Promise<{ reply: string; modelUsed: string } | null> {
  const key = apiKey.trim();
  if (!key) return null;
  for (let idx = 0; idx < CLIENT_GEMINI_WHITELIST.length; idx++) {
    const model = CLIENT_GEMINI_WHITELIST[idx];
    if (idx > 0) onFailover?.('Model auto thik korlam');
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) return { reply: text, modelUsed: model };
      }
    } catch {
      // failover silently
    }
  }
  return null;
}

export async function callChatWithCapacitorFallback(
  payload: Record<string, unknown>,
  onFailover?: (msg: string) => void
): Promise<{
  reply: string;
  modelUsed: string;
  learned?: { topic: string; detail: string };
}> {
  if (!isStaticCapacitorWebView()) {
    try {
      const res = await fetch('/api/ruqaiya/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = (await res.json()) as {
            reply?: string;
            modelUsed?: string;
            learned?: { topic: string; detail: string };
          };
          if (data.reply) {
            return {
              reply: data.reply,
              modelUsed: data.modelUsed || 'server-gemini',
              learned: data.learned,
            };
          }
        }
      }
    } catch {
      // Running inside static Capacitor WebView APK without Node server
    }
  }

  const msg = String(payload.message || '');
  const assistant = String(payload.assistantName || 'Ruqaiya');
  const owner = String(payload.ownerName || 'Rubel');
  const sysPrompt = `Tui ${assistant}, Boss ${owner} er GF & AI companion. Bangla + Hinglish mix e choto, caring uttor de.`;
  const history = Array.isArray(payload.history)
    ? (payload.history as Array<{ role: string; content: string }>)
    : [];
  const groqKeys = Array.isArray(payload.groqKeys) ? (payload.groqKeys as string[]) : [];
  const customGeminiKey = String(payload.customGeminiKey || '');
  const preferred = String(payload.preferredProvider || 'auto');

  if (preferred === 'groq' && groqKeys.length > 0) {
    const groqHit = await tryGroqDirect(groqKeys, sysPrompt, msg, history, onFailover);
    if (groqHit) return groqHit;
  }

  if (customGeminiKey) {
    const gemHit = await tryGeminiRestDirect(customGeminiKey, sysPrompt, msg, onFailover);
    if (gemHit) return gemHit;
  }

  if (groqKeys.length > 0) {
    const groqHit = await tryGroqDirect(groqKeys, sysPrompt, msg, history, onFailover);
    if (groqHit) return groqHit;
  }

  return {
    reply: `Haan ${owner} Boss, ami ekhanei achi! Bolo ki help lagbe — offline Devil Brain active ache.`,
    modelUsed: 'offline-devil-brain',
  };
}

export async function callForgeWithCapacitorFallback(
  description: string,
  customGeminiKey?: string
): Promise<{ html: string; modelUsed: string }> {
  if (!isStaticCapacitorWebView()) {
    try {
      const res = await fetch('/api/ruqaiya/forge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, customGeminiKey }),
      });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as { html?: string; modelUsed?: string };
        if (data.html) {
          return { html: data.html, modelUsed: data.modelUsed || 'server-forge' };
        }
      }
    } catch {
      // static WebView fallback
    }
  }

  if (customGeminiKey?.trim()) {
    const gem = await tryGeminiRestDirect(
      customGeminiKey,
      'Return ONLY raw HTML5 starting with <!DOCTYPE html> with inline CSS and vanilla JS.',
      `Create a complete responsive single-file HTML5 website for: ${description}`
    );
    if (gem?.reply) {
      const cleaned = gem.reply.replace(/^```html\s*/i, '').replace(/```$/i, '').trim();
      if (cleaned.toLowerCase().includes('<html')) {
        return { html: cleaned, modelUsed: gem.modelUsed };
      }
    }
  }

  return {
    html: buildLocalWebsiteHtml(description),
    modelUsed: 'offline-forge',
  };
}

export async function callWriteWithCapacitorFallback(
  prompt: string,
  format: string,
  language: string,
  customGeminiKey?: string
): Promise<{ content: string; modelUsed: string }> {
  if (!isStaticCapacitorWebView()) {
    try {
      const res = await fetch('/api/ruqaiya/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, format, language, customGeminiKey }),
      });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as { content?: string; modelUsed?: string };
        if (data.content) {
          return { content: data.content, modelUsed: data.modelUsed || 'server-write' };
        }
      }
    } catch {
      // static WebView fallback
    }
  }

  if (customGeminiKey?.trim()) {
    const gem = await tryGeminiRestDirect(
      customGeminiKey,
      `You are Ruqaiya Writer for Boss Rubel. Write ${format} in ${language}.`,
      prompt
    );
    if (gem?.reply) {
      return { content: gem.reply, modelUsed: gem.modelUsed };
    }
  }

  return {
    content: buildLocalWriteDraft(prompt, format, language),
    modelUsed: 'offline-writer',
  };
}
