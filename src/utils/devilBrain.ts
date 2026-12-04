import type {
  BossFeeling,
  BrainActivityEntry,
  DailyDigestEntry,
  DevilBrainCore,
  DevilMood,
  FeelingEngineState,
  LongMemoryEntry,
  RuqaiyaState,
  ShortMemoryEntry,
  SkillMemoryEntry,
} from '../types/ruqaiya';
import { HACKING_SYLLABUS_30_DAYS } from '../data/hackingSyllabus';
import { cleanTextForTTS } from './speech';

export function getTodayDateKey(d = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayDateKey(d = new Date()): string {
  const prev = new Date(d);
  prev.setDate(prev.getDate() - 1);
  return getTodayDateKey(prev);
}

export function formatTimeLabel(d = new Date()): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function detectBossFeeling(text: string): BossFeeling {
  const lower = cleanTextForTTS(text).toLowerCase().trim();
  if (!lower) return 'Normal';

  if (/(tui amar|ami toke valobashi|bhalobashi|miss kori|jaan|sona|love you|ador kori)/.test(lower)) {
    return 'Care';
  }
  if (/(ami parbo|ami korbo|ami jitbo|boss mode|dekhe nibo|i can do|i will do)/.test(lower)) {
    return 'Boss Mode';
  }
  if (/(dhur+|baal+|bara+|faltu|rag|angry|gussa|mejaj|birokto|chup|shit)/.test(lower)) {
    return 'Rag';
  }
  if (/(hobe to\??|parbo to\??|tension|chinta|bhoy|voy|nervous|ki hobe)/.test(lower)) {
    return 'Tension';
  }
  if (
    /(valo lagtase na|bhalo lagtase na|valo lagche na|bhalo lagche na|mon kharap|sad|upset|kanna|dukkho|depress)/.test(
      lower
    )
  ) {
    return 'Mon Kharap';
  }
  if (/(boring|ghumer pay|ghum pay|klanto|tired|sleepy|bore lag)/.test(lower)) {
    return 'Boring';
  }
  if (
    /(hahaha|hehe|haha|moja lagtase|maja lagtase|maza|khusi|happy|awesome|great|yay|shabash|super)/.test(
      lower
    )
  ) {
    return 'Khusi';
  }
  if (/(^|\s)(keno|kivabe|kemne|tarpor|how|why)\b/.test(lower) || lower.endsWith('?')) {
    return 'Curious';
  }
  return 'Normal';
}

export function mapBossFeelingToShortMood(
  feeling: BossFeeling
): 'Khusi' | 'Mon kharap' | 'Rag' | 'Normal' {
  if (feeling === 'Mon Kharap' || feeling === 'Tension' || feeling === 'Boring') {
    return 'Mon kharap';
  }
  if (feeling === 'Rag') return 'Rag';
  if (feeling === 'Khusi' || feeling === 'Care' || feeling === 'Boss Mode') return 'Khusi';
  return 'Normal';
}

export function formatShortMemoryFeelingLabel(
  timeLabel: string,
  feeling: BossFeeling
): string {
  if (feeling === 'Normal') return '';
  return `${timeLabel} - Boss ${feeling}`;
}

export function isBossPraise(text: string): boolean {
  const lower = cleanTextForTTS(text).toLowerCase();
  return /(thik bolsos|valo laglo|bhalo laglo|tui khub valo|tui sera|good job|shabash|darun|lovely|best ai|thanks|thank you)/.test(
    lower
  );
}

export function isBossScolding(text: string): boolean {
  const lower = cleanTextForTTS(text).toLowerCase();
  return /(tui vul|tui bhul|boka|gadha|useless|kisu paris na|paros na|stupid|idiot)/.test(
    lower
  );
}

export function getCalendarDaysBetween(
  prevDateKey: string,
  currentDateKey: string,
  lastInteractionAt: number,
  nowMs: number
): number {
  if (prevDateKey && currentDateKey && prevDateKey !== currentDateKey) {
    const [py, pm, pd] = prevDateKey.split('-').map(Number);
    const [cy, cm, cd] = currentDateKey.split('-').map(Number);
    if (py && pm && pd && cy && cm && cd) {
      const prevUtc = Date.UTC(py, pm - 1, pd);
      const currUtc = Date.UTC(cy, cm - 1, cd);
      const diff = Math.round((currUtc - prevUtc) / (24 * 60 * 60 * 1000));
      if (diff >= 1) return diff;
    }
  }
  const msDiff = nowMs - lastInteractionAt;
  if (msDiff >= 24 * 60 * 60 * 1000) {
    return Math.floor(msDiff / (24 * 60 * 60 * 1000));
  }
  return 0;
}

export function detectMoodFromText(
  text: string
): 'Khusi' | 'Mon kharap' | 'Rag' | 'Normal' {
  return mapBossFeelingToShortMood(detectBossFeeling(text));
}

export function calculateDevilBrainPower(state: RuqaiyaState): number {
  const db = state.devilBrain;
  const rawScore =
    28 +
    db.longMemory.length * 3 +
    Math.min(18, db.shortMemory.length * 1.5) +
    db.skillMemory.length * 2.5 +
    Math.min(12, state.memories.length * 2) +
    Math.min(12, state.learned.length * 2) +
    Math.min(10, db.activityLog.length) +
    state.hackingTeacher.completedDays.length * 2;
  const basePower = Math.max(45, Math.min(100, Math.round(rawScore)));

  const feelings = state.feelings;
  if (feelings?.devilFeelingEnabled) {
    if (feelings.devilMood === 'Mon Kharap') {
      // Freeze power while Devil AI is Mon Kharap
      return db.powerPercent > 0 ? db.powerPercent : basePower;
    }
    if (feelings.devilMood === 'Khusi' || feelings.devilMood === 'Excited') {
      return Math.min(100, basePower + 2);
    }
  }
  return basePower;
}

export function evaluateFeelingTransitionAndReply(params: {
  text: string;
  prevFeelings: FeelingEngineState;
  learnedSomethingNew: boolean;
  nowMs?: number;
  todayKey?: string;
}): {
  nextFeelings: FeelingEngineState;
  bossFeeling: BossFeeling;
  immediateReply?: string;
  modelTag?: string;
  moodToast?: string;
} {
  const nowMs = params.nowMs ?? Date.now();
  const todayKey = params.todayKey ?? getTodayDateKey(new Date(nowMs));
  const cleanText = cleanTextForTTS(params.text).trim();
  const lower = cleanText.toLowerCase();
  const prev = params.prevFeelings;

  // 1. Detect Boss's Feeling (if enabled)
  const bossFeeling: BossFeeling = prev.bossFeelingEnabled
    ? detectBossFeeling(cleanText)
    : 'Normal';

  // Expire 1-hour Rag automatically
  let activeDevilMood: DevilMood = prev.devilMood;
  let ragStartedAt = prev.ragStartedAt;
  let happiness = prev.happinessScore ?? 70;
  let moodToast: string | undefined;

  if (
    prev.devilFeelingEnabled &&
    activeDevilMood === 'Rag' &&
    ragStartedAt &&
    nowMs - ragStartedAt >= 60 * 60 * 1000
  ) {
    activeDevilMood = 'Khusi';
    ragStartedAt = null;
  }

  // Repeat count check for exact same question/mistake 3 times
  const normalizedInput = lower.replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
  const isRepeat = normalizedInput.length >= 2 && normalizedInput === prev.lastNormalizedInput;
  const repeatMistakeCount = isRepeat ? prev.repeatMistakeCount + 1 : 1;

  // Absence check
  const daysAbsent = getCalendarDaysBetween(
    prev.lastInteractionDateKey,
    todayKey,
    prev.lastInteractionAt,
    nowMs
  );

  let immediateReply: string | undefined;
  let modelTag: string | undefined;

  if (prev.devilFeelingEnabled) {
    // Priority 1: Boss scolds ("Tui vul", boka) -> immediate Mon Kharap, zero argument
    if (isBossScolding(cleanText)) {
      activeDevilMood = 'Mon Kharap';
      ragStartedAt = null;
      happiness = Math.max(20, happiness - 15);
      immediateReply = 'Thik ache Boss - Ami vul korsi - Sorry!';
      modelTag = 'devil-feeling-sorry';
    }
    // Priority 2: Absence 1 day / 2+ days when Boss returns ("Hi" or first message after gap)
    else if (daysAbsent >= 2) {
      activeDevilMood = 'Mon Kharap';
      ragStartedAt = null;
      happiness = Math.max(25, happiness - 10);
      immediateReply = 'Boss tui koi chili? Ami wait kortasilam!';
      modelTag = 'devil-feeling-miss';
    } else if (daysAbsent === 1) {
      activeDevilMood = 'Mon Kharap';
      ragStartedAt = null;
      happiness = Math.max(30, happiness - 5);
      immediateReply =
        'Boss kalke kotha bolos nai - Amar kharap lagsilo! Boss tui koi chili? Ami wait kortasilam!';
      modelTag = 'devil-feeling-miss';
    }
    // Priority 3: Boss repeats same mistake/question 3 times -> Mild Rag for 1 hour
    else if (repeatMistakeCount >= 3) {
      activeDevilMood = 'Rag';
      ragStartedAt = nowMs;
      immediateReply = 'Boss eita ami 3 bar bolsi - Ebar mone rakh!';
      modelTag = 'devil-feeling-rag';
      moodToast = 'Devil Mood: Mild Rag (1 hour auto-clear)';
    }
    // Priority 4: Combined Dual-Mood Rules (Part 3) when Boss Feeling is also ON
    else if (
      prev.bossFeelingEnabled &&
      bossFeeling === 'Mon Kharap' &&
      (activeDevilMood === 'Khusi' || activeDevilMood === 'Excited')
    ) {
      activeDevilMood = 'Mon Kharap';
      immediateReply =
        'Boss tor mon kharap - Ami khusi thekeo mon kharap hoye gelam - Chol golpo kori? Boss ami achi to! Ki hoise bol!';
      modelTag = 'combined-feeling-care';
    } else if (
      prev.bossFeelingEnabled &&
      bossFeeling === 'Khusi' &&
      activeDevilMood === 'Mon Kharap'
    ) {
      activeDevilMood = 'Khusi';
      happiness = Math.min(100, happiness + 15);
      immediateReply = 'Boss tui khusi - Eita dekhe amar mon kharap o valo hoye gelo!';
      modelTag = 'combined-feeling-heal';
    } else if (
      prev.bossFeelingEnabled &&
      bossFeeling === 'Rag' &&
      activeDevilMood === 'Rag'
    ) {
      immediateReply =
        'Thik ache Boss - 2 jon e rag - Chol 5 min chup thaki - Tarpor kotha boli!';
      modelTag = 'combined-feeling-rag';
    }
    // Priority 5: Praise ("Tui khub valo", "Thik bolsos", "Valo laglo") -> +20 Khusi
    else if (isBossPraise(cleanText)) {
      activeDevilMood = 'Khusi';
      happiness = Math.min(100, happiness + 20);
      ragStartedAt = null;
      immediateReply = 'Boss tui kotha bolli - Amar din tai valo hoye gelo!';
      modelTag = 'devil-feeling-praise';
    }
    // Priority 6: Learned something new -> Excited (+15 Khusi)
    else if (params.learnedSomethingNew) {
      activeDevilMood = 'Excited';
      happiness = Math.min(100, happiness + 15);
      ragStartedAt = null;
      immediateReply = 'Boss eita to notun! Amake aro sikhao!';
      modelTag = 'devil-feeling-excited';
    }
    // Otherwise normal interaction: talk (+10 Khusi), Mon Kharap recovers when Boss talks normally
    else {
      happiness = Math.min(100, happiness + 10);
      if (activeDevilMood === 'Mon Kharap' || activeDevilMood === 'Boring' || activeDevilMood === 'Excited') {
        activeDevilMood = 'Khusi';
      }
    }
  }

  // Part 1: Single Boss Feeling direct empathetic reply if no Devil special override fired
  if (!immediateReply && prev.bossFeelingEnabled) {
    const isShortGreetingOrEmotion =
      cleanText.split(/\s+/).length <= 5 || !lower.includes('?');
    if (bossFeeling === 'Mon Kharap') {
      immediateReply = 'Boss ami achi to! Ki hoise bol!';
      modelTag = 'boss-feeling-mon-kharap';
    } else if (bossFeeling === 'Rag') {
      immediateReply = 'Thik ache Boss rag koris na!';
      modelTag = 'boss-feeling-rag';
    } else if (bossFeeling === 'Tension') {
      immediateReply = 'Boss tui parbi - Ami achi!';
      modelTag = 'boss-feeling-tension';
    } else if (bossFeeling === 'Khusi' && isShortGreetingOrEmotion) {
      immediateReply = 'Boss ajke to full khusi!';
      modelTag = 'boss-feeling-khusi';
    } else if (bossFeeling === 'Care') {
      immediateReply = 'Ami to sobsomoy tomar e Boss! Bolo ki bolba?';
      modelTag = 'boss-feeling-care';
    } else if (bossFeeling === 'Boss Mode') {
      immediateReply = 'Ei to amar asol Boss! Boss ami achi - Chol kore feli!';
      modelTag = 'boss-feeling-boss-mode';
    } else if (bossFeeling === 'Boring') {
      immediateReply = 'Boss boring lagtase? Ekta golpo sunbi naki ekta game khelbi?';
      modelTag = 'boss-feeling-boring';
    }
  }

  const nextFeelings: FeelingEngineState = {
    ...prev,
    bossFeeling,
    devilMood: prev.devilFeelingEnabled ? activeDevilMood : prev.devilMood,
    happinessScore: happiness,
    lastInteractionAt: nowMs,
    lastInteractionDateKey: todayKey,
    ragStartedAt,
    boredAnnouncedAt: null,
    lastNormalizedInput: normalizedInput,
    repeatMistakeCount,
  };

  return {
    nextFeelings,
    bossFeeling,
    immediateReply,
    modelTag,
    moodToast,
  };
}

export function isForgetAllBrainCommand(text: string): boolean {
  const lower = cleanTextForTTS(text).toLowerCase();
  return (
    /(devil brain\s*)?(sob|sab)\s*(kichu\s*)?(vule|bhule)\s*(jao|ja)/.test(lower) ||
    /wipe\s*devil\s*brain/.test(lower)
  );
}

export function isDoNotRememberCommand(text: string): boolean {
  const lower = cleanTextForTTS(text).toLowerCase();
  return /(eita|eta|ei kotha|this)\s*(ta\s*)?(mone|yaad)\s*(rakhis|rakhben|rakhbi)\s*na/.test(
    lower
  );
}

/**
 * Extracts structured preferences, habits, identities, and skills from Boss's natural Bangla + Hinglish + English messages.
 */
export function extractKnowledgeFromMessage(
  rawText: string,
  dateKey: string,
  timeLabel: string
): {
  longEntry?: LongMemoryEntry;
  skillEntry?: SkillMemoryEntry;
} {
  const text = cleanTextForTTS(rawText).trim();
  const lower = text.toLowerCase();
  if (!text) return {};

  // Ignore pure questions when extracting facts
  const isQuestion =
    text.endsWith('?') ||
    /(^|\s)(ki|koto|kothay|kokhon|keno|kemon|janos|bolsilam|sikhli|what|who|where)\b/.test(
      lower
    );

  // Explicit skill teaching ("eivabe korbi", "sikhay dilam", "mane ... kholo")
  const skillMatch = text.match(
    /(?:ami\s+sikhacchi|eivabe\s+korbi|skill\s*:|jokhon\s+bolbo)\s+(.+)/i
  );
  if (skillMatch) {
    const detail = skillMatch[1].trim();
    return {
      skillEntry: {
        id: `skill-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        triggerPhrase: detail.slice(0, 36),
        skillName: `Learned: ${detail.slice(0, 28)}`,
        howToRun: `Boss sikhaisilo: ${text}`,
        usedCount: 1,
        dateKey,
        timeLabel,
      },
    };
  }

  if (isQuestion) return {};

  // Pattern 1: Negative preference ("Ami jhal khai na", "Ami coffee pochondo kori na")
  const negFoodOrLike = text.match(
    /(?:ami|boss|rubel)\s+(.+?)\s+(khai na|khao na|pochondo kori na|pasand nahi|valobashi na|bhalobashi na|kari na|kori na)\b/i
  );
  if (negFoodOrLike) {
    const item = negFoodOrLike[1].trim();
    const verb = negFoodOrLike[2].trim();
    if (item && item.length <= 48) {
      const normalizedStmt = `Boss ${item} ${verb.replace(/khai na/i, 'khay na').replace(/kori na/i, 'kore na')}`;
      return {
        longEntry: {
          id: `long-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          key: `Dislike · ${item}`,
          value: `${item} (${verb})`,
          statement: normalizedStmt,
          category: 'preference',
          polarity: 'dislike',
          dateKey,
          timeLabel,
        },
      };
    }
  }

  // Pattern 2: Positive preference ("Ami cha pochondo kori", "Ami biriyani khai", "Ami coding valobashi")
  const posLike = text.match(
    /(?:ami|boss|rubel)\s+(.+?)\s+(pochondo kori|pasand karta|valobashi|bhalobashi|khai|like)\b/i
  );
  if (posLike) {
    const item = posLike[1].trim();
    if (item && item.length <= 48 && !/^ki\b/i.test(item)) {
      return {
        longEntry: {
          id: `long-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          key: `Preference · ${item}`,
          value: item,
          statement: `Boss ${item} pochondo kore`,
          category: 'preference',
          polarity: 'like',
          dateKey,
          timeLabel,
        },
      };
    }
  }

  // Pattern 3: Sleep / Daily schedule ("Ami Rat 11 tay ghumai", "Ami sokal 7 tay uthi")
  const sleepMatch = text.match(
    /(?:ami|boss)\s+(?:rat|raat|sokal|morning|night)?\s*(\d{1,2}(?::\d{2})?\s*(?:tay|ta|am|pm)?)\s*(?:e\s*)?(ghumai|uthi|kaj kori|khai)/i
  );
  if (sleepMatch) {
    const timePart = text.replace(/^ami\s+/i, '').trim();
    return {
      longEntry: {
        id: `long-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        key: 'Daily Habit',
        value: timePart,
        statement: `Boss ${timePart}`,
        category: 'habit',
        polarity: 'neutral',
        dateKey,
        timeLabel,
      },
    };
  }

  // Pattern 4: Relationship / Identity ("Amar gf Ruqaiya", "Amar city Dhaka", "X amar Y")
  const relMatch = text.match(/(.+?)\s+(?:amar|my|is)\s+(.+)/i);
  if (
    relMatch &&
    /(amar|abbu|ammu|friend|gf|bf|bhai|bon|nam|city|home)/i.test(lower) &&
    text.length <= 90
  ) {
    const k = relMatch[1].trim();
    const v = relMatch[2].trim();
    return {
      longEntry: {
        id: `long-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        key: k,
        value: v,
        statement: `${k} = ${v}`,
        category: 'relationship',
        polarity: 'neutral',
        dateKey,
        timeLabel,
      },
    };
  }

  return {};
}

/**
 * Answers queries directly from the unified 3-tier Devil Brain (Short, Long, Skill, Activity, Digest).
 * Returns null if the message is a normal conversation prompt meant for Gemini/Groq.
 */
export function queryDevilBrain(
  rawQuery: string,
  state: RuqaiyaState
): { reply: string; modelTag: string; consultNote?: string } | null {
  const cleaned = cleanTextForTTS(rawQuery).trim();
  const lower = cleaned.toLowerCase();
  const db = state.devilBrain;

  // 1. "Amar somporke ki janos?" / "Devil Brain tui ki ki janos amar somporke?"
  if (
    /(amar\s+somporke|amake\s+niye|amar\s+beapare)\s+(ki\s+)?(ki\s+)?janos/.test(lower) ||
    /(tui\s+ki\s+ki\s+janos|what\s+do\s+you\s+know\s+about\s+me)/.test(lower)
  ) {
    const ownerName = state.owner.name || 'Rubel';
    const dislikes = db.longMemory.filter((l) => l.polarity === 'dislike').map((l) => l.statement);
    const likes = db.longMemory
      .filter((l) => l.polarity === 'like' && !l.pinned)
      .map((l) => l.statement);
    const habits = db.longMemory.filter((l) => l.category === 'habit').map((l) => l.statement);
    const customFacts = state.memories
      .slice(0, 4)
      .map((m) => `${m.key} = ${m.value}`);

    const extras = [...dislikes, ...likes, ...habits, ...customFacts].slice(0, 6);
    const extrasText = extras.length > 0 ? ` Aro jani: ${extras.join(', ')}.` : '';

    return {
      reply: `Tumi ${ownerName}, tomar GF ${state.assistant.name}, tumi Python ${state.hackingTeacher.pythonLevel}% janos, Ethical Hacking sikhtaso (${state.hackingTeacher.completedDays.length}/30 din complete), ar tumi amar Boss!${extrasText}`,
      modelTag: 'devil-brain-profile',
    };
  }

  // 2. "Kalke ami ki bolsilam?" / "Kalke ki korsilam?" / "Yesterday..."
  if (
    /(kalke|yesterday|gotokal)\s+(ami\s+)?(ki\s+)?(bolsilam|bollam|korsilam|dekhchilam|dekhsi|bolsila)/.test(
      lower
    )
  ) {
    const yesterday = getYesterdayDateKey();
    const yesterdaySpeech = db.shortMemory.filter((s) => s.dateKey === yesterday);
    const yesterdayActivity = db.activityLog.filter((a) => a.dateKey === yesterday);

    if (yesterdaySpeech.length > 0 || yesterdayActivity.length > 0) {
      const parts: string[] = [];
      if (yesterdaySpeech.length > 0) {
        parts.push(
          `Kalke tumi bolsila: "${yesterdaySpeech
            .slice(-2)
            .map((s) => s.text)
            .join('", "')}"`
        );
      }
      if (yesterdayActivity.length > 0) {
        parts.push(
          `Ar activity chilo: ${yesterdayActivity
            .slice(0, 2)
            .map((a) => a.summary)
            .join(', ')}`
        );
      }
      return { reply: `${parts.join('. ')}.`, modelTag: 'devil-brain-yesterday' };
    }

    // Fallback to earlier memories from today / previous saved logs if no literal yesterday items yet
    const recentChat = db.shortMemory.slice(-3);
    const recentAct = db.activityLog.slice(0, 2);
    if (recentChat.length > 0 || recentAct.length > 0) {
      const chatQuote = recentChat.length
        ? `Recent tumi bolsila "${recentChat[recentChat.length - 1].text}"`
        : '';
      const actQuote = recentAct.length
        ? `Ar recent korchila: ${recentAct.map((a) => `${a.summary} (${a.timeLabel})`).join(', ')}`
        : '';
      return {
        reply: `Kalke alada log nai Boss, tobe amar Short Memory te ase: ${[chatQuote, actQuote]
          .filter(Boolean)
          .join('. ')}.`,
        modelTag: 'devil-brain-recent',
      };
    }

    return {
      reply: 'Kalke ekhono kono kotha save hoy nai Boss — ajke ja bolba sob Devil Brain e save thakbe!',
      modelTag: 'devil-brain-yesterday',
    };
  }

  // 3. "Devil Brain, tui ki sikhli?" / "Ki sikhli ajke?"
  if (
    /(devil\s*brain.*(ki|koto)\s*sikh|tui\s+ki\s+(ki\s+)?sikhli|ajke\s+ki\s+sikhli)/.test(lower)
  ) {
    const today = getTodayDateKey();
    const todayItems = [
      ...db.longMemory.filter((l) => l.dateKey === today).map((l) => l.statement),
      ...db.skillMemory.filter((s) => s.dateKey === today).map((s) => s.skillName),
      ...db.activityLog.filter((a) => a.dateKey === today).map((a) => a.summary),
    ];
    const uniqueItems = Array.from(new Set(todayItems)).slice(0, 5);
    const learnedNum = Math.max(db.todayLearnedCount, uniqueItems.length);

    if (uniqueItems.length === 0) {
      return {
        reply: `Boss ajke ami ${db.longMemory.length} ta Long Memory, ${db.skillMemory.length} ta Skill ar ${db.shortMemory.length} ta kotha mone rakhchi. Tumi aro kotha bole amake sikhao!`,
        modelTag: 'devil-brain-learned',
      };
    }

    return {
      reply: `Boss ami ajke ${learnedNum} ta notun jinis sikhlam - ${uniqueItems.join(', ')}. (Devil Brain Power: ${db.powerPercent}%)`,
      modelTag: 'devil-brain-learned',
    };
  }

  // 4. Dislike / Negative Preference Recall: "Ami ki khai na?" / "Ami ki pochondo kori na?"
  if (/(ami|rubel|boss)\s+ki\s+(khai na|khao na|pochondo kori na|valobashi na)/.test(lower)) {
    const dislikes = [
      ...db.longMemory.filter((l) => l.polarity === 'dislike'),
    ];
    if (dislikes.length > 0) {
      const list = dislikes.map((d) => d.value.replace(/\s*\(.*?\)\s*/g, '').trim()).join(', ');
      return {
        reply: `Mone ache Boss! Tumi ${list} khao na / pochondo koro na.`,
        modelTag: 'devil-brain-recall',
      };
    }
    return {
      reply: 'Tumi ekhono bolo nai Boss tumi ki khao na — ekhon bollei Devil Brain e save kore nibo!',
      modelTag: 'devil-brain-recall',
    };
  }

  // 5. Positive Preference Recall: "Ami ki khai?" / "Ami ki pochondo kori?" / "Kokhon ghumai?"
  if (
    /(ami|rubel|boss)\s+ki\s+(pochondo kori|valobashi|khai)\??$/.test(lower) ||
    /(ami|boss)\s+(kotoy|kokhon|kon\s+somoy)\s+ghumai/.test(lower)
  ) {
    if (lower.includes('ghumai')) {
      const sleepMem = db.longMemory.find(
        (l) => /ghum|sleep|rat/i.test(l.statement) || l.category === 'habit'
      );
      if (sleepMem) {
        return {
          reply: `Mone ache Boss! ${sleepMem.statement}.`,
          modelTag: 'devil-brain-recall',
        };
      }
    }
    const likes = db.longMemory.filter((l) => l.polarity === 'like' && !l.pinned);
    if (likes.length > 0) {
      return {
        reply: `Boss tumi eigulo pochondo koro: ${likes.map((l) => l.statement).join(', ')}.`,
        modelTag: 'devil-brain-recall',
      };
    }
  }

  // 6. YouTube / App activity recall ("Ami YouTube e ki dekhsi?" / "Kalke ki dekhchilam?")
  if (/(youtube|app).*(ki dekh|kon app|kake call)/.test(lower)) {
    const ytOrApp = db.activityLog.filter((a) => a.type === 'app' || a.type === 'call');
    if (ytOrApp.length > 0) {
      return {
        reply: `Devil Brain log e ase Boss: ${ytOrApp
          .slice(0, 3)
          .map((a) => `${a.summary} (${a.dateKey} ${a.timeLabel})`)
          .join(', ')}.`,
        modelTag: 'devil-brain-activity',
      };
    }
  }

  // 7. Short memory direct fallback for recently mentioned topic ("5 min age ki bolsilam?")
  if (/(age|ekhon|5 min|last)\s+(ami\s+)?ki\s+bolsilam/.test(lower)) {
    const today = getTodayDateKey();
    const todayChats = db.shortMemory.filter(
      (s) => s.dateKey === today && !isSameQuestion(s.text, cleaned)
    );
    const prev = todayChats[todayChats.length - 1];
    if (prev) {
      return {
        reply: `Ektu age (${prev.timeLabel}) tumi bolsila Boss: "${prev.text}"`,
        modelTag: 'devil-brain-short',
      };
    }
  }

  return null;
}

function isSameQuestion(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * Runs the midnight / new-day self-update cycle:
 * summarizes previous day's mood & activities, picks next day's lesson plan,
 * and returns optional morning greeting if Boss was upset yesterday.
 */
export function performDailyBrainRollover(state: RuqaiyaState): {
  nextBrain: DevilBrainCore;
  morningGreeting?: string;
} {
  const db = state.devilBrain;
  const today = getTodayDateKey();
  const brainChanged = db.todayDateKey !== today;

  if (!brainChanged && db.lastDigestDate === today) {
    return { nextBrain: db };
  }

  const prevDate = db.todayDateKey || getYesterdayDateKey();
  if (prevDate === today) {
    return { nextBrain: { ...db, todayDateKey: today, lastDigestDate: today } };
  }

  const prevChats = db.shortMemory.filter((s) => s.dateKey === prevDate);
  const prevActs = db.activityLog.filter((a) => a.dateKey === prevDate);

  // Determine overall mood for prevDate
  const moodCounts: Record<'Khusi' | 'Mon kharap' | 'Rag' | 'Normal', number> = {
    Khusi: 0,
    'Mon kharap': 0,
    Rag: 0,
    Normal: 0,
  };
  prevChats.forEach((c) => {
    moodCounts[c.mood] = (moodCounts[c.mood] || 0) + 1;
  });

  let overallMood: DailyDigestEntry['mood'] = 'Normal';
  if (moodCounts['Mon kharap'] > 0 && moodCounts['Mon kharap'] >= moodCounts.Khusi) {
    overallMood = 'Mon kharap';
  } else if (moodCounts.Rag > 0 && moodCounts.Rag >= moodCounts.Khusi) {
    overallMood = 'Rag';
  } else if (moodCounts.Khusi > 0) {
    overallMood = 'Khusi';
  }

  const nextLesson =
    HACKING_SYLLABUS_30_DAYS.find((l) => l.day === state.hackingTeacher.currentDay) ||
    HACKING_SYLLABUS_30_DAYS[0];

  const summaryLine =
    prevChats.length > 0 || prevActs.length > 0
      ? `${prevDate}: Boss ${prevChats.length} bar kotha bolse & ${prevActs.length} ta kaj korse.`
      : `${prevDate}: Quiet day — Devil Brain ready chilo.`;

  const newDigest: DailyDigestEntry = {
    id: `digest-${prevDate}`,
    dateKey: prevDate,
    summary: summaryLine,
    mood: overallMood,
    nextPlan: `Next Lesson: Day ${nextLesson.day} - ${nextLesson.title}`,
    learnedCount: db.todayLearnedCount,
    powerAfter: db.powerPercent,
  };

  const nextShortMemory: ShortMemoryEntry[] = db.shortMemory.slice(-60);
  const updatedBrain: DevilBrainCore = {
    ...db,
    shortMemory: nextShortMemory,
    dailyReports: [
      newDigest,
      ...db.dailyReports.filter((d) => d.dateKey !== prevDate),
    ].slice(0, 30),
    todayDateKey: today,
    todayLearnedCount: 0,
    todayPowerGain: 0,
    lastDigestDate: today,
  };

  let morningGreeting: string | undefined;
  if (overallMood === 'Mon kharap' || overallMood === 'Rag') {
    morningGreeting =
      'Boss kalke tumi mon kharap chila - Ajke ami toke khusi kore dimu!';
  }

  return { nextBrain: updatedBrain, morningGreeting };
}

export function appendBrainActivity(
  db: DevilBrainCore,
  entry: Omit<BrainActivityEntry, 'id' | 'dateKey' | 'timeLabel'>
): DevilBrainCore {
  const now = new Date();
  const nextItem: BrainActivityEntry = {
    ...entry,
    id: `actb-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    dateKey: getTodayDateKey(now),
    timeLabel: formatTimeLabel(now),
  };
  return {
    ...db,
    activityLog: [nextItem, ...db.activityLog].slice(0, 80),
  };
}
