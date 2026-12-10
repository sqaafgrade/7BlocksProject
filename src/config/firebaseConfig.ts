// ============================================================
// src/config/firebaseConfig.ts
// Public Firebase client configuration (non-secret identifiers only)
// ============================================================

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  isConfigured: boolean;
}

export function getFirebaseClientConfig(): FirebaseClientConfig {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY ?? '';
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '';
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '';
  return {
    apiKey,
    authDomain,
    projectId,
    isConfigured: Boolean(apiKey && authDomain && projectId),
  };
}
