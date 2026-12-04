import React, { useState } from 'react';
import {
  Copy,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { PERSONALITIES } from '../data/presets';
import type { PersonalityType } from '../types/ruqaiya';
import { speakWithRuqaiyaVoice } from '../utils/speech';
import { GoogleFourColorMicIcon } from './RuqaiyaOrb';
import { SystemCheckReportCard } from './SystemCheckCard';

export const ChatView: React.FC = () => {
  const {
    state,
    updateState,
    sendChatMessage,
    regenerateLastReply,
    isThinking,
    notify,
    setVoiceSheetOpen,
  } = useRuqaiya();

  const [input, setInput] = useState('');
  const activeThread =
    state.conversations.find((c) => c.id === state.activeConversationId) ||
    state.conversations[0];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking) return;
    const text = input;
    setInput('');
    await sendChatMessage(text, 'chat');
  };

  const handleCopy = (text: string) => {
    void navigator.clipboard?.writeText(text);
    notify('Copy hoye gese');
  };

  const handleSpeak = (text: string) => {
    speakWithRuqaiyaVoice(text, {
      voiceId: state.assistant.voiceId,
      speedMultiplier: state.assistant.speechSpeed,
      volume: state.assistant.voiceVolume,
      enabled: true,
    });
  };

  return (
    <div className="flex h-[calc(100vh-140px)] min-h-[520px] flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#100e1a] lg:h-[calc(100vh-48px)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#141122] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <img
            src={state.assistant.avatarUrl}
            alt={state.assistant.name}
            referrerPolicy="no-referrer"
            className="h-10 w-10 rounded-full border border-violet-400/40 object-cover"
          />
          <div>
            <h2 className="font-display text-base font-bold text-white">
              {state.assistant.name} · Here to help
            </h2>
            <p className="text-xs text-slate-400">
              {state.assistant.personality} · Mood {state.assistant.mood} ·{' '}
              {state.toggles.devilBrainOn ? 'Devil Brain ON' : 'Standard Brain'}
            </p>
          </div>
        </div>

        <select
          aria-label="Personality selector"
          value={state.assistant.personality}
          onChange={(e) => {
            const nextP = e.target.value as PersonalityType;
            updateState(
              (prev) => ({
                ...prev,
                assistant: { ...prev.assistant, personality: nextP },
              }),
              `Personality change holo - ${nextP}`
            );
          }}
          className="min-h-[40px] rounded-xl border border-white/15 bg-black/40 px-3 text-xs font-medium text-slate-200 focus:border-violet-400 focus:outline-none"
        >
          {PERSONALITIES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
        {(activeThread?.messages || []).map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <img
                src={isUser ? state.owner.avatarUrl : state.assistant.avatarUrl}
                alt={isUser ? state.owner.name : state.assistant.name}
                referrerPolicy="no-referrer"
                className="h-8 w-8 shrink-0 rounded-full border border-white/15 object-cover"
              />
              <div
                className={`max-w-[88%] space-y-2 sm:max-w-[78%] ${
                  isUser ? 'items-end text-right' : 'items-start text-left'
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-gradient-to-br from-amber-700/80 to-amber-900/80 text-amber-50 border border-amber-500/30'
                      : 'bg-gradient-to-br from-violet-900/70 to-[#1a1530] text-slate-100 border border-violet-500/25'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  {msg.systemCheckReport && (
                    <SystemCheckReportCard report={msg.systemCheckReport} compact />
                  )}
                </div>

                <div
                  className={`flex items-center gap-2 text-[11px] text-slate-400 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <span className="tabular-nums">{msg.timestamp}</span>
                  {msg.modelUsed && (
                    <>
                      <span>·</span>
                      <span className="font-mono">{msg.modelUsed}</span>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.content)}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </button>
                  {!isUser && (
                    <>
                      <button
                        type="button"
                        onClick={regenerateLastReply}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Regenerate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.content)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
                      >
                        <Volume2 className="h-3 w-3" />
                        <span>Speak</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex items-center gap-2 text-xs text-violet-300">
            <span>{state.assistant.name} vabche Boss...</span>
          </div>
        )}
      </div>

      {/* Bottom Input */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-white/10 bg-[#141122] p-3 sm:p-4"
      >
        <button
          type="button"
          onClick={() => setVoiceSheetOpen(true)}
          aria-label="Voice input"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/10"
        >
          <GoogleFourColorMicIcon className="h-5 w-5" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Message ${state.assistant.name}`}
          className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-black/40 px-4 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isThinking}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};

export const HistoryView: React.FC = () => {
  const { state, updateState, setActiveTab, notify } = useRuqaiya();
  const [query, setQuery] = useState('');

  const filtered = state.conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.preview.toLowerCase().includes(query.toLowerCase())
  );

  const createNewConversation = () => {
    const id = `conv-${Date.now()}`;
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    updateState((prev) => ({
      ...prev,
      activeConversationId: id,
      conversations: [
        {
          id,
          title: `New Chat · ${timeLabel}`,
          preview: prev.assistant.greeting,
          timeLabel,
          messages: [
            {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: `${prev.assistant.greeting} — Bolo Boss, ki niye kotha bolbo?`,
              timestamp: timeLabel,
              modelUsed: 'devil-brain',
            },
          ],
        },
        ...prev.conversations,
      ],
    }));
    setActiveTab('chat');
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Conversations</h2>
          <p className="text-xs text-slate-400">
            {state.conversations.length} saved conversations · Stored locally on device
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={createNewConversation}
            className="flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>New Chat</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const freshId = `conv-${Date.now()}`;
              updateState(
                (prev) => ({
                  ...prev,
                  activeConversationId: freshId,
                  conversations: [
                    {
                      id: freshId,
                      title: 'Voice · Hello.',
                      preview: prev.assistant.greeting,
                      timeLabel: 'Now',
                      messages: [],
                    },
                  ],
                }),
                'History delete holo Boss!'
              );
            }}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete All</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-black/40 px-4">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search conversations"
          className="min-h-[44px] w-full bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
        />
      </div>

      <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-[#141222]">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-400">
            No matching conversations found Boss.
          </p>
        ) : (
          filtered.map((conv) => (
            <div
              key={conv.id}
              className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-white/5"
            >
              <button
                type="button"
                onClick={() => {
                  updateState((prev) => ({ ...prev, activeConversationId: conv.id }));
                  setActiveTab('chat');
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span className="truncate">{conv.title}</span>
                  <span className="text-xs font-normal text-slate-400 tabular-nums">
                    · {conv.timeLabel}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-slate-400">{conv.preview}</p>
              </button>

              <button
                type="button"
                aria-label="Delete conversation"
                onClick={() => {
                  updateState((prev) => {
                    const remaining = prev.conversations.filter((c) => c.id !== conv.id);
                    return {
                      ...prev,
                      conversations: remaining.length ? remaining : prev.conversations,
                    };
                  });
                  notify('History delete holo Boss!');
                }}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
