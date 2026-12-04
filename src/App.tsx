import React from 'react';
import {
  Brain,
  Clock,
  Crown,
  Globe,
  Home,
  Keyboard,
  MapPin,
  MessageSquare,
  Mic,
  PenLine,
  PenTool,
  Radio,
  Settings,
  Shield,
  Smartphone,
  User,
  Zap,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { AgentView, AttackDefenseLabView } from './components/AgentAndLabView';
import { ChatView, HistoryView } from './components/ChatAndHistoryView';
import { DevilBrainView } from './components/DevilBrainView';
import {
  BroadcastRoomsView,
  MapsView,
  TriggersView,
  VoiceKeyboardView,
} from './components/FeaturesSuiteView';
import { HomeView } from './components/HomeView';
import { OwnerControlView } from './components/OwnerControlView';
import { ProfileView, SettingsView } from './components/SettingsAndProfileView';
import { SketchStudio } from './components/SketchStudio';
import { SystemCheckModalOverlay } from './components/SystemCheckCard';
import { ToastAndOverlays } from './components/ToastAndOverlays';
import { WebsiteForge } from './components/WebsiteForge';
import { WriteStudio } from './components/WriteStudio';
import { RuqaiyaProvider, useRuqaiya } from './context/RuqaiyaContext';
import type { NavTab } from './types/ruqaiya';

const SIDEBAR_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'sketch', label: 'Sketch Studio', icon: PenTool },
  { id: 'forge', label: 'Website Forge', icon: Globe },
  { id: 'write', label: 'Write Studio', icon: PenLine },
  { id: 'brain', label: 'Devil Brain', icon: Brain },
  { id: 'agent', label: 'Phone Agent', icon: Smartphone },
  { id: 'lab', label: 'Attack & Defense Lab', icon: Shield },
  { id: 'triggers', label: 'Triggers', icon: Zap },
  { id: 'keyboard', label: 'Voice Keyboard', icon: Keyboard },
  { id: 'rooms', label: 'Voice Rooms', icon: Radio },
  { id: 'maps', label: 'Maps', icon: MapPin },
  { id: 'profile', label: 'Boss Profile', icon: User },
  { id: 'owner', label: 'Owner Control', icon: Crown },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_SHORTCUTS: Array<{ id: NavTab; label: string }> = [
  { id: 'owner', label: 'Owner Control' },
  { id: 'sketch', label: 'Sketch' },
  { id: 'forge', label: 'Web Forge' },
  { id: 'write', label: 'Write' },
  { id: 'brain', label: 'Devil Brain' },
  { id: 'agent', label: 'Agent' },
  { id: 'lab', label: 'Defense Lab' },
  { id: 'triggers', label: 'Triggers' },
  { id: 'keyboard', label: 'Keyboard' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'maps', label: 'Maps' },
  { id: 'profile', label: 'Profile' },
];

const RuqaiyaShell: React.FC = () => {
  const { state, activeTab, setActiveTab, setLiveVoiceOpen } = useRuqaiya();

  const renderActiveScreen = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView />;
      case 'chat':
        return <ChatView />;
      case 'history':
        return <HistoryView />;
      case 'sketch':
        return <SketchStudio />;
      case 'forge':
        return <WebsiteForge />;
      case 'write':
        return <WriteStudio />;
      case 'brain':
        return <DevilBrainView />;
      case 'agent':
        return <AgentView />;
      case 'lab':
        return <AttackDefenseLabView />;
      case 'triggers':
        return <TriggersView />;
      case 'keyboard':
        return <VoiceKeyboardView />;
      case 'rooms':
        return <BroadcastRoomsView />;
      case 'maps':
        return <MapsView />;
      case 'profile':
        return <ProfileView />;
      case 'owner':
        return <OwnerControlView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#08070e] text-slate-100">
      <div className="mx-auto flex max-w-[1440px] gap-6 lg:p-6">
        {/* Desktop Navigation Rail */}
        <aside className="hidden w-64 shrink-0 flex-col justify-between rounded-3xl border border-white/10 bg-[#0f0d19] p-4 lg:flex lg:sticky lg:top-6 lg:h-[calc(100vh-48px)]">
          <div className="space-y-4 overflow-y-auto pr-1">
            <div className="flex items-center justify-between px-2 pt-1">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                RUQAIYA AI
              </span>
              <button
                type="button"
                onClick={() => setLiveVoiceOpen(true)}
                aria-label="Open Live Voice"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30"
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>

            <nav className="space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 p-2.5 text-left hover:bg-white/5"
          >
            <img
              src={state.owner.avatarUrl}
              alt={state.owner.name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{state.owner.name}</p>
              <p className="truncate text-[11px] text-slate-400">{state.owner.username}</p>
            </div>
          </button>
        </aside>

        {/* Main Content Column */}
        <div className="min-w-0 flex-1 pb-20 lg:pb-0">
          {/* Mobile Compact Sticky Top Bar (<56px height) */}
          <header className="sticky top-0 z-30 flex h-13 items-center justify-between gap-4 border-b border-white/10 bg-[#0b0914]/90 px-4 backdrop-blur-md lg:hidden">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              RUQAIYA AI
            </button>
            <span className="truncate text-xs font-medium text-slate-400">
              {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('owner')}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-600/20 px-2.5 text-xs font-semibold text-violet-200 whitespace-nowrap shrink-0"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>Boss</span>
            </button>
          </header>

          {/* Mobile Scrollable Studio Strip (non-sticky so viewport stays open) */}
          <div className="flex gap-2 overflow-x-auto px-4 pt-3 pb-1 lg:hidden">
            {MOBILE_SHORTCUTS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveTab(sc.id)}
                className={`min-h-[36px] shrink-0 rounded-xl border px-3 text-xs font-medium whitespace-nowrap ${
                  activeTab === sc.id
                    ? 'border-violet-400 bg-violet-600 text-white'
                    : 'border-white/10 bg-[#141222] text-slate-300'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <main className="p-3 sm:p-4 lg:p-0">{renderActiveScreen()}</main>
        </div>
      </div>

      {/* Mobile Fixed Bottom Nav (Home · Chat · Center Orb · History · Settings) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 items-center border-t border-white/10 bg-[#0b0914]/95 backdrop-blur-md lg:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'home' ? 'text-violet-300' : 'text-slate-400'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'chat' ? 'text-violet-300' : 'text-slate-400'
          }`}
        >
          <MessageSquare className="h-5 w-5" />
          <span>Chat</span>
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setLiveVoiceOpen(true)}
            aria-label="Live Voice Orb"
            className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-cyan-300/70 bg-gradient-to-br from-cyan-500 to-violet-600 text-white shadow-[0_0_20px_rgba(6,182,212,0.45)] active:scale-95"
          >
            <Mic className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'history' ? 'text-violet-300' : 'text-slate-400'
          }`}
        >
          <Clock className="h-5 w-5" />
          <span>History</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            activeTab === 'settings' ? 'text-violet-300' : 'text-slate-400'
          }`}
        >
          <Settings className="h-5 w-5" />
          <span>Settings</span>
        </button>
      </nav>

      <ToastAndOverlays />
      <SystemCheckModalOverlay />
    </div>
  );
};

export default function App() {
  return (
    <RuqaiyaProvider>
      <AuthGate>
        <RuqaiyaShell />
      </AuthGate>
    </RuqaiyaProvider>
  );
}
