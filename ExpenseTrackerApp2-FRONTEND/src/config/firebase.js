import {initializeApp, getApps} from 'firebase/app';
import {initializeAuth, getReactNativePersistence, getAuth} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// These are PUBLIC client identifiers (not secrets) — Firebase's own docs
// confirm they're safe to ship in an app bundle. Get them from:
// Firebase Console -> Project Settings -> General -> "Your apps" -> Web app config
// Expo inlines any EXPO_PUBLIC_* var into the bundle at build time, so these
// just need to live in your project's .env (not backend/.env — a separate
// one at the frontend project root).
const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const isConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let app  = null;
let auth = null;

if (!isConfigured) {
  // This module is imported by SocialAuthSheet, which SplashScreen imports —
  // so it loads on EVERY launch, not just when someone taps "Continue with
  // Google". Calling initializeApp/initializeAuth unconditionally here would
  // crash the whole app at startup for anyone who hasn't set up Firebase yet.
  // Warn once and leave auth as null; only the screens that actually try to
  // use it hit a clear error, instead of the app refusing to boot.
  console.warn(
    'Firebase client is not configured — EXPO_PUBLIC_FIREBASE_* vars are ' +
    "missing from this project's own .env (not backend/.env). Google " +
    'sign-in will show a clear error if tapped until these are set.'
  );
} else {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    try {
      // getReactNativePersistence only resolves under Metro's React Native
      // bundle condition (not in a plain Node check) — current Expo-endorsed
      // pattern for persisting the Firebase session across app restarts.
      auth = initializeAuth(app, {persistence: getReactNativePersistence(AsyncStorage)});
    } catch (e) {
      // Fast Refresh can re-run this module without Firebase forgetting the
      // app was already initialized — fall back instead of crashing on repeat calls.
      auth = getAuth(app);
    }
  } catch (err) {
    console.warn('Firebase client failed to initialize:', err.message);
  }
}

export {auth};
export default app;
