import type {
  AlwaysOnVoiceState,
  RuqaiyaState,
  ScreenControlState,
  ScreenStepTrace,
  ScreenViewportApp,
} from '../types/ruqaiya';
import { cleanTextForTTS } from './speech';

export interface ScreenCommandOutcome {
  handled: boolean;
  reply: string;
  toast?: string;
  modelTag: string;
  nextScreenControl: ScreenControlState;
  nextAlwaysOnVoice?: AlwaysOnVoiceState;
  volumeDelta?: number;
  openSettingsAccessibility?: boolean;
  silenceMic?: boolean;
  wakeUp?: boolean;
  activityLog?: {
    type: 'app' | 'chat' | 'call';
    summary: string;
    detail: string;
  };
  openAgentTab?: boolean;
  externalIntent?: {
    url: string;
    label: string;
  };
}

const INSTALLED_APPS: Array<{ key: string; name: ScreenViewportApp; aliases: string[] }> = [
  { key: 'youtube', name: 'YouTube', aliases: ['youtube', 'yt'] },
  { key: 'whatsapp', name: 'WhatsApp', aliases: ['whatsapp', 'wa', 'whats app'] },
  { key: 'instagram', name: 'Instagram', aliases: ['instagram', 'insta', 'ig'] },
  { key: 'chrome', name: 'Chrome', aliases: ['chrome', 'browser', 'google'] },
  { key: 'facebook', name: 'Facebook', aliases: ['facebook', 'fb'] },
  { key: 'note', name: 'Note', aliases: ['note', 'notes', 'notepad', 'keep'] },
  { key: 'gallery', name: 'Gallery', aliases: ['gallery', 'photos', 'photo'] },
  { key: 'settings', name: 'Settings', aliases: ['settings', 'setting'] },
  { key: 'game', name: 'Game', aliases: ['game', 'pubg', 'free fire', 'bgmi'] },
  { key: 'playstore', name: 'Play Store', aliases: ['play store', 'playstore'] },
];

const BUILTIN_UTILITY_APPS = new Set([
  'camera',
  'phone',
  'dialer',
  'messages',
  'contacts',
  'calculator',
  'clock',
]);

function readSafeDomTextWithoutPasswords(): { bnText: string; enText: string } {
  if (typeof document === 'undefined') {
    return { bnText: '', enText: '' };
  }
  try {
    const headings = Array.from(document.querySelectorAll('h1, h2, h3, button'))
      .map((el) => (el.textContent || '').trim())
      .filter((t) => t.length >= 2 && t.length <= 42 && !/password/i.test(t));
    const unique = Array.from(new Set(headings)).slice(0, 6);
    const enText = unique.length > 0 ? `Visible controls: ${unique.join(', ')}.` : '';
    return { bnText: '', enText };
  } catch {
    return { bnText: '', enText: '' };
  }
}

export function performLocalEphemeralScroll(direction: 'down' | 'up', steps = 1): void {
  if (typeof window === 'undefined') return;
  const delta = direction === 'down' ? 240 : -240;
  for (let i = 0; i < steps; i++) {
    window.setTimeout(() => {
      window.scrollBy({ top: delta, behavior: 'smooth' });
    }, i * 320);
  }
}

function describeCurrentScreen(sc: ScreenControlState, av?: AlwaysOnVoiceState): string {
  if (sc.activeApp === 'YouTube') {
    const baseButtons = sc.bottomButtons.length > 0 ? sc.bottomButtons.join(', ') : 'Home, Search, Library';
    if (sc.isVideoPlaying) {
      return `Boss ekhane YouTube khola - 1 ta video cholche${
        sc.videoTitle ? ` (${sc.videoTitle})` : ''
      } - Niche ${sc.bottomButtons.length || 3} ta button ache - ${baseButtons}`;
    }
    return `Boss ekhane YouTube khola (${sc.activeSubView}) - Niche ${sc.bottomButtons.length || 3} ta button ache - ${baseButtons}`;
  }
  if (sc.activeApp === 'WhatsApp') {
    if (sc.draftRecipient || sc.typedDraft) {
      return `Boss ekhane WhatsApp khola - ${
        sc.draftRecipient ? `${sc.draftRecipient} er chat khola` : 'Chat screen'
      }${sc.typedDraft ? ` - Lekha ache: "${sc.typedDraft}"` : ''} - Niche Send ar Mic button ache`;
    }
    return 'Boss ekhane WhatsApp khola - Chats list dekha jacche - Upore Search ar Camera, niche New Chat button ache';
  }
  if (sc.activeApp === 'Note') {
    const latestNote = av?.notes?.[0]?.text || sc.typedDraft;
    return `Boss ekhane Note app khola - ${
      latestNote ? `Lekha ache: "${latestNote}"` : 'Notun note ready'
    } - Niche Save, New Note button ache`;
  }
  if (sc.activeApp === 'Instagram') {
    return `Boss ekhane Instagram khola (${sc.activeSubView}) - Niche 5 ta button ache - Home, Search, Reels, Shop, Profile`;
  }
  if (sc.activeApp === 'Chrome') {
    return `Boss ekhane Chrome khola${
      sc.searchQuery ? ` - "${sc.searchQuery}" search result dekha jacche` : ' - Search bar ready ache'
    } - Upore Tabs ar Menu button ache`;
  }
  return `Boss ekhane ${sc.activeApp} khola (${sc.activeSubView}) - Niche ${
    sc.bottomButtons.join(', ') || 'Home, Back'
  } button ache`;
}

function stripWakePrefix(text: string): string {
  return text
    .replace(/^(?:hey\s+ruqaiya|hi\s+ruqaiya|hello\s+ruqaiya|ruqaiya|rokaiya|rukaia|rukiya)[\s,:\-–]+/i, '')
    .trim();
}

function defaultButtonsForApp(app: ScreenViewportApp): string[] {
  switch (app) {
    case 'YouTube':
      return ['Home', 'Search', 'Library'];
    case 'WhatsApp':
      return ['Chats', 'Updates', 'Calls'];
    case 'Instagram':
      return ['Home', 'Search', 'Reels', 'Shop', 'Profile'];
    case 'Chrome':
      return ['Back', 'Forward', 'Tabs', 'Menu'];
    case 'Facebook':
      return ['Feed', 'Friends', 'Watch', 'Notifications'];
    case 'Note':
      return ['Save', 'New Note', 'Read All'];
    case 'Gallery':
      return ['Photos', 'Albums', 'Share'];
    case 'Settings':
      return ['Ruqaiya Control', 'Voice', 'Backup'];
    case 'Game':
      return ['Play', 'Inventory', 'Settings'];
    default:
      return ['Home', 'Back', 'Apps'];
  }
}

function nextPrevApp(
  current: ScreenViewportApp,
  target: ScreenViewportApp,
  existing: ScreenViewportApp | null
): ScreenViewportApp | null {
  if (current === target || current === 'Lock Screen') {
    return existing;
  }
  return current;
}

export function parseAndExecuteScreenCommand(
  rawText: string,
  state: RuqaiyaState
): ScreenCommandOutcome | null {
  const cleanedRaw = cleanTextForTTS(rawText).trim();
  if (!cleanedRaw) return null;

  const sc = state.screenControl;
  const av = state.alwaysOnVoice;
  const lowerRaw = cleanedRaw.toLowerCase();
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // WAKE WORD ONLY: "Hey Ruqaiya"
  if (/^(?:hey\s+|hi\s+|hello\s+)?(ruqaiya|rokaiya|rukaia|rukiya)[!.\s]*$/i.test(lowerRaw)) {
    return {
      handled: true,
      wakeUp: true,
      reply: 'Haan Boss bolo!',
      toast: 'Hey Ruqaiya sunlam Boss!',
      modelTag: 'always-on-wake',
      nextScreenControl: sc,
      nextAlwaysOnVoice: av
        ? {
            ...av,
            isAwake: true,
            silencedUntil: null,
            askReenablePending: false,
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
    };
  }

  // SAFETY: "Ruqaiya Chup" / "Ruqaiya Bondho" -> Immediate Mic OFF, re-ask after 30 mins
  if (
    /(?:ruqaiya\s+)?(?:chup|bondho|stop\s*listening|mic\s*off|mic\s*bondho)/i.test(lowerRaw) &&
    !/alarm|youtube|whatsapp|chrome|scroll/i.test(lowerRaw)
  ) {
    const thirtyMinsLater = Date.now() + 30 * 60 * 1000;
    return {
      handled: true,
      silenceMic: true,
      reply: 'Thik ache Boss, ami chup holam - Mic OFF! 30 min por abar jigges korbo.',
      toast: 'Mic OFF holo (30 min silence)',
      modelTag: 'always-on-chup-safety',
      nextScreenControl: sc,
      nextAlwaysOnVoice: av
        ? {
            ...av,
            isAwake: false,
            silencedUntil: thirtyMinsLater,
            askReenablePending: false,
          }
        : undefined,
    };
  }

  const cleaned = stripWakePrefix(cleanedRaw);
  const lower = cleaned.toLowerCase();
  if (!cleaned) return null;

  // SAFETY CHECK 1: Password / Taka / OTP NEVER typed or sent by voice!
  if (
    /(password|passcode|pin\s*number|otp|cvv)/i.test(lower) ||
    (/(taka|money|bkash|nagad|rocket|upi)/i.test(lower) &&
      /(pathao|send|likho|type|msg|message|whatsapp)/i.test(lower))
  ) {
    return {
      handled: true,
      reply: 'Boss eita ami pathabo na - Tui nije patha!',
      toast: 'Security Guard: Password / Taka / OTP blocked!',
      modelTag: 'screen-safety-password-otp-taka',
      nextScreenControl: sc,
    };
  }

  // SAFETY CHECK 2: Pending Confirmation Resolution ("Haan", "Na") — enforces 2x "Haan" for msg/taka/delete/call!
  if (sc.pendingConfirmation) {
    const confirmYes = /^(haan+|ha+|han+|yes|pathao|send|ok|koro|kor|namau|install|like koro|call koro)/i.test(
      lower
    );
    const confirmNo = /^(na+|no|thak|cancel|bad de|don't)/i.test(lower);

    if (confirmNo) {
      return {
        handled: true,
        reply: 'Thik ache Boss - Kono kichu pathai nai / kori nai!',
        toast: 'Cancelled cleanly',
        modelTag: 'screen-action-cancelled',
        nextScreenControl: { ...sc, pendingConfirmation: null },
      };
    }

    if (confirmYes) {
      const pending = sc.pendingConfirmation;
      const required = pending.requiredConfirms ?? 2;
      const doubleHaanInOne = /\bhaan+\b.*\bhaan+\b|\bha+\b.*\bha+\b/i.test(lower);
      const nextConfirmCount = (pending.confirmCount || 0) + (doubleHaanInOne ? 2 : 1);

      if (nextConfirmCount < required) {
        return {
          handled: true,
          reply: `1 bar "Haan" sunlam Boss — safety er jonno ar 1 bar "Haan" bolo tobei korbo! (2 bar "Haan" lagbe)`,
          toast: `Safety 1/2: Ar 1 bar "Haan" bolo Boss!`,
          modelTag: 'screen-confirm-step-1',
          nextScreenControl: {
            ...sc,
            pendingConfirmation: {
              ...pending,
              confirmCount: nextConfirmCount,
              requiredConfirms: required,
            },
          },
        };
      }

      if (pending.type === 'send_whatsapp') {
        const sentTo = pending.recipient || 'Rafi';
        const msgBody = pending.draftText || 'Kalke asbo';
        const matchedContact = state.contacts.find(
          (c) =>
            c.name.toLowerCase() === sentTo.toLowerCase() ||
            c.alias.toLowerCase() === sentTo.toLowerCase()
        );
        const cleanDigits = matchedContact ? matchedContact.phone.replace(/\D/g, '') : '';
        const waUrl = cleanDigits
          ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent(msgBody)}`
          : `https://wa.me/?text=${encodeURIComponent(msgBody)}`;
        return {
          handled: true,
          reply: `Pathiye disi Boss! WhatsApp link khule ${sentTo} ke "${msgBody}" ready kore disi!`,
          toast: `WhatsApp Link -> ${sentTo}`,
          modelTag: 'web-intent-whatsapp',
          externalIntent: { url: waUrl, label: `Open WhatsApp (${sentTo})` },
          nextScreenControl: {
            ...sc,
            activeApp: 'WhatsApp',
            activeSubView: `Sent to ${sentTo}`,
            typedDraft: '',
            pendingConfirmation: null,
            lastTapLabel: 'Send Button',
            cursorX: 88,
            cursorY: 88,
          },
          activityLog: {
            type: 'app',
            summary: `WhatsApp pathaise (${sentTo})`,
            detail: `"${msgBody}" (Boss 2x Haan confirmed)`,
          },
        };
      }

      if (pending.type === 'make_call') {
        const targetName = pending.recipient || 'Rafi';
        const matchedContact = state.contacts.find(
          (c) =>
            c.name.toLowerCase() === targetName.toLowerCase() ||
            c.alias.toLowerCase() === targetName.toLowerCase()
        );
        const telNumber = matchedContact ? matchedContact.phone.replace(/\s+/g, '') : '';
        return {
          handled: true,
          reply: `Call lagacchi Boss! ${targetName}${telNumber ? ` (${telNumber})` : ''} er dialer khulchi...`,
          toast: `Calling ${targetName}...`,
          modelTag: 'web-intent-tel',
          externalIntent: telNumber
            ? { url: `tel:${telNumber}`, label: `Dial ${targetName} (${telNumber})` }
            : undefined,
          nextScreenControl: {
            ...sc,
            activeSubView: `Calling ${targetName}...`,
            pendingConfirmation: null,
            lastTapLabel: 'Call Button',
            cursorX: 50,
            cursorY: 78,
          },
          activityLog: {
            type: 'call',
            summary: `${targetName} ke call lagailo`,
            detail: '2x Haan confirmed by Boss',
          },
        };
      }

      if (pending.type === 'like_post') {
        return {
          handled: true,
          reply: 'Like kore disi Boss! ❤️',
          toast: 'Instagram post liked!',
          modelTag: 'screen-instagram-like',
          nextScreenControl: {
            ...sc,
            activeApp: 'Instagram',
            activeSubView: 'Post Liked ❤️',
            pendingConfirmation: null,
            lastTapLabel: 'Like Heart',
            cursorX: 16,
            cursorY: 72,
          },
        };
      }

      if (pending.type === 'play_store_install') {
        return {
          handled: true,
          reply: `Play Store khullam Boss! ${pending.targetApp} download korar page open kore disi.`,
          toast: `Play Store -> ${pending.targetApp}`,
          modelTag: 'screen-playstore-open',
          nextScreenControl: {
            ...sc,
            activeApp: 'Play Store',
            activeSubView: `Install: ${pending.targetApp}`,
            bottomButtons: ['Games', 'Apps', 'Search'],
            pendingConfirmation: null,
          },
        };
      }

      if (pending.type === 'send_money' || pending.type === 'delete_item') {
        return {
          handled: true,
          reply: `Thik ache Boss - Tomar 2 bar permission niye kaj ta complete korlam!`,
          toast: 'Confirmed action complete Boss!',
          modelTag: 'screen-confirmed-action',
          nextScreenControl: { ...sc, pendingConfirmation: null },
        };
      }
    }
  }

  // SAFETY CHECK 3: Money transfer / Delete actions NEVER run without 2x permission
  if (/(taka\s*pathao|send\s*money|bkash|nagad|rocket|upi\s*pay|pay\s*koro)/.test(lower)) {
    return {
      handled: true,
      reply:
        'Boss taka pathano risky! Tumi 2 bar "Haan" na bolle ami pathabo na — "Haan" bolo jodi sure thako.',
      toast: 'Permission Required (2x Haan): Taka Pathano',
      modelTag: 'screen-safety-money',
      nextScreenControl: {
        ...sc,
        pendingConfirmation: {
          type: 'send_money',
          targetApp: 'Payment',
          promptText: 'Boss taka pathabo? 2 bar "Haan" bolle pathabo!',
          confirmCount: 0,
          requiredConfirms: 2,
        },
      },
    };
  }

  if (/(delete\s*kor|uninstall\s*kor|remove\s*kor)/.test(lower) && !/memory|brain/.test(lower)) {
    return {
      handled: true,
      reply:
        'Boss eita delete korle abar paba na! 2 bar "Haan" bolle delete korbo — confirm korba?',
      toast: 'Permission Required (2x Haan): Delete Action',
      modelTag: 'screen-safety-delete',
      nextScreenControl: {
        ...sc,
        pendingConfirmation: {
          type: 'delete_item',
          targetApp: sc.activeApp,
          promptText: 'Boss delete korbo? 2 bar "Haan" bolle korbo!',
          confirmCount: 0,
          requiredConfirms: 2,
        },
      },
    };
  }

  // Web version uses link + intent directly (no Android Accessibility blocker needed!)
  if (/(accessibility|ruqaiya control service)/.test(lower)) {
    return {
      handled: true,
      reply: 'Web version e Accessibility lagbe na Boss, ami link + intent diye sob kaj kori!',
      toast: 'Web Intent Mode Active (No Accessibility needed)',
      modelTag: 'web-phone-control-info',
      nextScreenControl: sc,
    };
  }

  // IN-APP VOLUME CONTROL (Works without leaving Game / current app!)
  if (/(volume\s*komao|sound\s*komao|volume\s*down|awaj\s*komao)/i.test(lower)) {
    return {
      handled: true,
      volumeDelta: -0.25,
      reply: `Volume komay disi Boss! (${sc.activeApp} choltei thakbe!)`,
      toast: `Volume komano holo (${sc.activeApp} choltase)`,
      modelTag: 'phone-volume-down-inplace',
      nextScreenControl: sc,
      activityLog: {
        type: 'app',
        summary: `Volume komailo (${sc.activeApp} e thakay)`,
        detail: cleaned,
      },
    };
  }

  if (/(volume\s*barao|sound\s*barao|volume\s*up|awaj\s*barao)/i.test(lower)) {
    return {
      handled: true,
      volumeDelta: 0.25,
      reply: `Volume baray disi Boss! (${sc.activeApp} choltei thakbe!)`,
      toast: `Volume barano holo (${sc.activeApp} choltase)`,
      modelTag: 'phone-volume-up-inplace',
      nextScreenControl: sc,
    };
  }

  // BACK / HOME / FIRE ASO ("WhatsApp theke Note e jao -> Fire aso")
  if (/(fire\s*aso|ager\s*app|return\s*back)/i.test(lower)) {
    const prevApp = av?.previousApp || 'WhatsApp';
    return {
      handled: true,
      reply: `Fire aslam Boss! Abar ${prevApp} khule disi.`,
      toast: `Returned -> ${prevApp}`,
      modelTag: 'phone-return-previous-app',
      nextScreenControl: {
        ...sc,
        activeApp: prevApp,
        activeSubView: `${prevApp} Resumed`,
        bottomButtons: defaultButtonsForApp(prevApp),
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, prevApp, av.previousApp),
            appMinimized: false,
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
    };
  }

  if (/(back\s*jao|go\s*back|pichone\s*jao)/i.test(lower)) {
    const targetApp = av?.previousApp || 'Home Launcher';
    return {
      handled: true,
      reply: `Back chaplam Boss! (${targetApp} e gelam)`,
      toast: `Back -> ${targetApp}`,
      modelTag: 'phone-back-button',
      nextScreenControl: {
        ...sc,
        activeApp: targetApp,
        activeSubView: 'Back Pressed',
        bottomButtons: defaultButtonsForApp(targetApp),
        lastTapLabel: 'System Back',
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, targetApp, av.previousApp),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
    };
  }

  if (/(home\s*e\s*jao|go\s*home|home\s*screen)/i.test(lower)) {
    return {
      handled: true,
      reply: 'Home screen e gelam Boss!',
      toast: 'Home Launcher',
      modelTag: 'phone-home-button',
      nextScreenControl: {
        ...sc,
        activeApp: 'Home Launcher',
        activeSubView: 'Phone Home Screen',
        isVideoPlaying: false,
        bottomButtons: ['Phone', 'Apps', 'Chrome'],
        lastTapLabel: 'Home Button',
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'Home Launcher', av.previousApp),
            appMinimized: true,
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
    };
  }

  // ALARM SET: "Alarm de - Sokale 7 tay"
  if (/(alarm\s*de|alarm\s*set|alarm\s*lagao)/i.test(lower)) {
    const timePart =
      cleaned.match(/alarm\s*(?:de|set(?:\s*koro)?|lagao)\s*[-–:]?\s*(.+)$/i)?.[1]?.trim() ||
      'Sokale 7 tay';
    const newAlarm = {
      id: `alm-${Date.now()}`,
      timeLabel: timePart,
      active: true,
      createdAt: nowStr,
    };
    return {
      handled: true,
      reply: `Alarm set kore disi Boss - ${timePart}!`,
      toast: `Alarm Set: ${timePart}`,
      modelTag: 'phone-alarm-set',
      nextScreenControl: {
        ...sc,
        activeSubView: `Alarm: ${timePart}`,
        lastTapLabel: 'Set Alarm',
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            alarms: [newAlarm, ...(av.alarms || [])].slice(0, 10),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
      activityLog: {
        type: 'app',
        summary: `Alarm set (${timePart})`,
        detail: cleaned,
      },
    };
  }

  // NOTE READ: "Note e ja likhsilam oita poro" / "Note poro"
  if (
    lower.includes('note') &&
    /(poro|read|sunao|ki\s*likh)/i.test(lower)
  ) {
    const notesList = av?.notes || [];
    const summaryNotes =
      notesList.length > 0
        ? notesList.map((n, i) => `${i + 1}. ${n.text}`).join(' | ')
        : 'Note e ekhono kichu lekha nai Boss!';
    return {
      handled: true,
      reply:
        notesList.length > 0
          ? `Note khule porchi Boss: ${summaryNotes}`
          : 'Note app khullam Boss - Kintu kono lekha nai!',
      toast: 'Reading Note app',
      modelTag: 'app-note-read',
      nextScreenControl: {
        ...sc,
        activeApp: 'Note',
        activeSubView: `Notes (${notesList.length})`,
        typedDraft: notesList[0]?.text || '',
        bottomButtons: defaultButtonsForApp('Note'),
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'Note', av.previousApp),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
    };
  }

  // NOTE WRITE: "Note e likho - Kalke Rafi er sathe dekha korbo"
  if (lower.includes('note') && /(likho|likhe|save|type|note\s*koro)/i.test(lower)) {
    const noteBody =
      cleaned.match(/note\s*(?:e|te)?\s*likho\s*[-–:]?\s*(.+)$/i)?.[1]?.trim() ||
      cleaned.match(/[-–:]\s*(.+)$/)?.[1]?.trim() ||
      'Ami valo achi';
    const nextNotes = [
      { id: `note-${Date.now()}`, text: noteBody, createdAt: nowStr },
      ...(av?.notes || []),
    ].slice(0, 30);

    return {
      handled: true,
      reply: `Hoye gese Boss - Note e likhe disi! ("${noteBody}")`,
      toast: `Note Saved: "${noteBody}"`,
      modelTag: 'app-note-write',
      nextScreenControl: {
        ...sc,
        activeApp: 'Note',
        activeSubView: `Saved: "${noteBody}"`,
        typedDraft: noteBody,
        bottomButtons: defaultButtonsForApp('Note'),
        cursorX: 50,
        cursorY: 45,
        lastTapLabel: 'Save Note',
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'Note', av.previousApp),
            notes: nextNotes,
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
      activityLog: {
        type: 'app',
        summary: `Note e likhlo: "${noteBody}"`,
        detail: cleaned,
      },
    };
  }

  // PHONE CALL SAFETY: "Call koro Rafi ke" -> MUST ASK "Boss call korbo?" + 2x Haan!
  if (/(call\s*koro|call\s*lagao|phone\s*koro)/i.test(lower)) {
    const targetMatch =
      cleaned.match(/call\s*(?:koro|lagao)\s+([a-z0-9\s]+?)(?:\s+ke|\s+ko|$)/i) ||
      cleaned.match(/^([a-z0-9\s]+?)\s+(?:ke|ko)\s+call/i);
    const targetName = targetMatch?.[1]?.trim() || 'Rafi';
    return {
      handled: true,
      reply: `Boss call korbo? (${targetName} ke call korar age 2 bar "Haan" bolo tobei call korbo!)`,
      toast: `Call Confirmation: ${targetName}`,
      modelTag: 'phone-call-confirm',
      nextScreenControl: {
        ...sc,
        pendingConfirmation: {
          type: 'make_call',
          targetApp: 'Phone',
          recipient: targetName,
          promptText: `Boss ${targetName} ke call korbo? (2 bar "Haan" bolo!)`,
          confirmCount: 0,
          requiredConfirms: 2,
        },
      },
    };
  }

  // SECTION 6: MULTI-STEP YOUTUBE ("YouTube kholo - Devil AI search koro..." OR "YouTube e Devil AI search koro")
  if (
    lower.includes('youtube') &&
    lower.includes('search')
  ) {
    const queryMatch =
      cleaned.match(/youtube\s+(?:kholo|open)[\s\-–,]+(.+?)\s+search\s+kor/i) ||
      cleaned.match(/youtube\s+e\s+['"]?(.+?)['"]?\s+search\s+kor/i) ||
      cleaned.match(/search\s+(?:koro|kor)\s*[-–:]?\s*(.+?)(?:\s*[-–,]|$)/i);
    const searchQuery =
      queryMatch?.[1]?.replace(/['"]/g, '').trim() || 'Devil AI';
    const playFirst =
      lower.includes('prothom') || lower.includes('first') || lower.includes('chalao') || lower.includes('play');
    const trace: ScreenStepTrace[] = [
      { label: '1. YouTube khulbo', screenLabel: 'YouTube Opened', cursorX: 50, cursorY: 50 },
      { label: '2. Search e tap korbo', screenLabel: 'Search Icon Tapped', cursorX: 84, cursorY: 14 },
      { label: `3. "${searchQuery}" likhbo`, screenLabel: `Typing "${searchQuery}"`, cursorX: 48, cursorY: 14 },
      { label: '4. Enter chapbo', screenLabel: 'Search Submitted', cursorX: 90, cursorY: 14 },
      ...(playFirst
        ? [{ label: '5. Prothom video te tap korbo', screenLabel: `Playing: ${searchQuery}`, cursorX: 50, cursorY: 38 }]
        : []),
    ];
    const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`;
    return {
      handled: true,
      reply: playFirst
        ? `Hoye gese Boss - YouTube e "${searchQuery}" search + play ready korlam!`
        : `YouTube khule "${searchQuery}" search kore disi Boss!`,
      toast: `YouTube: "${searchQuery}"`,
      modelTag: 'web-intent-youtube',
      externalIntent: { url: ytUrl, label: `Open YouTube: ${searchQuery}` },
      nextScreenControl: {
        ...sc,
        activeApp: 'YouTube',
        activeSubView: playFirst ? `Playing Search #1: "${searchQuery}"` : `Search: "${searchQuery}"`,
        isVideoPlaying: playFirst,
        videoTitle: `${searchQuery} - Top Video`,
        bottomButtons: ['Home', 'Search', 'Library'],
        searchQuery,
        typedDraft: searchQuery,
        lastStepTrace: trace,
        cursorX: 50,
        cursorY: playFirst ? 38 : 14,
        lastTapLabel: playFirst ? 'First Video' : 'Search',
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'YouTube', av.previousApp),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
      activityLog: {
        type: 'app',
        summary: `YouTube e "${searchQuery}" search korlo`,
        detail: cleaned,
      },
      openAgentTab: true,
    };
  }

  // Instagram multi-step: "Instagram kholo - Niche scroll koro - Valo lagle like koro"
  if (lower.includes('instagram') && lower.includes('scroll') && lower.includes('like')) {
    performLocalEphemeralScroll('down', 1);
    const trace: ScreenStepTrace[] = [
      { label: '1. Instagram khulbo', screenLabel: 'Instagram Opened', cursorX: 50, cursorY: 50 },
      { label: '2. Aste aste niche scroll korbo', screenLabel: 'Scrolling Reels/Feed', cursorX: 50, cursorY: 66 },
      { label: '3. Like permission jiggasa korbo', screenLabel: 'Waiting for Like OK', cursorX: 16, cursorY: 72 },
    ];
    return {
      handled: true,
      reply: 'Instagram khule niche scroll korlam Boss — Boss eita like korbo? (2 bar "Haan" bolo)',
      toast: 'Instagram ready — Like confirmation lagbe',
      modelTag: 'screen-multistep-instagram',
      nextScreenControl: {
        ...sc,
        activeApp: 'Instagram',
        activeSubView: 'Feed · Ready to Like?',
        bottomButtons: ['Home', 'Search', 'Reels', 'Shop', 'Profile'],
        scrollPosition: sc.scrollPosition + 1,
        lastStepTrace: trace,
        cursorX: 16,
        cursorY: 72,
        pendingConfirmation: {
          type: 'like_post',
          targetApp: 'Instagram',
          promptText: 'Boss eita like korbo? (2 bar "Haan" bolo)',
          confirmCount: 0,
          requiredConfirms: 2,
        },
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'Instagram', av.previousApp),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
      activityLog: {
        type: 'app',
        summary: 'Instagram khule scroll korlo',
        detail: cleaned,
      },
    };
  }

  // SCREEN DEKHA ("Screen dekho", "Screen e ki ache?", "Ekhane ki ache?", "Eita poro")
  const asksScreenView =
    /(screen\s*dekho|screen\s*dekh|screen\s*er\s*photo|screenshot)/.test(lower);
  const asksWhatsOnScreen =
    /(ekhane|screen\s*e)\s*ki\s*(ki\s*)?(ache|ase|dekhay|choltase)/.test(lower);
  const asksReadScreen =
    /(eita|eta|screen(\s*er)?\s*(lekha|text))\s*(pore\s*sunao|poro|read)/.test(lower) ||
    lower === 'poro';

  if (asksScreenView || asksWhatsOnScreen || asksReadScreen) {
    if (!sc.screenViewEnabled) {
      return {
        handled: true,
        reply: 'Boss "Screen Dekhte Parbe" toggle OFF ache — Settings theke ON kore dao, tarpor ami screen dekhte parbo!',
        toast: 'Screen Dekha OFF ache Boss!',
        modelTag: 'screen-view-disabled',
        nextScreenControl: sc,
      };
    }

    const domSafe = readSafeDomTextWithoutPasswords();
    if (asksReadScreen) {
      const bnPart = sc.screenReadableTextBn || describeCurrentScreen(sc, av);
      const enPart =
        domSafe.enText || sc.screenReadableTextEn || `${sc.activeApp} screen active.`;
      return {
        handled: true,
        reply: `Screen er lekha porchi Boss (100% phone er vitore, kono photo save/upload nai): Bangla: ${bnPart} | English: ${enPart}`,
        toast: 'Reading screen locally (Bangla + English)',
        modelTag: 'screen-reader-local',
        nextScreenControl: {
          ...sc,
          lastPrivacyClearedAt: `Ephemeral frame wiped @ ${nowStr} (Local Only)`,
        },
      };
    }

    const summary = describeCurrentScreen(sc, av);
    return {
      handled: true,
      reply: `${summary}. (Screen snapshot shudhu ekhon dekhe sathe sathe delete kore disi — 100% private Boss!)`,
      toast: 'Screen dekhe photo delete kore disi (Local Only)',
      modelTag: 'screen-vision-local',
      nextScreenControl: {
        ...sc,
        lastPrivacyClearedAt: `Ephemeral frame wiped @ ${nowStr} (Local Only)`,
      },
    };
  }

  // WhatsApp Message Composition — MUST ASK PERMISSION + 2x Haan!
  const isWhatsAppMsgCmd =
    lower.includes('whatsapp') &&
    /(likho|pathao|msg|message|bolo|bol)/.test(lower);
  if (isWhatsAppMsgCmd) {
    const recipientMatch =
      cleaned.match(/whatsapp\s+e\s+([a-z0-9\s]+?)\s+(?:ke|ko)\s+(?:likho|msg|message|pathao)/i) ||
      cleaned.match(/([a-z0-9]+)\s+(?:ke|ko)\s+(?:whatsapp|msg|message)/i);
    let recipient = recipientMatch?.[1]?.trim() || 'Rafi';
    if (/kauke|karo|friend/i.test(recipient)) {
      recipient = 'Rafi';
    }
    const textAfterDash = cleaned.match(/[-–:]\s*(.+)$/)?.[1]?.trim();
    const afterKeyword = cleaned.match(/(?:likho|pathao)\s+(?:[-–:]\s*)?(.+)$/i)?.[1]?.trim();
    const typedText =
      textAfterDash ||
      (afterKeyword && !/^msg$/i.test(afterKeyword) ? afterKeyword : '') ||
      'Kalke asbo';

    const trace: ScreenStepTrace[] = [
      { label: '1. WhatsApp khullam', screenLabel: 'WhatsApp Opened', cursorX: 38, cursorY: 42 },
      { label: `2. ${recipient} ke khujlam`, screenLabel: `Found ${recipient}`, cursorX: 48, cursorY: 20 },
      { label: `3. Box e likhlam: "${typedText}"`, screenLabel: `Draft Ready: "${typedText}"`, cursorX: 52, cursorY: 88 },
      { label: '4. Wait for Boss 2x Haan Permission', screenLabel: 'Awaiting 2x Haan', cursorX: 88, cursorY: 88 },
    ];

    return {
      handled: true,
      reply: `WhatsApp khule ${recipient} er box e "${typedText}" likhe rakhsi Boss — Boss pathabo? Haan bolle pathabo! (2 bar "Haan" bolba)`,
      toast: `Draft Ready (${recipient}) — 2x Haan Permission lagbe`,
      modelTag: 'screen-whatsapp-draft-confirm',
      nextScreenControl: {
        ...sc,
        activeApp: 'WhatsApp',
        activeSubView: `Chat: ${recipient} (Draft Ready)`,
        bottomButtons: ['Emoji', 'Attach', 'Send'],
        draftRecipient: recipient,
        typedDraft: typedText,
        lastStepTrace: trace,
        cursorX: 52,
        cursorY: 88,
        pendingConfirmation: {
          type: 'send_whatsapp',
          targetApp: 'WhatsApp',
          recipient,
          draftText: typedText,
          promptText: `Boss pathabo? Haan bolle pathabo! (${recipient}: "${typedText}")`,
          confirmCount: 0,
          requiredConfirms: 2,
        },
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'WhatsApp', av.previousApp),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
    };
  }

  // SEARCH & DIRECT TYPING
  const searchTypeMatch =
    cleaned.match(/search\s+(?:box\s*)?(?:e|te)\s*(?:likho)?\s*[-–:]?\s*(.+)/i) ||
    cleaned.match(/search\s+(?:e|te)\s+(.+?)\s+likho/i);
  if (searchTypeMatch) {
    let query = searchTypeMatch[1].replace(/\blikho\b/gi, '').replace(/^[-–:\s]+/, '').trim();
    if (!query) query = 'Devil AI';
    const trace: ScreenStepTrace[] = [
      { label: '1. Search box e tap korlam', screenLabel: 'Search Input Active', cursorX: 50, cursorY: 14 },
      { label: `2. "${query}" likhlam`, screenLabel: `Typed "${query}"`, cursorX: 50, cursorY: 14 },
      { label: '3. Enter chaplam', screenLabel: `Search: ${query}`, cursorX: 90, cursorY: 14 },
    ];
    return {
      handled: true,
      reply: `Search box e tap kore "${query}" likhe Enter chaplam Boss!`,
      toast: `Search: "${query}"`,
      modelTag: 'screen-type-search',
      nextScreenControl: {
        ...sc,
        activeSubView: `Search Results: "${query}"`,
        searchQuery: query,
        typedDraft: query,
        lastStepTrace: trace,
        cursorX: 50,
        cursorY: 14,
        lastTapLabel: 'Search Box',
      },
      activityLog: {
        type: 'app',
        summary: `Search e "${query}" likhlo`,
        detail: cleaned,
      },
    };
  }

  const directTypeMatch = cleaned.match(/ekhane\s+likho\s*[-–:]?\s*(.+)/i);
  if (directTypeMatch) {
    const val = directTypeMatch[1].trim();
    return {
      handled: true,
      reply: `Likhe disi Boss: "${val}"`,
      toast: `Typed: "${val}"`,
      modelTag: 'screen-type-direct',
      nextScreenControl: {
        ...sc,
        typedDraft: val,
        activeSubView: `Typed: "${val}"`,
        cursorX: 50,
        cursorY: 60,
        lastTapLabel: 'Text Field',
      },
    };
  }

  // SCROLL KORA
  if (/^(thamo|stop|stop scroll|tham|ruko)$/i.test(lower) || lower.includes('scroll thamo')) {
    return {
      handled: true,
      reply: 'Thik ache Boss - Theme gesi!',
      toast: 'Scroll stopped',
      modelTag: 'screen-scroll-stop',
      nextScreenControl: { ...sc, isScrolling: false },
    };
  }

  if (/(aro\s+niche\s+(jao|scroll)|niche\s+aro)/.test(lower)) {
    performLocalEphemeralScroll('down', 2);
    return {
      handled: true,
      reply: 'Thik ache Boss - Aste aste aro 2 bar niche scroll korlam!',
      toast: 'Scrolled down 2x (Slow)',
      modelTag: 'screen-scroll-down-2x',
      nextScreenControl: {
        ...sc,
        scrollPosition: sc.scrollPosition + 2,
        isScrolling: false,
        cursorX: 50,
        cursorY: 72,
      },
    };
  }

  if (/(niche\s+scroll|scroll\s+down|niche\s+namo)/.test(lower)) {
    const gentleApp = sc.activeApp === 'YouTube' || sc.activeApp === 'Instagram';
    performLocalEphemeralScroll('down', 1);
    return {
      handled: true,
      reply: gentleApp
        ? `${sc.activeApp} e aste aste niche scroll korlam Boss - Jate tui dekhte paris!`
        : `${sc.activeApp} e niche scroll korlam Boss!`,
      toast: `Scrolled down (${sc.activeApp})`,
      modelTag: 'screen-scroll-down',
      nextScreenControl: {
        ...sc,
        scrollPosition: sc.scrollPosition + 1,
        isScrolling: false,
        cursorX: 50,
        cursorY: 70,
      },
    };
  }

  if (/(upore\s+scroll|scroll\s+up|upore\s+otho)/.test(lower)) {
    performLocalEphemeralScroll('up', 1);
    return {
      handled: true,
      reply: `${sc.activeApp} e upore scroll korlam Boss!`,
      toast: `Scrolled up (${sc.activeApp})`,
      modelTag: 'screen-scroll-up',
      nextScreenControl: {
        ...sc,
        scrollPosition: Math.max(0, sc.scrollPosition - 1),
        isScrolling: false,
        cursorX: 50,
        cursorY: 28,
      },
    };
  }

  // TAP KORA
  if (lower.includes('tap kor') || lower.includes('click kor')) {
    if (/^(tap\s*kor(o)?|button\s*e\s*tap\s*kor(o)?|ekta\s*tap\s*kor(o)?)$/i.test(lower)) {
      return {
        handled: true,
        reply: 'Boss konta? Dan er ta naki Bam er ta?',
        modelTag: 'screen-tap-ambiguous',
        nextScreenControl: sc,
      };
    }

    let cursorX = 50;
    let cursorY = 50;
    let targetDesc = 'Eita';

    if (/dan\s*dike|right/.test(lower)) {
      cursorX = 82;
      cursorY = 52;
      targetDesc = 'Dan dike';
    } else if (/bam\s*dike|left/.test(lower)) {
      cursorX = 18;
      cursorY = 52;
      targetDesc = 'Bam dike';
    } else if (/upor(e)?|top/.test(lower)) {
      cursorX = 50;
      cursorY = 16;
      targetDesc = 'Upore';
    } else if (/nich(e)?|bottom/.test(lower)) {
      cursorX = 50;
      cursorY = 86;
      targetDesc = 'Niche';
    } else if (/video/.test(lower)) {
      cursorX = 50;
      cursorY = 38;
      targetDesc = 'Video player';
    } else if (/eita|eta|ekhane|oi\s*button/.test(lower)) {
      cursorX = 52;
      cursorY = 54;
      targetDesc = 'Eita';
    }

    return {
      handled: true,
      reply: `Thik ache Boss - ${targetDesc} te tap kore disi! (kono beep chara)`,
      toast: `Tapped: ${targetDesc}`,
      modelTag: 'screen-tap-silent',
      nextScreenControl: {
        ...sc,
        cursorX,
        cursorY,
        lastTapLabel: targetDesc,
        isVideoPlaying: targetDesc === 'Video player' ? true : sc.isVideoPlaying,
      },
    };
  }

  // Chrome search: "Chrome e 'Devil AI' search koro"
  const chromeSearchMatch = cleaned.match(/chrome\s+e\s+['"]?(.+?)['"]?\s+search\s+kor/i);
  if (chromeSearchMatch) {
    const query = chromeSearchMatch[1].trim();
    return {
      handled: true,
      reply: `Chrome khule "${query}" search korlam Boss!`,
      toast: `Chrome Search: ${query}`,
      modelTag: 'screen-app-chrome',
      nextScreenControl: {
        ...sc,
        activeApp: 'Chrome',
        activeSubView: `Google Search: "${query}"`,
        isVideoPlaying: false,
        bottomButtons: defaultButtonsForApp('Chrome'),
        searchQuery: query,
        typedDraft: query,
        cursorX: 50,
        cursorY: 18,
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'Chrome', av.previousApp),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
      activityLog: {
        type: 'app',
        summary: `Chrome e "${query}" search korlo`,
        detail: cleaned,
      },
    };
  }

  // Instagram Reels
  if (lower.includes('instagram') && (lower.includes('kholo') || lower.includes('open') || lower.includes('reels'))) {
    const reelsWanted = lower.includes('reels');
    return {
      handled: true,
      reply: reelsWanted ? 'Instagram khule Reels e chole gelam Boss!' : 'Instagram khullam Boss!',
      toast: reelsWanted ? 'Instagram Reels Opened!' : 'Instagram Opened!',
      modelTag: 'screen-app-instagram',
      nextScreenControl: {
        ...sc,
        activeApp: 'Instagram',
        activeSubView: reelsWanted ? 'Reels Feed · Short Videos' : 'Home Feed',
        isVideoPlaying: reelsWanted,
        bottomButtons: defaultButtonsForApp('Instagram'),
        cursorX: reelsWanted ? 50 : 20,
        cursorY: 88,
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'Instagram', av.previousApp),
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
      activityLog: {
        type: 'app',
        summary: reelsWanted ? 'Instagram Reels khullo' : 'Instagram khullo',
        detail: cleaned,
      },
    };
  }

  // Direct WhatsApp open / search
  if (lower.includes('whatsapp') && (/(kholo|open|chalu)/.test(lower) || lower.includes('search'))) {
    const contactSearch = cleaned.match(/whatsapp\s+(?:kholo|open)\s+([a-z0-9\s]+?)\s+(?:ke\s+)?search/i);
    const contactName = contactSearch?.[1]?.trim();
    return {
      handled: true,
      reply: contactName
        ? `WhatsApp khullam Boss! ${contactName} ke search kore chat open korlam!`
        : `${sc.activeApp !== 'WhatsApp' ? `${sc.activeApp} theke ber hoye ` : ''}WhatsApp khullam Boss!`,
      toast: contactName ? `WhatsApp -> ${contactName}` : 'WhatsApp Opened!',
      modelTag: 'screen-app-whatsapp',
      nextScreenControl: {
        ...sc,
        activeApp: 'WhatsApp',
        activeSubView: contactName ? `Chat: ${contactName}` : 'Chats List · Ready',
        isVideoPlaying: false,
        bottomButtons: defaultButtonsForApp('WhatsApp'),
        draftRecipient: contactName || sc.draftRecipient,
        searchQuery: contactName || sc.searchQuery,
        cursorX: contactName ? 45 : 35,
        cursorY: contactName ? 36 : 42,
      },
      nextAlwaysOnVoice: av
        ? {
            ...av,
            previousApp: nextPrevApp(sc.activeApp, 'WhatsApp', av.previousApp),
            appMinimized: false,
            lastVoiceActivityAt: Date.now(),
          }
        : undefined,
      activityLog: {
        type: 'app',
        summary: contactName ? `WhatsApp khullo (${contactName})` : 'WhatsApp khullo',
        detail: cleaned,
      },
    };
  }

  // Generic "<AppName> kholo / open" (YouTube, WhatsApp, Instagram, Chrome, Facebook, Note, Gallery, Settings, Game)
  const genericOpenMatch = cleaned.match(
    /^([a-z0-9\s]{2,24}?)\s+(?:kholo|open|chalu\s*koro|run\s*koro)$/i
  );
  if (genericOpenMatch) {
    const requested = genericOpenMatch[1].trim();
    const reqLower = requested.toLowerCase();

    const matchedInstalled = INSTALLED_APPS.find((a) =>
      a.aliases.some((al) => reqLower.includes(al))
    );
    if (matchedInstalled) {
      const fromOtherApp =
        sc.activeApp !== matchedInstalled.name && sc.activeApp !== 'Home Launcher';
      const urlMap: Partial<Record<ScreenViewportApp, string>> = {
        YouTube: 'https://www.youtube.com',
        WhatsApp: 'https://wa.me/',
        Instagram: 'https://www.instagram.com',
        Chrome: 'https://www.google.com',
        Facebook: 'https://www.facebook.com',
      };
      const targetUrl = urlMap[matchedInstalled.name];
      return {
        handled: true,
        reply: `${fromOtherApp ? `${sc.activeApp} theke ` : ''}${matchedInstalled.name} khullam Boss!`,
        toast: `${matchedInstalled.name} Opened!`,
        modelTag: `screen-app-${matchedInstalled.key}`,
        externalIntent: targetUrl
          ? { url: targetUrl, label: `Open ${matchedInstalled.name}` }
          : undefined,
        nextScreenControl: {
          ...sc,
          activeApp: matchedInstalled.name,
          activeSubView:
            matchedInstalled.name === 'YouTube'
              ? 'Home Feed · 1 Video Playing'
              : matchedInstalled.name === 'Note'
              ? `Notes (${av?.notes?.length || 0})`
              : `${matchedInstalled.name} Active`,
          isVideoPlaying: matchedInstalled.name === 'YouTube',
          bottomButtons: defaultButtonsForApp(matchedInstalled.name),
          cursorX: 50,
          cursorY: 45,
        },
        nextAlwaysOnVoice: av
          ? {
              ...av,
              previousApp: nextPrevApp(sc.activeApp, matchedInstalled.name, av.previousApp),
              appMinimized: false,
              lastVoiceActivityAt: Date.now(),
            }
          : undefined,
        activityLog: {
          type: 'app',
          summary: `${matchedInstalled.name} khullo`,
          detail: cleaned,
        },
      };
    }

    if (
      !BUILTIN_UTILITY_APPS.has(reqLower) &&
      !/(chat|brain|history|profile|sketch|website|forge|lab|agent|triggers|keyboard|rooms|maps)/i.test(
        reqLower
      )
    ) {
      return {
        handled: true,
        reply: `Boss eita phone e nai (${requested}) - Play Store theke namabo?`,
        toast: `${requested} missing — Play Store?`,
        modelTag: 'screen-app-missing',
        nextScreenControl: {
          ...sc,
          pendingConfirmation: {
            type: 'play_store_install',
            targetApp: requested,
            promptText: `Boss eita phone e nai - Play Store theke namabo?`,
            confirmCount: 0,
            requiredConfirms: 1,
          },
        },
      };
    }
  }

  return null;
}
