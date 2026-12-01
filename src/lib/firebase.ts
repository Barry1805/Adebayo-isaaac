import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const ADMIN_EMAIL = 'moneyblaise120@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalForceLongPolling: true },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function prewarmAuthPopup(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const internal = auth as unknown as {
      _initializationPromise?: Promise<void>;
      _popupRedirectResolver?: {
        _initialize?: (authInstance: typeof auth) => Promise<unknown>;
      };
    };
    if (internal._initializationPromise) {
      await internal._initializationPromise;
    }
    await internal._popupRedirectResolver?._initialize?.(auth);
  } catch {
    // Non-fatal; signInWithPopup initializes lazily if prewarm fails
  }
}

export async function checkAuthEnvironment(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();
  try {
    const res = await fetch(
      `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(firebaseConfig.apiKey)}`
    );
    if (!res.ok) {
      return `Unable to reach Firebase Auth configuration (HTTP ${res.status}). If you are using Brave Shields or an ad/tracker blocker, lower Shields for this site and elevated-guru-gklwk.firebaseapp.com.`;
    }
    const data = (await res.json()) as { authorizedDomains?: string[] };
    const domains = Array.isArray(data.authorizedDomains) ? data.authorizedDomains : [];
    const authorized = domains.some((domain) => {
      const d = String(domain).toLowerCase();
      return host === d || host.endsWith(`.${d}`);
    });
    if (!authorized) {
      return `This host (${host}) is not authorized in Firebase Authentication. Open the Admin Console on an authorized URL or add "${host}" under Firebase Console > Authentication > Settings > Authorized domains.`;
    }
    return null;
  } catch {
    return 'Your browser or privacy shield (such as Brave Shields or an ad blocker) is blocking requests to googleapis.com, which causes Firebase Auth popups to fail with "The requested action is invalid." Turn off Brave Shields for this site and elevated-guru-gklwk.firebaseapp.com, then reload.';
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
