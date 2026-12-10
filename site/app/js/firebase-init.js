/* Kaizen United FC — cloud init (loaded as <script type="module">)
   Initialises Firebase with the club's project and signs the device in
   anonymously, so Firestore rules can require an authenticated session.
   If anything fails (offline, rules blocking, SDK blocked), the app falls
   back to localStorage-only mode without losing data. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp, enableIndexedDbPersistence }
  from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
import { getAuth, signInAnonymously }
  from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';

// Firebase web config is public by design — security comes from
// Firestore rules + Anonymous Auth, not from hiding these values.
const firebaseConfig = {
  apiKey: 'AIzaSyDEs8yVZTMsd2OQ5Y-XkuB1FRu_c4L6El0',
  authDomain: 'kufc-manager.firebaseapp.com',
  projectId: 'kufc-manager',
  storageBucket: 'kufc-manager.firebasestorage.app',
  messagingSenderId: '465658582055',
  appId: '1:465658582055:web:809c93ef6fb860b9fcea02',
  // measurementId intentionally omitted — Analytics adds no value here and must not break offline play
};

const fail = (err) => {
  console.warn('[kufc] cloud unavailable — running local-only:', err);
  window.KUFC_CLOUD = null;
  window.dispatchEvent(new Event('kufc:cloud-unavailable'));
};

try {
  const app = initializeApp(firebaseConfig);
  const firestore = getFirestore(app);
  // offline persistence: the app keeps working at grounds with no signal,
  // and syncs automatically when the connection returns
  enableIndexedDbPersistence(firestore).catch(() => { /* multi-tab or unsupported — fine */ });
  const auth = getAuth(app);
  await signInAnonymously(auth);
  window.KUFC_CLOUD = {
    firestore,
    fs: { doc, getDoc, setDoc, onSnapshot, serverTimestamp },
  };
  window.dispatchEvent(new Event('kufc:cloud-ready'));
} catch (err) {
  fail(err);
}
