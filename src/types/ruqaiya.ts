export type NavTab =
  | 'home'
  | 'chat'
  | 'history'
  | 'settings'
  | 'owner'
  | 'profile'
  | 'sketch'
  | 'forge'
  | 'write'
  | 'brain'
  | 'agent'
  | 'lab'
  | 'triggers'
  | 'keyboard'
  | 'rooms'
  | 'maps';

export type OrbStyle =
  | 'Neon ring'
  | 'Classic'
  | 'Galaxy'
  | 'Solar'
  | 'Crystal'
  | 'Ocean'
  | 'Lava'
  | 'Aurora'
  | 'Plasma'
  | 'Glass'
  | 'Pulse'
  | 'Minimal'
  | 'Archer';

export type PersonalityType =
  | 'Professional'
  | 'Funny'
  | 'Companion'
  | 'GF Mode'
  | 'Teacher'
  | 'Developer'
  | 'Hungry'
  | 'Nautanki'
  | 'Custom';

export type MoodType = 'GF' | 'Normal' | 'Friendly' | 'Serious';
export type LanguageType = 'Auto' | 'Bangla' | 'Hinglish' | 'English';
export type ThemeMode = 'Dark' | 'Light' | 'System';
export type HomeBgPreset = 'Dark' | 'Purple' | 'Blue' | 'Pink' | 'Custom';

export interface VoicePreset {
  id: number;
  name: string;
  lang: string;
  pitch: number;
  rate: number;
}

export interface OwnerProfile {
  name: string;
  username: string;
  email: string;
  bio: string;
  avatarUrl: string;
  uid?: string;
  isDemoLogin?: boolean;
  pinEnabled: boolean;
  pinCode: string;
  isLoggedIn: boolean;
  loginMethod: 'google' | 'email' | 'guest';
}

export interface FirebaseUserConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  clientId: string;
}

export interface AssistantConfig {
  name: string;
  avatarUrl: string;
  voiceId: number;
  personality: PersonalityType;
  customPersonalityPrompt: string;
  language: LanguageType;
  greeting: string;
  mood: MoodType;
  responseStyle: 'Balanced' | 'Concise' | 'Detailed';
  speechSpeed: number;
  voiceVolume: number;
}

export interface HomeConfig {
  portraitUrl: string;
  bgPreset: HomeBgPreset;
  customBgColor: string;
  orbStyle: OrbStyle;
  headlineLeft: string;
  headlineRight: string;
  showCards: {
    chat: boolean;
    createImage: boolean;
    write: boolean;
  };
  showQuickActions: {
    openApp: boolean;
    callSomeone: boolean;
    sendMessage: boolean;
    buildWebsite: boolean;
    sketchPhoto: boolean;
    talkToRuqaiya: boolean;
    askAnything: boolean;
  };
  reduceMotion: boolean;
  theme: ThemeMode;
}

export interface AppToggles {
  micOn: boolean;
  voiceOn: boolean;
  notificationsOn: boolean;
  autoTapOn: boolean;
  screenLiveOn: boolean;
  floatingOrbOn: boolean;
  floatingAvatarOn: boolean;
  listeningGlowOn: boolean;
  listenOnOpen: boolean;
  triggersOn: boolean;
  voiceKeyboardOn: boolean;
  broadcastRoomsOn: boolean;
  memoryOn: boolean;
  onlineLearningOn: boolean;
  fullAgentOn: boolean;
  wakeWordOn: boolean;
  devilBrainOn: boolean;
  selfLearningOn: boolean;
  termuxAgentOn: boolean;
  codingAgentOn: boolean;
  pcConnectOn: boolean;
  pcControlOn: boolean;
  fileControlOn: boolean;
  internetAgentOn: boolean;
  labModeOn: boolean;
  attackLearnOn: boolean;
  defenseLearnOn: boolean;
  defenderModeOn: boolean;
}

export interface WakeSettings {
  heyRuqaiya: boolean;
  ruqaiyaOnly: boolean;
  heyBoss: boolean;
  wakeSound: boolean;
  wakeToast: boolean;
  wakeVibration: boolean;
  sensitivity: 'Low' | 'Medium' | 'High';
  language: LanguageType;
  batteryGuard: boolean;
}

export interface KeyConfig {
  customGeminiKey: string;
  groqKeysRaw: string;
  preferredProvider: 'auto' | 'gemini' | 'groq';
  detectedProvider: string;
  activeGeminiModel: string;
  activeGroqModel: string;
}

export interface SystemCheckItem {
  id:
    | 'mic'
    | 'voice'
    | 'internet'
    | 'memory'
    | 'battery_permissions'
    | 'features'
    | 'app_health'
    | 'hacking_teacher';
  step: number;
  label: string;
  ok: boolean;
  statusText: string;
  detail: string;
  fixType?: 'enable_mic' | 'elevenlabs_settings' | 'enable_memory' | 'enable_permissions';
}

export interface SystemCheckReport {
  id: string;
  checkedAt: string;
  problemCount: number;
  summarySpeech: string;
  totalFeatures: number;
  onFeatures: number;
  offFeatures: number;
  items: SystemCheckItem[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelUsed?: string;
  systemCheckReport?: SystemCheckReport;
}

export interface ConversationThread {
  id: string;
  title: string;
  preview: string;
  timeLabel: string;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  key: string;
  value: string;
  createdAt: string;
}

export interface LearnedItem {
  id: string;
  topic: string;
  detail: string;
  source: 'auto' | 'manual';
  createdAt: string;
}

export interface HabitItem {
  id: string;
  pattern: string;
  timeHint: string;
  count: number;
}

export interface ActionHistoryItem {
  id: string;
  action: string;
  detail: string;
  timestamp: string;
  undoSnapshot?: string;
  undone?: boolean;
}

export interface SketchRecord {
  id: string;
  title: string;
  dataUrl: string;
  createdAt: string;
}

export interface WebsiteRecord {
  id: string;
  description: string;
  html: string;
  createdAt: string;
}

export interface TriggerRule {
  id: string;
  event: 'Phone unlocked' | 'Charger' | 'Battery low' | 'WiFi' | 'WhatsApp Notification';
  sayLine: string;
  enabled: boolean;
}

export interface VoiceRoom {
  id: string;
  name: string;
  host: string;
  category: 'invitations' | 'active' | 'mine';
  participants: number;
  isLive: boolean;
}

export interface ContactItem {
  id: string;
  name: string;
  alias: string;
  phone: string;
}

export interface PermissionItem {
  id: string;
  name: string;
  description: string;
  allowed: boolean;
}

export interface ToastNotice {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning';
}

export interface HackingLessonHistoryItem {
  day: number;
  title: string;
  score: number;
  completedAt: string;
}

export interface HackingTeacherState {
  enabled: boolean;
  pythonLevel: number;
  currentDay: number;
  completedDays: number[];
  lastPromptDate: string;
  lessonHistory: HackingLessonHistoryItem[];
}

export interface ElevenLabsConfig {
  enabled: boolean;
  apiKey: string;
  voiceId: string;
  stability: number;
  similarityBoost: number;
  style: number;
}

export type BossFeeling =
  | 'Khusi'
  | 'Mon Kharap'
  | 'Rag'
  | 'Tension'
  | 'Boring'
  | 'Curious'
  | 'Care'
  | 'Boss Mode'
  | 'Normal';

export type DevilMood = 'Khusi' | 'Mon Kharap' | 'Rag' | 'Boring' | 'Excited';

export interface FeelingEngineState {
  bossFeelingEnabled: boolean;
  devilFeelingEnabled: boolean;
  bossFeeling: BossFeeling;
  devilMood: DevilMood;
  happinessScore: number;
  lastInteractionAt: number;
  lastInteractionDateKey: string;
  ragStartedAt: number | null;
  boredAnnouncedAt: number | null;
  lastNormalizedInput: string;
  repeatMistakeCount: number;
}

export interface ShortMemoryEntry {
  id: string;
  text: string;
  dateKey: string;
  timeLabel: string;
  mood: 'Khusi' | 'Mon kharap' | 'Rag' | 'Normal';
  bossFeeling?: BossFeeling;
  feelingLabel?: string;
  category: 'chat' | 'voice' | 'note';
}

export interface LongMemoryEntry {
  id: string;
  key: string;
  value: string;
  statement: string;
  category: 'identity' | 'preference' | 'habit' | 'relationship' | 'fact';
  polarity: 'like' | 'dislike' | 'neutral';
  dateKey: string;
  timeLabel: string;
  pinned?: boolean;
}

export interface SkillMemoryEntry {
  id: string;
  triggerPhrase: string;
  skillName: string;
  howToRun: string;
  usedCount: number;
  dateKey: string;
  timeLabel: string;
}

export interface BrainActivityEntry {
  id: string;
  type: 'chat' | 'app' | 'call' | 'lesson' | 'system_check' | 'settings';
  summary: string;
  detail: string;
  dateKey: string;
  timeLabel: string;
}

export interface DailyDigestEntry {
  id: string;
  dateKey: string;
  summary: string;
  mood: 'Khusi' | 'Mon kharap' | 'Rag' | 'Normal';
  nextPlan: string;
  learnedCount: number;
  powerAfter: number;
}

export interface DevilBrainCore {
  shortMemory: ShortMemoryEntry[];
  longMemory: LongMemoryEntry[];
  skillMemory: SkillMemoryEntry[];
  activityLog: BrainActivityEntry[];
  dailyReports: DailyDigestEntry[];
  powerPercent: number;
  todayDateKey: string;
  todayLearnedCount: number;
  todayPowerGain: number;
  lastDigestDate: string;
  fullPowerAnnounced: boolean;
}

export type ScreenViewportApp =
  | 'YouTube'
  | 'WhatsApp'
  | 'Instagram'
  | 'Chrome'
  | 'Facebook'
  | 'Note'
  | 'Gallery'
  | 'Settings'
  | 'Game'
  | 'Lock Screen'
  | 'Home Launcher'
  | 'Play Store';

export interface ScreenPendingAction {
  type:
    | 'send_whatsapp'
    | 'like_post'
    | 'play_store_install'
    | 'send_money'
    | 'delete_item'
    | 'make_call';
  targetApp: string;
  recipient?: string;
  draftText?: string;
  promptText: string;
  confirmCount?: number;
  requiredConfirms?: number;
}

export interface ScreenStepTrace {
  label: string;
  screenLabel: string;
  cursorX: number;
  cursorY: number;
}

export interface NoteItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface AlarmItem {
  id: string;
  timeLabel: string;
  active: boolean;
  createdAt: string;
}

export interface AlwaysOnVoiceState {
  backgroundMicOn: boolean;
  heyRuqaiyaWakeOn: boolean;
  accessibilityServiceName: string;
  lowPowerMode: boolean;
  localOnlyPrivacy: boolean;
  isAwake: boolean;
  silencedUntil: number | null;
  askReenablePending: boolean;
  lastVoiceActivityAt: number;
  previousApp: ScreenViewportApp | null;
  appMinimized: boolean;
  notes: NoteItem[];
  alarms: AlarmItem[];
}

export interface ScreenControlState {
  screenViewEnabled: boolean;
  accessibilityConnected: boolean;
  activeApp: ScreenViewportApp;
  activeSubView: string;
  isVideoPlaying: boolean;
  videoTitle: string;
  bottomButtons: string[];
  searchQuery: string;
  typedDraft: string;
  draftRecipient: string;
  scrollPosition: number;
  isScrolling: boolean;
  cursorX: number;
  cursorY: number;
  lastTapLabel: string;
  screenReadableTextBn: string;
  screenReadableTextEn: string;
  pendingConfirmation: ScreenPendingAction | null;
  lastStepTrace: ScreenStepTrace[];
  lastPrivacyClearedAt: string;
}

export interface RuqaiyaState {
  owner: OwnerProfile;
  assistant: AssistantConfig;
  home: HomeConfig;
  toggles: AppToggles;
  wake: WakeSettings;
  keys: KeyConfig;
  conversations: ConversationThread[];
  activeConversationId: string;
  memories: MemoryItem[];
  learned: LearnedItem[];
  habits: HabitItem[];
  actionHistory: ActionHistoryItem[];
  sketches: SketchRecord[];
  websites: WebsiteRecord[];
  triggers: TriggerRule[];
  rooms: VoiceRoom[];
  contacts: ContactItem[];
  permissions: PermissionItem[];
  brainStats: {
    thinkingEnabled: boolean;
    emotionEnabled: boolean;
    autoHabitEnabled: boolean;
  };
  hackingTeacher: HackingTeacherState;
  elevenLabs: ElevenLabsConfig;
  firebaseConfig: FirebaseUserConfig;
  devilBrain: DevilBrainCore;
  feelings: FeelingEngineState;
  screenControl: ScreenControlState;
  alwaysOnVoice: AlwaysOnVoiceState;
}
