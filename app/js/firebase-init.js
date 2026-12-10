/* Kaizen United FC — cloud init (loaded as <script type="module">)
   - Initialises Firebase with the club's project
   - Exposes auth + firestore helpers on window.KUFC_CLOUD
   - Sign-in is handled by js/views-c.js via onAuthStateChanged (email + password);
     there is NO anonymous access — only allow-listed members can read/write.
   If anything fails (offline, rules denying, SDK blocked), the app offers a
   clearly-labelled local-only demo mode without touching cloud data. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {
  getFirestore, doc, getDoc, setDoc, getDocs, deleteDoc, collection,
  onSnapshot, serverTimestamp, enableIndexedDbPersistence, query, where,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, createUserWithEmailAndPassword,
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';

// Firebase web config is public by design — security comes from
// Auth + Firestore rules, not from hiding these values.
const firebaseConfig = {
  apiKey: 'AIzaSyDEs8yVZTMsd2OQ5Y-XkuB1FRu_c4L6El0',
  authDomain: 'kufc-manager.firebaseapp.com',
  projectId: 'kufc-manager',
  storageBucket: 'kufc-manager.firebasestorage.app',
  messagingSenderId: '465658582055',
  appId: '1:465658582055:web:809c93ef6fb860b9fcea02',
  // measurementId intentionally omitted — Analytics adds nothing here and must not break offline use
};

const fail = (err) => {
  console.warn('[kufc] cloud unavailable:', err);
  window.KUFC_CLOUD = null;
  window.dispatchEvent(new Event('kufc:cloud-unavailable'));
};

try {
  const app = initializeApp(firebaseConfig);
  const firestore = getFirestore(app);
  // offline persistence: the app keeps working at the ground with no signal,
  // and syncs automatically when the connection returns
  enableIndexedDbPersistence(firestore).catch(() => { /* multi-tab or unsupported — fine */ });
  const auth = getAuth(app);
  // secondary app used ONLY to create member accounts without signing the admin out
  const secondary = initializeApp(firebaseConfig, 'kufc-secondary');
  const secondaryAuth = getAuth(secondary);

  window.KUFC_CLOUD = {
    auth,
    firestore,
    fs: { doc, getDoc, setDoc, getDocs, deleteDoc, collection, onSnapshot, serverTimestamp, query, where },
    authFns: { onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, createUserWithEmailAndPassword },
    /** Create a Firebase login for a member without disturbing the admin's session. */
    async createMemberUser(email, password) {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
      await signOut(secondaryAuth);
      return cred.user;
    },
  };
  window.dispatchEvent(new Event('kufc:cloud-ready'));
} catch (err) {
  fail(err);
}
