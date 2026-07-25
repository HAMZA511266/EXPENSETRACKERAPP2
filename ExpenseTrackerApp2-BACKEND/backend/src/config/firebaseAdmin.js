// firebase-admin v12+ uses a modular API (firebase-admin/app,
// firebase-admin/auth) instead of the older admin.apps / admin.auth()
// namespace style — this file wraps that up so the rest of the app can just
// call firebaseAdmin.auth().
const {initializeApp, getApps, cert} = require('firebase-admin/app');
const {getAuth} = require('firebase-admin/auth');

let app;

if (getApps().length) {
  app = getApps()[0];
} else {
  const {FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY} = process.env;

  if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY) {
    console.warn(
      'Firebase Admin is not configured — FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / ' +
      'FIREBASE_PRIVATE_KEY are missing from .env. Real Google sign-in ' +
      '(POST /api/auth/firebase) will fail until these are set. See .env.example.'
    );
  } else {
    app = initializeApp({
      credential: cert({
        projectId: FIREBASE_PROJECT_ID,
        clientEmail: FIREBASE_CLIENT_EMAIL,
        // .env stores the key with literal "\n" sequences (real newlines
        // break most .env parsers) — turn them back into real newlines here.
        privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  }
}

// If Firebase isn't configured yet, this throws a clear error the first time
// POST /api/auth/firebase is actually hit, rather than crashing the whole
// server at startup — same philosophy as the SendGrid dev fallback.
function auth() {
  if (!app) {
    throw new Error('Firebase Admin is not configured — see the FIREBASE_* vars in .env.example');
  }
  return getAuth(app);
}

module.exports = {auth};
