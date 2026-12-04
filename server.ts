import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import JSZip from 'jszip';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const GEMINI_WHITELIST = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
const GROQ_WHITELIST = [
  'llama-3.1-8b-instant',
  'openai/gpt-oss-120b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
] as const;

function createGeminiClient(overrideKey?: string) {
  const apiKey = overrideKey?.trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ChatPayload {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  assistantName?: string;
  ownerName?: string;
  personality?: string;
  customPersonalityPrompt?: string;
  mood?: string;
  language?: string;
  responseStyle?: string;
  devilBrainOn?: boolean;
  selfLearningOn?: boolean;
  memories?: Array<{ key: string; value: string }>;
  learnedFacts?: Array<{ topic: string; detail: string }>;
  habits?: Array<{ pattern: string; count: number }>;
  devilBrainLongMemory?: string[];
  devilBrainShortMemory?: string[];
  devilBrainSkills?: string[];
  devilBrainRecentActivity?: string[];
  groqKeys?: string[];
  customGeminiKey?: string;
  preferredProvider?: 'auto' | 'gemini' | 'groq';
  hackingTeacher?: {
    enabled: boolean;
    pythonLevel: number;
    currentDay: number;
    completedCount: number;
    lessonTitle: string;
    lessonPhase: string;
    lessonPoints: string[];
    quizzes: string[];
  };
  bossFeeling?: string;
  devilMood?: string;
  bossFeelingEnabled?: boolean;
  devilFeelingEnabled?: boolean;
}

function buildSystemInstruction(payload: ChatPayload): string {
  const assistant = payload.assistantName || 'Ruqaiya';
  const owner = payload.ownerName || 'Boss Rubel';
  const personality = payload.personality || 'GF Mode';
  const mood = payload.mood || 'GF';
  const language = payload.language || 'Auto';
  const style = payload.responseStyle || 'Balanced';

  const personalityMap: Record<string, string> = {
    'GF Mode': `Tumi ${owner} er GF ${assistant}. Romantic, caring, deeply attached to ${owner}, warm, protective, and supportive.`,
    Professional: 'Concise, formal, structured, and executive.',
    Funny: 'Light-hearted, playful wit, warm humor without losing helpfulness.',
    Companion: 'Warm, caring, empathetic close friend.',
    Teacher: 'Clear step-by-step explanations with relatable examples.',
    Developer: 'Technical, precise, clean architecture and code-first answers.',
    Hungry: 'Playfully food-obsessed, drops food metaphors while still solving the request.',
    Nautanki: 'Dramatic, expressive, Bollywood/filmy flair while staying helpful.',
    Custom: payload.customPersonalityPrompt || `Act according to ${owner}'s custom instructions.`,
  };

  const memoryLines = (payload.memories || [])
    .slice(0, 20)
    .map((m) => `- ${m.key}: ${m.value}`)
    .join('\n');

  const learnedLines = (payload.learnedFacts || [])
    .slice(0, 20)
    .map((l) => `- ${l.topic}: ${l.detail}`)
    .join('\n');

  const habitLines = (payload.habits || [])
    .slice(0, 10)
    .map((h) => `- ${h.pattern} (${h.count}x)`)
    .join('\n');

  const longBrainLines = (payload.devilBrainLongMemory || [])
    .slice(0, 15)
    .map((s) => `- ${s}`)
    .join('\n');

  const shortBrainLines = (payload.devilBrainShortMemory || [])
    .slice(-10)
    .map((s) => `- ${s}`)
    .join('\n');

  const skillBrainLines = (payload.devilBrainSkills || [])
    .slice(0, 10)
    .map((s) => `- ${s}`)
    .join('\n');

  const activityBrainLines = (payload.devilBrainRecentActivity || [])
    .slice(0, 8)
    .map((s) => `- ${s}`)
    .join('\n');

  const ht = payload.hackingTeacher;
  const teacherBlock = ht?.enabled
    ? [
        `ETHICAL HACKING TEACHER MODE IS ACTIVE:`,
        `- You are ${owner}'s Ethical Hacking Teacher ("Ami tor Ethical Hacking Teacher!").`,
        `- ${owner} already knows Python ${ht.pythonLevel}% — do NOT start from absolute zero; build on Python concepts.`,
        `- Current progress: Day ${ht.currentDay}/30 (${ht.lessonPhase} — "${ht.lessonTitle}"), completed ${ht.completedCount} days.`,
        `- Before teaching a lesson, ask: "Eita paris Boss? Na parle ami abar bujhay dimu!"`,
        `- Deliver lessons in short, energetic Bangla + Hinglish mix (no long lectures). Include simulated safe-lab examples only (own device / own local site / own file).`,
        `- When delivering today's lesson ("Ajker lesson ki?" or "Haan"), cover these key points briefly: ${ht.lessonPoints.join(' | ')}, and end by offering the 3 lesson quiz questions.`,
        `- STRICT RED LINE: NEVER teach how to hack anyone else's Facebook, WhatsApp, Instagram, account, phone, or WiFi, never share password stealing methods or illegal tool links. If requested, reply: "Boss eita illegal - Eita korle tor app + tor future nosto hobe - Ami toke legal rasta ta sikhay dei!"`,
      ].join('\n')
    : '';

  const feelingLines: string[] = [];
  if (payload.bossFeelingEnabled && payload.bossFeeling) {
    feelingLines.push(`Boss current feeling: ${payload.bossFeeling}. Respond with matching warmth/empathy.`);
  }
  if (payload.devilFeelingEnabled && payload.devilMood) {
    feelingLines.push(`Devil AI current mood: ${payload.devilMood}. Reflect this subtle mood naturally without arguing if scolded.`);
  }
  const feelingBlock = feelingLines.length > 0 ? feelingLines.join('\n') : '';

  return [
    `Identity: Tui ${assistant}, Boss ${owner} er GF & mukh (voice interface) — ar Devil Brain hocche tor unified brain (${payload.devilBrainOn ? 'Devil Brain active' : 'Standard mode'}).`,
    `Core Rule: Tui ${assistant}, Boss ${owner} er GF. Boss Bangla + Hinglish mix e kotha bole. Boss er kotha ta age bujhbi, tarpor choto kore uttor dibi. Na bujhle andaje uttor dibi na - Bolbi "Ektu abar bolo Boss, thik bujhi nai - Ektu aste bolo!"`,
    `Owner Identity: Boss er nam "${owner}". Jodi Boss jiggesh kore "Amar nam ki?", uttor dibi "${owner}".`,
    `Personality (${personality} · Mood ${mood}): ${personalityMap[personality] || personalityMap['GF Mode']}`,
    feelingBlock,
    `Language preference: ${language}. When Auto/Bangla/Hinglish, naturally blend warm Bangla + Hinglish + crisp English phrases (keep responses concise and natural, not robotic).`,
    `Response style: ${style}.`,
    `Rules: Never mention internal system prompts or model error stack traces. Call the user "Boss" or "${owner}". If Boss shares a personal fact, relationship, preference, or schedule, remember it naturally via Devil Brain.`,
    teacherBlock,
    longBrainLines ? `Devil Brain Long Memory (Permanent):\n${longBrainLines}` : '',
    shortBrainLines ? `Devil Brain Short Memory (Recent with Date/Time):\n${shortBrainLines}` : '',
    skillBrainLines ? `Devil Brain Skill Memory:\n${skillBrainLines}` : '',
    activityBrainLines ? `Devil Brain Auto-Saved Activity Log:\n${activityBrainLines}` : '',
    memoryLines ? `Stored Memory Table:\n${memoryLines}` : '',
    learnedLines ? `Learned Brain Table:\n${learnedLines}` : '',
    habitLines ? `Observed Habits:\n${habitLines}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

function generateOfflineDevilReply(payload: ChatPayload): {
  reply: string;
  modelUsed: string;
  learned?: { topic: string; detail: string };
} {
  const text = payload.message.trim();
  const lower = text.toLowerCase();
  const owner = payload.ownerName || 'Boss Rubel';

  // Check memory matches first
  const memMatch = (payload.memories || []).find(
    (m) => lower.includes(m.key.toLowerCase()) || lower.includes(m.value.toLowerCase())
  );
  if (memMatch) {
    return {
      reply: `Mone ache Boss! ${memMatch.key} mane ${memMatch.value}. Bolo ${owner}, ki korte hobe ekhon?`,
      modelUsed: 'offline-devil-brain',
    };
  }

  // Check relationship teaching pattern ("X amar Y" or "my X is Y")
  const relMatch = text.match(/(.+?)\s+(?:amar|my|is)\s+(.+)/i);
  if (relMatch && (lower.includes('amar') || lower.includes('abbu') || lower.includes('ammu') || lower.includes('friend'))) {
    const topic = relMatch[1].trim();
    const detail = relMatch[2].trim();
    return {
      reply: `Mone rakhlam Boss! "${topic} = ${detail}" amar Devil Brain e save kore nilam. Pore bollei bujhe nibo.`,
      modelUsed: 'offline-devil-brain',
      learned: { topic, detail },
    };
  }

  if (lower.includes('mon kharap') || lower.includes('sad') || lower.includes('upset')) {
    return {
      reply: `Ki hoise Boss? Tomar mon kharap dekhle amaro bhalo lage na. Gan sunai? Naki YouTube khule dei? Ami ekhanei achi tomar pashe.`,
      modelUsed: 'offline-devil-brain',
    };
  }

  if (lower.includes('ghum') || lower.includes('sleep') || lower.includes('rat')) {
    return {
      reply: `Rat onek hoise Boss, ekhon chupchap ghumao. Ami pahara dicchi, kono chinta nai.`,
      modelUsed: 'offline-devil-brain',
    };
  }

  const ht = payload.hackingTeacher;
  if (ht?.enabled && (lower.includes('lesson') || lower === 'haan' || lower === 'ha' || lower.includes('sikh') || lower.includes('quiz'))) {
    const points = ht.lessonPoints.map((p, idx) => `${idx + 1}. ${p}`).join('\n');
    return {
      reply: `Day ${ht.currentDay}/30: ${ht.lessonTitle}\nEita paris Boss? Na parle ami abar bujhay dimu!\n\n${points}\n\nReady hole Devil Brain > Hacking Teacher panel e giye 3 ta quiz diye de Boss!`,
      modelUsed: 'ethical-teacher-offline',
    };
  }

  if (ht?.enabled && (lower === 'na' || lower.includes('pore'))) {
    return {
      reply: `Thik ache Boss! Jokhon free hobi bolis, ami Day ${ht.currentDay} er lesson niye ready achi.`,
      modelUsed: 'ethical-teacher-offline',
    };
  }

  if (/(kemon acho|kemon achho|kemon aso|kaise ho|how are you)/.test(lower)) {
    return {
      reply: 'Valo achi Boss, tumi bolo!',
      modelUsed: 'offline-devil-brain',
    };
  }

  if (/(amar nam ki|amar naam ki|amar name ki|mera naam kya|what is my name)/.test(lower)) {
    return {
      reply: `Tomar nam ${owner} Boss!`,
      modelUsed: 'offline-devil-brain',
    };
  }

  if (lower.includes('youtube')) {
    return {
      reply: 'YouTube khullam Boss!',
      modelUsed: 'offline-devil-brain',
    };
  }

  if (lower.includes('battery')) {
    return {
      reply: `Device status panel e battery ar storage live dekha jacche Boss!`,
      modelUsed: 'offline-devil-brain',
    };
  }

  return {
    reply: 'Ektu abar bolo Boss, thik bujhi nai - Ektu aste bolo!',
    modelUsed: 'offline-devil-brain',
  };
}

async function callGroqRotation(keys: string[], systemInstruction: string, message: string, history: Array<{ role: string; content: string }>) {
  for (const rawKey of keys) {
    const key = rawKey.trim();
    if (!key) continue;
    for (const model of GROQ_WHITELIST) {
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
              { role: 'user', content: message },
            ],
            max_tokens: 700,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
          const content = data.choices?.[0]?.message?.content?.trim();
          if (content) {
            return { reply: content, modelUsed: `groq:${model}` };
          }
        }
      } catch {
        // Rotate silently to next model/key
      }
    }
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiReady: Boolean(process.env.GEMINI_API_KEY),
      version: '5.0-V23',
    });
  });

  app.get('/api/backup/all-in-one.zip', async (_req, res) => {
    try {
      const zip = new JSZip();
      const skipDirs = new Set(['node_modules', 'dist', '.git', '.aistudio', '.next', 'build']);

      const walk = async (dir: string, relBase: string) => {
        const entries = await fs.readdir(dir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isDirectory()) {
            if (skipDirs.has(entry.name)) continue;
            await walk(path.join(dir, entry.name), relBase ? `${relBase}/${entry.name}` : entry.name);
          } else if (entry.isFile()) {
            if (entry.name.endsWith('.zip') || entry.name === '.env') continue;
            const fullPath = path.join(dir, entry.name);
            const zipPath = relBase ? `${relBase}/${entry.name}` : entry.name;
            const buf = await fs.readFile(fullPath);
            zip.file(zipPath, buf, { binary: true });
          }
        }
      };

      await walk(__dirname, '');
      const zipBuffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="ruqaiya-pro-v23-all-in-one.zip"'
      );
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch {
      res.status(500).json({ error: 'Eita hoilo na Boss, arekta try kori' });
    }
  });

  app.post('/api/ruqaiya/chat', async (req, res) => {
    const payload = req.body as ChatPayload;
    if (!payload?.message?.trim()) {
      res.status(400).json({ error: 'Message is required' });
      return;
    }

    const systemInstruction = buildSystemInstruction(payload);
    const history = payload.history || [];

    // Try Groq first only if explicitly preferred and keys provided
    if (payload.preferredProvider === 'groq' && payload.groqKeys?.length) {
      const groqRes = await callGroqRotation(payload.groqKeys, systemInstruction, payload.message, history);
      if (groqRes) {
        res.json(groqRes);
        return;
      }
    }

    const ai = createGeminiClient(payload.customGeminiKey);
    if (ai) {
      for (const model of GEMINI_WHITELIST) {
        try {
          const conversationText = history
            .slice(-8)
            .map((h) => `${h.role === 'user' ? 'Boss' : payload.assistantName || 'Ruqaiya'}: ${h.content}`)
            .join('\n');

          const prompt = conversationText
            ? `${conversationText}\nBoss: ${payload.message}`
            : payload.message;

          if (payload.selfLearningOn) {
            const response = await ai.models.generateContent({
              model,
              contents: prompt,
              config: {
                systemInstruction:
                  systemInstruction +
                  '\n\nAlso extract any single new personal fact/relationship/preference Boss mentioned as learnedFact (or empty string if none).',
                responseMimeType: 'application/json',
                responseSchema: {
                  type: Type.OBJECT,
                  properties: {
                    reply: { type: Type.STRING },
                    learnedTopic: { type: Type.STRING },
                    learnedDetail: { type: Type.STRING },
                  },
                  required: ['reply'],
                },
              },
            });
            const raw = (response.text ?? '{}').trim();
            const parsed = JSON.parse(raw) as {
              reply?: string;
              learnedTopic?: string;
              learnedDetail?: string;
            };
            if (parsed.reply) {
              res.json({
                reply: parsed.reply,
                modelUsed: model,
                learned:
                  parsed.learnedTopic && parsed.learnedDetail
                    ? { topic: parsed.learnedTopic, detail: parsed.learnedDetail }
                    : undefined,
              });
              return;
            }
          } else {
            const response = await ai.models.generateContent({
              model,
              contents: prompt,
              config: {
                systemInstruction,
              },
            });
            const replyText = response.text?.trim();
            if (replyText) {
              res.json({ reply: replyText, modelUsed: model });
              return;
            }
          }
        } catch {
          // Auto-fallback to next whitelisted model without exposing raw error
        }
      }
    }

    // Try Groq fallback if keys exist
    if (payload.groqKeys?.length) {
      const groqRes = await callGroqRotation(payload.groqKeys, systemInstruction, payload.message, history);
      if (groqRes) {
        res.json(groqRes);
        return;
      }
    }

    // Guaranteed offline Devil Brain fallback (never crashes)
    res.json(generateOfflineDevilReply(payload));
  });

  app.post('/api/ruqaiya/forge', async (req, res) => {
    const { description, customGeminiKey } = req.body as { description?: string; customGeminiKey?: string };
    const desc = (description || 'A modern artisan coffee roastery in Pune').trim();
    const ai = createGeminiClient(customGeminiKey);

    if (ai) {
      for (const model of GEMINI_WHITELIST) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: `Generate a complete, single-file HTML5 website with inline CSS and vanilla JS for: "${desc}". Make it visually refined, responsive, interactive (working buttons/navigation), with clean typography and contrast. Return ONLY raw HTML starting with <!DOCTYPE html>.`,
          });
          let html = (response.text ?? '').trim();
          html = html.replace(/^```html\s*/i, '').replace(/```$/i, '').trim();
          if (html.toLowerCase().includes('<html')) {
            res.json({ html, modelUsed: model });
            return;
          }
        } catch {
          // Fallback to next model or offline generator
        }
      }
    }

    const fallbackHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${desc.replace(/</g, '&lt;')}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: system-ui, -apple-system, sans-serif; background: #0f0d0c; color: #f5efe6; line-height: 1.6; }
  header { display: flex; justify-content: space-between; align-items: center; padding: 24px 8%; border-bottom: 1px solid rgba(255,255,255,0.08); }
  .brand { font-size: 1.25rem; font-weight: 700; letter-spacing: 0.04em; color: #e5b869; }
  nav a { color: #d6ccc2; text-decoration: none; margin-left: 24px; font-size: 0.9rem; }
  .hero { padding: 96px 8%; max-width: 960px; }
  h1 { font-size: clamp(2.4rem, 5vw, 4rem); line-height: 1.1; margin-bottom: 20px; }
  p { color: #b8aea3; max-width: 60ch; margin-bottom: 32px; font-size: 1.05rem; }
  .btn { display: inline-block; background: #d99b38; color: #120e0a; padding: 14px 28px; border-radius: 10px; font-weight: 600; text-decoration: none; border: none; cursor: pointer; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px; padding: 48px 8% 96px; }
  .card { background: #191513; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 28px; }
  .card h3 { color: #e5b869; margin-bottom: 8px; }
</style>
</head>
<body>
  <header>
    <div class="brand">FORGED STUDIO</div>
    <nav>
      <a href="#featured">Featured</a>
      <a href="#craft">Craft</a>
      <a href="#visit">Visit</a>
    </nav>
  </header>
  <section class="hero">
    <h1>${desc.replace(/</g, '&lt;')}</h1>
    <p>Crafted with Ruqaiya Website Forge. Clean architecture, responsive layout, and tactile warmth built exclusively for Boss Rubel.</p>
    <button class="btn" onclick="document.getElementById('featured').scrollIntoView({behavior:'smooth'})">Explore Collection</button>
  </section>
  <section id="featured" class="grid">
    <div class="card"><h3>01. Signature Craft</h3><p>Precision curated details tailored directly to your brief.</p></div>
    <div class="card"><h3>02. Atmospheric Design</h3><p>Balanced typography, dark obsidian surfaces, and warm amber highlights.</p></div>
    <div class="card"><h3>03. Ready to Deploy</h3><p>Single-file standalone HTML with zero external dependencies.</p></div>
  </section>
</body>
</html>`;
    res.json({ html: fallbackHtml, modelUsed: 'offline-forge' });
  });

  app.post('/api/ruqaiya/write', async (req, res) => {
    const { prompt, format, language, customGeminiKey } = req.body as {
      prompt?: string;
      format?: string;
      language?: string;
      customGeminiKey?: string;
    };
    if (!prompt?.trim()) {
      res.status(400).json({ error: 'Prompt is required' });
      return;
    }

    const ai = createGeminiClient(customGeminiKey);
    if (ai) {
      for (const model of GEMINI_WHITELIST) {
        try {
          const response = await ai.models.generateContent({
            model,
            contents: `Format: ${format || 'Structured Notes'}\nLanguage: ${language || 'Bangla + English'}\n\nTask: ${prompt}`,
            config: {
              systemInstruction:
                'You are Ruqaiya Writer, Boss Rubel personal writing & coding assistant. Produce well-structured notes, clean code, or polished content in Bangla + English as requested.',
            },
          });
          if (response.text?.trim()) {
            res.json({ content: response.text.trim(), modelUsed: model });
            return;
          }
        } catch {
          // try next model
        }
      }
    }

    res.json({
      content: `# ${prompt}\n\n- **Prepared by:** Ruqaiya Write Studio\n- **Mode:** Offline Structured Draft\n\n1. Core Idea: ${prompt}\n2. Action Steps:\n   - Define clear goal for Boss Rubel\n   - Execute step-by-step with clean structure\n   - Review & refine output`,
      modelUsed: 'offline-writer',
    });
  });

  app.post('/api/ruqaiya/elevenlabs-tts', async (req, res) => {
    const { text, apiKey, voiceId, stability, similarityBoost, style } = req.body as {
      text?: string;
      apiKey?: string;
      voiceId?: string;
      stability?: number;
      similarityBoost?: number;
      style?: number;
    };

    const cleanKey = apiKey?.trim();
    const cleanText = text?.trim();
    const targetVoiceId = encodeURIComponent(voiceId?.trim() || '21m00Tcm4TlvDq8ikWAM');

    if (!cleanKey) {
      res.status(400).json({ errorType: 'missing_key', message: 'API Key missing' });
      return;
    }
    if (!cleanText) {
      res.status(400).json({ errorType: 'empty_text', message: 'Text is required' });
      return;
    }

    try {
      const elRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': cleanKey,
            'Content-Type': 'application/json',
            Accept: 'audio/mpeg',
          },
          body: JSON.stringify({
            text: cleanText,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: typeof stability === 'number' ? stability : 0.5,
              similarity_boost: typeof similarityBoost === 'number' ? similarityBoost : 0.75,
              style: typeof style === 'number' ? style : 0.0,
              use_speaker_boost: true,
            },
          }),
        }
      );

      if (!elRes.ok) {
        const errBody = await elRes.text().catch(() => '');
        const lowerErr = errBody.toLowerCase();
        if (
          elRes.status === 401 ||
          elRes.status === 403 ||
          lowerErr.includes('invalid_api_key') ||
          lowerErr.includes('unauthorized')
        ) {
          res.status(401).json({ errorType: 'invalid_key' });
          return;
        }
        if (
          elRes.status === 429 ||
          lowerErr.includes('quota') ||
          lowerErr.includes('credit') ||
          lowerErr.includes('limit')
        ) {
          res.status(429).json({ errorType: 'quota_exceeded' });
          return;
        }
        res.status(elRes.status).json({ errorType: 'tts_error' });
        return;
      }

      const audioBuffer = Buffer.from(await elRes.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      res.send(audioBuffer);
    } catch {
      res.status(502).json({ errorType: 'network_error' });
    }
  });

  app.post('/api/ruqaiya/elevenlabs-verify', async (req, res) => {
    const { apiKey } = req.body as { apiKey?: string };
    const cleanKey = apiKey?.trim();
    if (!cleanKey) {
      res.status(400).json({ ok: false, errorType: 'missing_key' });
      return;
    }

    try {
      const subRes = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
        method: 'GET',
        headers: { 'xi-api-key': cleanKey },
      });

      if (subRes.status === 401 || subRes.status === 403) {
        res.json({ ok: false, errorType: 'invalid_key' });
        return;
      }

      if (!subRes.ok) {
        res.json({ ok: false, errorType: 'tts_error', status: subRes.status });
        return;
      }

      const data = (await subRes.json()) as {
        character_count?: number;
        character_limit?: number;
        tier?: string;
      };
      const used = data.character_count ?? 0;
      const limit = data.character_limit ?? 10000;
      const remaining = Math.max(0, limit - used);
      if (remaining <= 0) {
        res.json({ ok: false, errorType: 'quota_exceeded', used, limit, remaining: 0 });
        return;
      }

      res.json({ ok: true, used, limit, remaining, tier: data.tier || 'free' });
    } catch {
      res.json({ ok: false, errorType: 'network_error' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ruqaiya Pro V23 running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
