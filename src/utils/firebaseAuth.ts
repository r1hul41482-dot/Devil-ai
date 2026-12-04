import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import type { FirebaseUserConfig } from '../types/ruqaiya';

export const RUQAIYA_USER_KEY = 'ruqaiya_user';
export const FIREBASE_CONFIG_KEY = 'ruqaiya_firebase_config';

export const firebaseConfig = {
  apiKey: 'PUT_YOUR_KEY',
  authDomain: '...',
  projectId: '...',
  clientId: '...',
};

export interface RuqaiyaAuthUser {
  name: string;
  email: string;
  photo: string;
  uid: string;
  isDemo?: boolean;
}

interface GoogleAccountsNamespace {
  accounts?: {
    id?: {
      initialize: (options: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
      }) => void;
      prompt: (cb?: (notification: { isNotDisplayed?: () => boolean; isSkippedMoment?: () => boolean }) => void) => void;
      disableAutoSelect?: () => void;
    };
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        callback: (response: { access_token?: string; error?: string }) => void;
      }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
    };
  };
}

function isPlaceholder(val?: string): boolean {
  const clean = (val || '').trim();
  return (
    !clean ||
    clean === '...' ||
    clean === 'PUT_YOUR_KEY' ||
    clean.startsWith('PUT_YOUR_')
  );
}

export function isFirebaseConfigured(cfg?: Partial<FirebaseUserConfig> | null): boolean {
  if (!cfg) return false;
  return (
    !isPlaceholder(cfg.apiKey) &&
    !isPlaceholder(cfg.authDomain) &&
    !isPlaceholder(cfg.projectId)
  );
}

export function getStoredFirebaseConfig(): FirebaseUserConfig {
  const emptyCfg: FirebaseUserConfig = {
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    clientId: firebaseConfig.clientId,
  };
  if (typeof window === 'undefined') return emptyCfg;
  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
    if (!raw) return emptyCfg;
    const parsed = JSON.parse(raw) as Partial<FirebaseUserConfig>;
    return {
      apiKey: parsed.apiKey ?? emptyCfg.apiKey,
      authDomain: parsed.authDomain ?? emptyCfg.authDomain,
      projectId: parsed.projectId ?? emptyCfg.projectId,
      clientId: parsed.clientId ?? emptyCfg.clientId,
    };
  } catch {
    return emptyCfg;
  }
}

export function saveStoredFirebaseConfig(cfg: FirebaseUserConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage limits
  }
}

export function getSavedRuqaiyaUser(): RuqaiyaAuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(RUQAIYA_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RuqaiyaAuthUser>;
    if (!parsed.email || !parsed.uid) return null;
    return {
      name: parsed.name || 'Rubel',
      email: parsed.email,
      photo: parsed.photo || '',
      uid: parsed.uid,
      isDemo: Boolean(parsed.isDemo),
    };
  } catch {
    return null;
  }
}

export function saveRuqaiyaUser(user: RuqaiyaAuthUser): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RUQAIYA_USER_KEY, JSON.stringify(user));
  } catch {
    // ignore storage limits
  }
}

export function clearRuqaiyaUser(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RUQAIYA_USER_KEY);
  } catch {
    // ignore
  }
}

function getOrInitFirebaseAuth(cfg: FirebaseUserConfig): Auth {
  const safeName = `ruqaiya_${cfg.projectId.trim().replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const existing = getApps().find((a) => a.name === safeName);
  const app: FirebaseApp = existing
    ? getApp(safeName)
    : initializeApp(
        {
          apiKey: cfg.apiKey.trim(),
          authDomain: cfg.authDomain.trim(),
          projectId: cfg.projectId.trim(),
        },
        safeName
      );
  return getAuth(app);
}

export async function loadGoogleIdentityServices(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { google?: GoogleAccountsNamespace };
  if (win.google?.accounts?.id || win.google?.accounts?.oauth2) {
    return true;
  }

  return new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      window.setTimeout(() => resolve(Boolean((window as unknown as { google?: GoogleAccountsNamespace }).google?.accounts)), 2500);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

async function signInWithGisTokenFallback(
  auth: Auth,
  clientId: string
): Promise<RuqaiyaAuthUser | null> {
  const loaded = await loadGoogleIdentityServices();
  if (!loaded || typeof window === 'undefined') return null;

  const win = window as unknown as { google?: GoogleAccountsNamespace };

  // Prefer GIS ID Token -> Firebase GoogleAuthProvider.credential(idToken)
  if (win.google?.accounts?.id) {
    const idToken = await new Promise<string | null>((resolve) => {
      let settled = false;
      const done = (tok: string | null) => {
        if (settled) return;
        settled = true;
        resolve(tok);
      };

      try {
        win.google?.accounts?.id?.initialize({
          client_id: clientId.trim(),
          callback: (resp) => done(resp.credential || null),
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        win.google?.accounts?.id?.prompt((notification) => {
          if (notification.isNotDisplayed?.() || notification.isSkippedMoment?.()) {
            done(null);
          }
        });
        window.setTimeout(() => done(null), 15000);
      } catch {
        done(null);
      }
    });

    if (idToken) {
      const cred = GoogleAuthProvider.credential(idToken);
      const userCred = await signInWithCredential(auth, cred);
      return {
        name: userCred.user.displayName || 'Rubel',
        email: userCred.user.email || 'boss@gmail.com',
        photo: userCred.user.photoURL || '',
        uid: userCred.user.uid,
      };
    }
  }

  // Fallback to GIS OAuth2 access token -> Firebase GoogleAuthProvider.credential(null, accessToken)
  if (win.google?.accounts?.oauth2) {
    const accessToken = await new Promise<string | null>((resolve) => {
      let settled = false;
      const done = (tok: string | null) => {
        if (settled) return;
        settled = true;
        resolve(tok);
      };
      try {
        const client = win.google!.accounts!.oauth2!.initTokenClient({
          client_id: clientId.trim(),
          scope: 'openid email profile',
          callback: (resp) => done(resp.access_token || null),
        });
        client.requestAccessToken({ prompt: 'select_account' });
        window.setTimeout(() => done(null), 20000);
      } catch {
        done(null);
      }
    });

    if (accessToken) {
      const cred = GoogleAuthProvider.credential(null, accessToken);
      const userCred = await signInWithCredential(auth, cred);
      return {
        name: userCred.user.displayName || 'Rubel',
        email: userCred.user.email || 'boss@gmail.com',
        photo: userCred.user.photoURL || '',
        uid: userCred.user.uid,
      };
    }
  }

  return null;
}

export async function signInWithRealGmail(cfg: FirebaseUserConfig): Promise<{
  ok: boolean;
  user?: RuqaiyaAuthUser;
  needsConfig?: boolean;
  error?: string;
}> {
  if (!isFirebaseConfigured(cfg)) {
    return {
      ok: false,
      needsConfig: true,
      error: 'Firebase Config dao Boss, Owner Control e giye',
    };
  }

  try {
    const auth = getOrInitFirebaseAuth(cfg);
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const result = await signInWithPopup(auth, provider);
      const user: RuqaiyaAuthUser = {
        name: result.user.displayName || 'Rubel',
        email: result.user.email || '',
        photo: result.user.photoURL || '',
        uid: result.user.uid,
      };
      saveRuqaiyaUser(user);
      return { ok: true, user };
    } catch {
      // In WebView / popup-blocked environments, fall back to Google Identity Services if Client ID exists
      if (!isPlaceholder(cfg.clientId)) {
        const gisUser = await signInWithGisTokenFallback(auth, cfg.clientId);
        if (gisUser) {
          saveRuqaiyaUser(gisUser);
          return { ok: true, user: gisUser };
        }
      }
      return {
        ok: false,
        error: 'Eita hoilo na Boss, arekta try kori',
      };
    }
  } catch {
    return {
      ok: false,
      error: 'Eita hoilo na Boss, arekta try kori',
    };
  }
}

export async function signOutFirebaseAndUser(cfg?: FirebaseUserConfig): Promise<void> {
  clearRuqaiyaUser();
  if (cfg && isFirebaseConfigured(cfg)) {
    try {
      const auth = getOrInitFirebaseAuth(cfg);
      await signOut(auth);
    } catch {
      // ignore offline signout error
    }
  }
  try {
    const win = window as unknown as { google?: GoogleAccountsNamespace };
    win.google?.accounts?.id?.disableAutoSelect?.();
  } catch {
    // ignore
  }
}
