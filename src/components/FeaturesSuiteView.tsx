import React, { useState } from 'react';
import {
  BellRing,
  Delete,
  ExternalLink,
  MapPin,
  Mic,
  Navigation,
  Pencil,
  Plus,
  Radio,
  Trash2,
  Zap,
} from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import type { TriggerRule } from '../types/ruqaiya';
import { createBrowserSpeechRecognizer, speakWithRuqaiyaVoice } from '../utils/speech';

export const TriggersView: React.FC = () => {
  const { state, updateState, notify } = useRuqaiya();
  const [showNew, setShowNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState<TriggerRule['event']>('Phone unlocked');
  const [newLine, setNewLine] = useState('Phone unlock ho gaya. Bataiye kya karna hai?');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLine.trim()) return;
    if (editingId) {
      updateState(
        (prev) => ({
          ...prev,
          triggers: prev.triggers.map((t) =>
            t.id === editingId ? { ...t, event: newEvent, sayLine: newLine.trim() } : t
          ),
        }),
        'Trigger update holo Boss!'
      );
      setEditingId(null);
      setShowNew(false);
      return;
    }
    updateState(
      (prev) => ({
        ...prev,
        triggers: [
          {
            id: `trig-${Date.now()}`,
            event: newEvent,
            sayLine: newLine.trim(),
            enabled: true,
          },
          ...prev.triggers,
        ],
      }),
      'Trigger save holo Boss!'
    );
    setShowNew(false);
  };

  const fireTrigger = (t: TriggerRule) => {
    notify(`Trigger fired (${t.event}): ${t.sayLine}`, 'success');
    speakWithRuqaiyaVoice(t.sayLine, {
      voiceId: state.assistant.voiceId,
      speedMultiplier: state.assistant.speechSpeed,
      volume: state.assistant.voiceVolume,
      enabled: true,
    });
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Triggers</h2>
          <p className="mt-1 text-xs text-slate-400">
            Let {state.assistant.name} act on its own when something happens.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((s) => !s)}
          className="flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500"
        >
          <Plus className="h-4 w-4" />
          <span>+ New trigger</span>
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-violet-500/35 bg-[#151226] p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Event</label>
              <select
                value={newEvent}
                onChange={(e) => setNewEvent(e.target.value as TriggerRule['event'])}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/45 px-3 text-sm text-white"
              >
                <option value="Phone unlocked">Phone unlocked</option>
                <option value="Charger">Charger connected</option>
                <option value="Battery low">Battery low</option>
                <option value="WiFi">WiFi connected</option>
                <option value="WhatsApp Notification">WhatsApp Notification</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Ki bolbe ({state.assistant.name} says)
              </label>
              <input
                type="text"
                value={newLine}
                onChange={(e) => setNewLine(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-black/45 px-3 text-sm text-white"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-violet-600 px-5 text-xs font-semibold text-white"
            >
              Save Trigger
            </button>
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="min-h-[42px] rounded-xl border border-white/15 px-4 text-xs text-slate-300"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {state.triggers.map((trig) => (
          <div
            key={trig.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#141222] p-4"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-400" />
                <p className="text-sm font-semibold text-white">{trig.event}</p>
              </div>
              <p className="mt-1 text-xs text-slate-300">&ldquo;{trig.sayLine}&rdquo;</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fireTrigger(trig)}
                className="min-h-[38px] rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
              >
                Test
              </button>
              <button
                type="button"
                aria-label="Edit trigger"
                onClick={() => {
                  setEditingId(trig.id);
                  setNewEvent(trig.event);
                  setNewLine(trig.sayLine);
                  setShowNew(true);
                }}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState(
                    (prev) => ({
                      ...prev,
                      triggers: prev.triggers.map((t) =>
                        t.id === trig.id ? { ...t, enabled: !t.enabled } : t
                      ),
                    }),
                    `Trigger ${trig.enabled ? 'OFF' : 'ON'} holo Boss!`
                  )
                }
                className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold ${
                  trig.enabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {trig.enabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                aria-label="Delete trigger"
                onClick={() => {
                  updateState((prev) => ({
                    ...prev,
                    triggers: prev.triggers.filter((t) => t.id !== trig.id),
                  }));
                  notify('Trigger delete holo Boss!');
                }}
                className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="rounded-xl border border-white/10 bg-black/30 p-3.5 text-xs text-slate-400">
        Triggers keep working in background when Triggers Engine is enabled in Owner Control.
      </p>
    </div>
  );
};

export const VoiceKeyboardView: React.FC = () => {
  const { state, notify, toggleAppSwitch } = useRuqaiya();
  const [targetApp, setTargetApp] = useState<'WhatsApp' | 'YouTube' | 'Notes'>('WhatsApp');
  const [composed, setComposed] = useState('Assalamu alaikum Boss, ');
  const [listening, setListening] = useState(false);
  const kbRecRef = React.useRef<ReturnType<typeof createBrowserSpeechRecognizer>>(null);

  React.useEffect(() => {
    return () => {
      try {
        kbRecRef.current?.stop();
      } catch {
        // ignore
      }
      kbRecRef.current = null;
    };
  }, []);

  const startVoiceTyping = () => {
    if (listening && kbRecRef.current) {
      try {
        kbRecRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const rec = createBrowserSpeechRecognizer('Bangla');
    if (!rec) {
      setComposed((c) => `${c}Khan Baba kemon acho? `);
      notify('Voice keyboard text commit korlam Boss!');
      return;
    }

    kbRecRef.current = rec;
    setListening(true);
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      if (text) {
        setComposed((prev) => `${prev}${text} `);
        notify(`Committed to ${targetApp}: "${text}"`, 'success');
      }
      setListening(false);
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      if (kbRecRef.current === rec) kbRecRef.current = null;
    };
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const keys = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
  ];

  const banglaQuickPhrases = ['Boss ', 'Kemon acho? ', 'Kholo ', 'Thik ache ', 'Dhonnobad '];

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Ruqaiya Voice Keyboard
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            InputMethodService · &ldquo;Bolo, ami likhe dicchi&rdquo; across WhatsApp, YouTube & Notes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => toggleAppSwitch('voiceKeyboardOn', 'Voice Keyboard')}
          className={`min-h-[42px] rounded-xl border px-4 text-xs font-semibold ${
            state.toggles.voiceKeyboardOn
              ? 'border-emerald-400/50 bg-emerald-600/20 text-emerald-200'
              : 'border-white/15 bg-white/5 text-slate-300'
          }`}
        >
          IME Active: {state.toggles.voiceKeyboardOn ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Target App Preview */}
      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#141222] p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">Active Input Target</span>
          <div className="flex gap-1 rounded-xl bg-black/40 p-1">
            {(['WhatsApp', 'YouTube', 'Notes'] as const).map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => setTargetApp(app)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  targetApp === app ? 'bg-violet-600 text-white' : 'text-slate-400'
                }`}
              >
                {app}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          value={composed}
          onChange={(e) => setComposed(e.target.value)}
          className="w-full rounded-xl border border-white/15 bg-black/50 p-3.5 text-sm text-white focus:border-violet-400 focus:outline-none"
        />
      </div>

      {/* Keyboard Surface */}
      <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0b0a14] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={startVoiceTyping}
            className={`flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold ${
              listening
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-violet-600 text-white hover:bg-violet-500'
            }`}
          >
            <Mic className="h-4 w-4" />
            <span>{listening ? 'Sunche Boss...' : 'Mic diye likho'}</span>
          </button>

          <div className="flex flex-wrap gap-1.5">
            {banglaQuickPhrases.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => setComposed((c) => c + phrase)}
                className="min-h-[36px] rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs text-slate-200 hover:bg-white/10"
              >
                {phrase}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          {keys.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-1.5">
              {row.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setComposed((c) => c + k.toLowerCase())}
                  className="flex h-11 min-w-[28px] flex-1 max-w-[44px] items-center justify-center rounded-lg border border-white/10 bg-[#1a182b] text-xs font-semibold text-white active:scale-95"
                >
                  {k}
                </button>
              ))}
            </div>
          ))}
          <div className="flex justify-center gap-1.5">
            <button
              type="button"
              onClick={() => setComposed((c) => `${c} `)}
              className="flex h-11 flex-[4] max-w-[220px] items-center justify-center rounded-lg border border-white/10 bg-[#1a182b] text-xs text-slate-300"
            >
              Space
            </button>
            <button
              type="button"
              onClick={() => setComposed((c) => c.slice(0, -1))}
              aria-label="Backspace"
              className="flex h-11 flex-1 max-w-[68px] items-center justify-center rounded-lg border border-white/10 bg-[#1a182b] text-slate-200"
            >
              <Delete className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BroadcastRoomsView: React.FC = () => {
  const { state, updateState, notify } = useRuqaiya();
  const [tab, setTab] = useState<'invitations' | 'active' | 'mine'>('active');
  const [roomName, setRoomName] = useState('');
  const [invNotif, setInvNotif] = useState(true);

  const visibleRooms = state.rooms.filter((r) => r.category === tab);

  const createRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    updateState(
      (prev) => ({
        ...prev,
        rooms: [
          {
            id: `room-${Date.now()}`,
            name: roomName.trim(),
            host: prev.owner.username,
            category: 'mine',
            participants: 1,
            isLive: true,
          },
          ...prev.rooms,
        ],
      }),
      'Room toiri holo Boss!'
    );
    setRoomName('');
    setTab('mine');
  };

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Broadcast & voice rooms
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Local V23 room demo · {state.owner.username} · Invitation notifications{' '}
            {invNotif ? 'ON' : 'OFF'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setInvNotif((v) => !v)}
          className="flex min-h-[40px] items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-200"
        >
          <BellRing className="h-3.5 w-3.5 text-violet-300" />
          <span>Invitations: {invNotif ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      <form onSubmit={createRoom} className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          placeholder="Room title (e.g. Boss Rubel Dev Lounge)"
          className="min-h-[44px] flex-1 rounded-xl border border-white/15 bg-black/45 px-4 text-sm text-white"
        />
        <button
          type="submit"
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-xs font-semibold text-white hover:bg-violet-500"
        >
          <Plus className="h-4 w-4" />
          <span>+ Create room</span>
        </button>
      </form>

      <div className="flex gap-1 rounded-xl bg-white/5 p-1">
        {[
          { id: 'invitations', label: 'Invitations' },
          { id: 'active', label: 'Active rooms' },
          { id: 'mine', label: 'My rooms' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`min-h-[40px] flex-1 rounded-lg text-xs font-semibold ${
              tab === item.id ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visibleRooms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 py-12 text-center">
          <Radio className="mx-auto h-7 w-7 text-slate-500" />
          <p className="mt-2 text-sm text-slate-400">
            {tab === 'invitations'
              ? 'No invitations right now'
              : tab === 'active'
              ? 'No public rooms are live'
              : "You haven't created a room yet"}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleRooms.map((room) => (
            <div
              key={room.id}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#141222] p-4"
            >
              <div>
                <p className="text-sm font-semibold text-white">{room.name}</p>
                <p className="text-xs text-slate-400">
                  Host {room.host} · {room.participants} listening
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updateState((prev) => ({
                    ...prev,
                    rooms: prev.rooms.filter((r) => r.id !== room.id),
                  }));
                  notify('Room deleted Boss!');
                }}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                aria-label="Delete room"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const MapsView: React.FC = () => {
  const { notify } = useRuqaiya();
  const [query, setQuery] = useState('Petrol pump near me');

  const quickSpots = [
    { label: 'Petrol Pump', q: 'petrol pump near me' },
    { label: 'ATM', q: 'ATM near me' },
    { label: 'Delhi Weather', q: 'weather Delhi India' },
    { label: 'Coffee Roastery', q: 'artisan coffee roastery' },
  ];

  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#100e1a] p-5 sm:p-7">
      <div>
        <h2 className="font-display text-2xl font-bold text-white">Maps & Routes</h2>
        <p className="mt-1 text-xs text-slate-400">
          Search places, routes, petrol pumps, ATMs, weather & saved places.
        </p>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search place or route..."
          className="min-h-[46px] flex-1 rounded-2xl border border-white/15 bg-black/45 px-4 text-sm text-white"
        />
        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => notify(`Maps e "${query}" khulchi Boss!`)}
          className="flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
        >
          <Navigation className="h-4 w-4" />
          <span>Open Google Maps</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickSpots.map((spot) => (
          <button
            key={spot.label}
            type="button"
            onClick={() => {
              setQuery(spot.q);
              notify(`Selected: ${spot.label}`);
            }}
            className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/10 bg-[#141222] p-4 text-left hover:border-cyan-400/40"
          >
            <MapPin className="h-4 w-4 text-cyan-400" />
            <span className="text-sm font-medium text-white">{spot.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
