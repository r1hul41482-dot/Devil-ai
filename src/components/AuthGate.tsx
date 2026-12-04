import React, { useEffect, useState } from 'react';
import { Delete, KeyRound, Lock, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useRuqaiya } from '../context/RuqaiyaContext';
import { ASSET_BOSS_AVATAR } from '../data/presets';
import {
  isFirebaseConfigured,
  loadGoogleIdentityServices,
  saveRuqaiyaUser,
  signInWithRealGmail,
} from '../utils/firebaseAuth';

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, updateState, notify, isPinLocked, unlockPin, resetPinViaEmail } = useRuqaiya();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [configNotice, setConfigNotice] = useState('');
  const [pinEntry, setPinEntry] = useState('');

  const configured = isFirebaseConfigured(state.firebaseConfig);

  useEffect(() => {
    if (!state.owner.isLoggedIn && configured) {
      void loadGoogleIdentityServices();
    }
  }, [state.owner.isLoggedIn, configured]);

  if (!state.owner.isLoggedIn) {
    const handleRealGoogleLogin = async () => {
      if (!configured) {
        const msg = 'Firebase Config dao Boss, Owner Control e giye';
        setConfigNotice(msg);
        notify(msg, 'warning');
        return;
      }

      setIsSigningIn(true);
      setConfigNotice('');
      try {
        const res = await signInWithRealGmail(state.firebaseConfig);
        if (res.ok && res.user) {
          const authUser = res.user;
          updateState(
            (prev) => ({
              ...prev,
              owner: {
                ...prev.owner,
                name: authUser.name || prev.owner.name || 'Rubel',
                username: prev.owner.username || '@rubelislam',
                email: authUser.email,
                avatarUrl: authUser.photo || prev.owner.avatarUrl || ASSET_BOSS_AVATAR,
                uid: authUser.uid,
                isDemoLogin: false,
                isLoggedIn: true,
                loginMethod: 'google',
              },
            }),
            `Welcome ${authUser.name || 'Boss Rubel'}!`
          );
        } else {
          const errText = res.error || 'Eita hoilo na Boss, arekta try kori';
          setConfigNotice(errText);
          notify(errText, 'warning');
        }
      } catch {
        const errText = 'Eita hoilo na Boss, arekta try kori';
        setConfigNotice(errText);
        notify(errText, 'warning');
      } finally {
        setIsSigningIn(false);
      }
    };

    const handleDemoGmailLogin = () => {
      const demoUser = {
        name: state.owner.name || 'Rubel',
        email: state.owner.email || 'boss.rubel@gmail.com',
        photo: state.owner.avatarUrl || ASSET_BOSS_AVATAR,
        uid: 'demo-gmail-rubel',
        isDemo: true,
      };
      saveRuqaiyaUser(demoUser);
      updateState(
        (prev) => ({
          ...prev,
          owner: {
            ...prev.owner,
            name: demoUser.name,
            username: prev.owner.username || '@rubelislam',
            email: demoUser.email,
            avatarUrl: demoUser.photo,
            uid: demoUser.uid,
            isDemoLogin: true,
            isLoggedIn: true,
            loginMethod: 'google',
          },
        }),
        'Demo Gmail Login holo Boss — Owner Control e Firebase Config dao!'
      );
    };

    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#08070e] p-4 text-slate-100">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/10 bg-[#110f1d] shadow-2xl lg:grid-cols-2">
          {/* Portrait showcase */}
          <div className="relative flex min-h-[280px] flex-col justify-end overflow-hidden bg-gradient-to-br from-violet-950 via-[#150f29] to-slate-950 p-6 lg:min-h-[540px]">
            <img
              src={state.home.portraitUrl}
              alt={state.assistant.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover object-top opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0914] via-[#0b0914]/45 to-transparent" />
            <div className="relative z-10 space-y-2">
              <p className="text-xs font-medium tracking-widest text-violet-300 uppercase">
                Ruqaiya Pro V23 · Version 5.0
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight text-white">
                RUQAIYA AI
              </h1>
              <p className="text-sm text-slate-200">
                {state.home.headlineLeft} — {state.home.headlineRight}
              </p>
            </div>
          </div>

          {/* Real Gmail Login */}
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <div className="mb-6 space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-white">
                Boss Rubel Gmail Sign In
              </h2>
              <p className="text-sm text-slate-400">
                First time Real Gmail Login via Firebase Auth &amp; Google Identity Services.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void handleRealGoogleLogin()}
                className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-xl bg-white px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100 disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4 text-violet-600" />
                <span>
                  {isSigningIn ? 'Gmail Sign-In cholche...' : 'Continue with Google - Real Gmail'}
                </span>
              </button>

              {!configured && (
                <div className="space-y-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
                  <div className="flex items-start gap-2.5 text-xs text-amber-200">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <div className="space-y-1">
                      <p className="font-semibold">Firebase Config dao Boss, Owner Control e giye</p>
                      <p className="text-[11px] text-amber-200/80">
                        Testing er jonno niche Demo Gmail Login use kore Owner Control &gt; Firebase Config e real apiKey, authDomain, projectId, Client ID save koro.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDemoGmailLogin}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500/20 px-4 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-500/30"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>Demo Login with Gmail</span>
                  </button>
                </div>
              )}

              {configNotice && configured && (
                <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  {configNotice}
                </p>
              )}
            </div>

            <p className="mt-6 text-xs text-slate-500">
              {configured
                ? 'Firebase Auth + Google Identity Services active · Session saved locally.'
                : 'Real Gmail Login activates automatically once Firebase Config is saved.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isPinLocked) {
    const pushDigit = (d: string) => {
      if (pinEntry.length >= 4) return;
      const next = pinEntry + d;
      setPinEntry(next);
      if (next.length === 4) {
        const ok = unlockPin(next);
        if (!ok) {
          setTimeout(() => setPinEntry(''), 300);
        }
      }
    };

    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#08070e] p-6 text-slate-100">
        <div className="w-full max-w-xs space-y-6 rounded-3xl border border-white/10 bg-[#12101d] p-6 text-center shadow-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600/20 text-violet-300">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">Boss PIN Lock</h2>
            <p className="mt-1 text-xs text-slate-400">
              Enter 4-digit PIN to unlock {state.assistant.name}
            </p>
          </div>

          <div className="flex justify-center gap-3 py-2">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-3.5 w-3.5 rounded-full border transition-colors ${
                  pinEntry.length > i
                    ? 'border-violet-400 bg-violet-400'
                    : 'border-white/25 bg-transparent'
                }`}
              />
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => pushDigit(digit)}
                className="min-h-[48px] rounded-xl border border-white/10 bg-white/5 font-mono text-lg font-semibold text-white hover:bg-white/15 active:scale-95"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                resetPinViaEmail();
                notify('PIN reset via email!', 'success');
              }}
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-white/10 bg-white/5 text-xs font-medium text-violet-300 hover:bg-white/10"
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => pushDigit('0')}
              className="min-h-[48px] rounded-xl border border-white/10 bg-white/5 font-mono text-lg font-semibold text-white hover:bg-white/15 active:scale-95"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPinEntry((p) => p.slice(0, -1))}
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              aria-label="Delete digit"
            >
              <Delete className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={resetPinViaEmail}
            className="text-xs font-medium text-violet-300 hover:underline"
          >
            Forgot PIN? Reset via {state.owner.email}
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
