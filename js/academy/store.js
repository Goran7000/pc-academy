// Profiles, sign-in and saving progress (same Firebase project and logins as 90 Days to Pro,
// but its own "pcacademy" collection). Without Firebase, progress stays in this browser.
import { FIREBASE_CONFIG } from '../config.js';

export const PROFILES = [
  { id: 'vera', name: 'Vera', color: '#e64980' },
  { id: 'vesna', name: 'Vesna', color: '#1c7ed6' },
];

const PASS_SUFFIX = '#90DaysToPro'; // Firebase needs 6+ characters; this is added to what the player types
const emailFor = id => `${id}.90days@example.com`;
const FB_VERSION = '11.0.2';
const LOCAL_PASSWORD = 'Goran';
const COLLECTION = 'pcacademy';

export const cloud = !!(FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey);
let fb = null;
let syncListener = () => {};
export function onSync(fn) { syncListener = fn; }

async function firebase() {
  if (fb) return fb;
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}`;
  const [appM, authM, fsM] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`),
  ]);
  // A separate app name keeps this sign-in apart from the typing game's.
  const app = appM.initializeApp(FIREBASE_CONFIG, 'pcacademy');
  const auth = authM.getAuth(app);
  let db;
  try { db = fsM.initializeFirestore(app, { localCache: fsM.persistentLocalCache({ tabManager: fsM.persistentMultipleTabManager() }) }); }
  catch { db = fsM.getFirestore(app); }
  fb = { auth, db, authM, fsM };
  return fb;
}

export function newProgress(id) {
  const p = PROFILES.find(x => x.id === id);
  return {
    v: 1, id, name: p.name,
    done: 0,          // highest day finished
    days: {},         // day -> { stars, at, secs }
    lastDate: null,   // 'YYYY-MM-DD' of the last session
    reviewedOn: null, // date a "welcome back" review was done
    resume: null,     // { day, idx, review } when the learner left in the middle of a day
    textSize: 125,
    secs: {},         // 'YYYY-MM-DD' -> seconds practised
    totalSec: 0,
    created: Date.now(),
  };
}

const localKey = id => `pca_progress_${id}`;
const readLocal = id => { try { return JSON.parse(localStorage.getItem(localKey(id))); } catch { return null; } };
const upgrade = (p, id) => ({ ...newProgress(id), ...(p || {}) });

export async function restoreSession() {
  if (!cloud) return sessionStorage.getItem('pca_session');
  const { auth } = await firebase();
  await auth.authStateReady();
  const u = auth.currentUser;
  return u ? u.email.split('.')[0] : null;
}

export async function signIn(id, password) {
  if (!cloud) {
    if (password !== LOCAL_PASSWORD) throw new Error('Wrong password');
    sessionStorage.setItem('pca_session', id);
    return;
  }
  const { auth, authM } = await firebase();
  try {
    await authM.signInWithEmailAndPassword(auth, emailFor(id), password + PASS_SUFFIX);
  } catch (e) {
    const code = e.code || '';
    if (code.includes('network')) throw new Error('No internet connection. Connect and try again.');
    if (code.includes('too-many-requests')) throw new Error('Too many tries. Wait a minute and try again.');
    throw new Error('Wrong password');
  }
}

export async function signOut() {
  if (!cloud) { sessionStorage.removeItem('pca_session'); return; }
  const { auth, authM } = await firebase();
  await authM.signOut(auth);
}

export async function loadProgress(id) {
  const local = readLocal(id);
  if (!cloud) return upgrade(local, id);
  try {
    const { db, fsM } = await firebase();
    const snap = await fsM.getDoc(fsM.doc(db, COLLECTION, id));
    if (snap.exists()) {
      const remote = snap.data();
      if (local && (local.saved || 0) > (remote.saved || 0)) return upgrade(local, id);
      return upgrade(remote, id);
    }
  } catch (e) {
    console.warn('Could not load from cloud, using this device\'s copy', e);
    syncListener('offline');
  }
  return upgrade(local, id);
}

export async function saveProgress(p) {
  p.saved = Date.now();
  try { localStorage.setItem(localKey(p.id), JSON.stringify(p)); } catch {}
  if (!cloud) { syncListener('local'); return; }
  syncListener('saving');
  try {
    const { db, fsM } = await firebase();
    await fsM.setDoc(fsM.doc(db, COLLECTION, p.id), JSON.parse(JSON.stringify(p)));
    syncListener('saved');
  } catch (e) {
    console.warn('Cloud save failed', e);
    syncListener('offline');
  }
}
