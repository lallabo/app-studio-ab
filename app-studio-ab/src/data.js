// Archivio: locale sul dispositivo, oppure sincronizzato con il tuo Firebase (gratuito)
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, collection, doc, setDoc, deleteDoc, onSnapshot, getDoc, Bytes } from 'firebase/firestore';

const LKEY = 'sab.items', CKEY = 'sab.fbconfig';
const subs = new Set();
export const store = { items: {}, mode: 'local', user: null, error: '', configured: false };
let fs = null, auth = null, unsub = null;

const clean = o => JSON.parse(JSON.stringify(o));
const loadLocal = () => { try { return JSON.parse(localStorage.getItem(LKEY) || '{}'); } catch { return {}; } };
const saveLocal = () => { try { localStorage.setItem(LKEY, JSON.stringify(store.items)); } catch {} };
const emit = () => subs.forEach(f => f());
export const onChange = f => subs.add(f);

export function getConfig() { try { return JSON.parse(localStorage.getItem(CKEY) || 'null'); } catch { return null; } }
// Accetta lo snippet copiato dalla console Firebase (const firebaseConfig = {...}) o un JSON
export function parseConfig(text) {
  const keys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
  const c = {};
  for (const k of keys) { const m = text.match(new RegExp('["\']?' + k + '["\']?\\s*:\\s*["\']([^"\']+)["\']')); if (m) c[k] = m[1]; }
  return c.apiKey && c.projectId && c.appId ? c : null;
}
export function saveConfig(c) { localStorage.setItem(CKEY, JSON.stringify(c)); location.reload(); }
export function removeConfig() { localStorage.removeItem(CKEY); location.reload(); }

export function init() {
  store.items = loadLocal();
  const cfg = getConfig();
  if (!cfg) { store.mode = 'local'; emit(); return; }
  store.configured = true; store.mode = 'login';
  try {
    const app = initializeApp(cfg);
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    try { fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
    catch { fs = initializeFirestore(app, { localCache: memoryLocalCache() }); }
  } catch (e) { store.mode = 'local'; store.error = 'Configurazione Firebase non valida'; emit(); return; }
  onAuthStateChanged(auth, u => {
    if (unsub) { unsub(); unsub = null; }
    store.user = u ? { uid: u.uid, email: u.email } : null;
    if (!u) { store.mode = 'login'; store.items = loadLocal(); emit(); return; }
    store.mode = 'cloud';
    let first = true;
    unsub = onSnapshot(collection(fs, 'users', u.uid, 'items'), snap => {
      const next = {}; snap.forEach(d => { next[d.id] = { ...d.data(), id: d.id }; });
      if (first) {
        first = false;
        // primo accesso: porta nel cloud quello che avevi già sul telefono
        if (!snap.size) { const loc = loadLocal(); for (const it of Object.values(loc)) { next[it.id] = it; setDoc(doc(fs, 'users', u.uid, 'items', it.id), clean(it)).catch(() => {}); } }
      }
      store.items = next; store.error = ''; emit();
    }, err => { store.error = 'Sincronizzazione non riuscita: ' + (err.code || err.message); emit(); });
  });
}

export function put(it) {
  it = { ...it, upd: Date.now() }; store.items[it.id] = it;
  if (store.mode === 'cloud' && store.user) setDoc(doc(fs, 'users', store.user.uid, 'items', it.id), clean(it)).catch(e => { store.error = 'Salvataggio non riuscito: ' + (e.code || ''); emit(); });
  else saveLocal();
  emit(); return it;
}
export function del(id) {
  delete store.items[id];
  if (store.mode === 'cloud' && store.user) deleteDoc(doc(fs, 'users', store.user.uid, 'items', id)).catch(() => {});
  else saveLocal();
  emit();
}
const ERR = { 'auth/invalid-credential': 'Email o password errate', 'auth/wrong-password': 'Password errata', 'auth/user-not-found': 'Account inesistente', 'auth/email-already-in-use': 'Esiste già un account con questa email: usa Accedi', 'auth/weak-password': 'Password troppo corta (minimo 6 caratteri)', 'auth/invalid-email': 'Email non valida', 'auth/network-request-failed': 'Nessuna connessione internet', 'auth/operation-not-allowed': 'In Firebase attiva l’accesso Email/Password (vedi guida)' };
const msg = e => ERR[e.code] || e.message || 'Errore';
export async function login(email, pw) { try { await signInWithEmailAndPassword(auth, email, pw); return ''; } catch (e) { return msg(e); } }
export async function register(email, pw) { try { await createUserWithEmailAndPassword(auth, email, pw); return ''; } catch (e) { return msg(e); } }
export async function resetPw(email) { try { await sendPasswordResetEmail(auth, email); return 'Ti ho inviato un’email per reimpostare la password'; } catch (e) { return msg(e); } }
export async function logout() { await signOut(auth); }
export function importItems(arr) { for (const it of arr) if (it && typeof it.id === 'string' && it.kind) put(it); }

/* ---------- allegati: nel tuo Firestore (gratis, a blocchi) oppure sul dispositivo ---------- */
const CH = 900 * 1024;
let idb = null;
function db() { return idb || (idb = new Promise((res, rej) => { const r = indexedDB.open('sab-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }
async function idbDo(mode, fn) { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction('f', mode), st = tx.objectStore('f'), r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); }); }
const cloud = () => store.mode === 'cloud' && store.user;
const fref = (id, i) => i === undefined ? doc(fs, 'users', store.user.uid, 'files', id) : doc(fs, 'users', store.user.uid, 'files', id, 'c', String(i));
export async function putFile(id, blob, onProg) {
  const u8 = new Uint8Array(await blob.arrayBuffer());
  await idbDo('readwrite', st => st.put(blob, id)).catch(() => {});
  if (!cloud()) return;
  const n = Math.max(1, Math.ceil(u8.length / CH));
  for (let i = 0; i < n; i++) { await setDoc(fref(id, i), { d: Bytes.fromUint8Array(u8.subarray(i * CH, (i + 1) * CH)) }); onProg && onProg((i + 1) / n); }
  await setDoc(fref(id), { n, size: u8.length, type: blob.type || 'application/octet-stream' });
}
export async function getFile(id) {
  const loc = await idbDo('readonly', st => st.get(id)).catch(() => null);
  if (loc) return loc;
  if (!cloud()) throw new Error('Allegato non disponibile su questo dispositivo');
  const m = await getDoc(fref(id)); if (!m.exists()) throw new Error('Allegato non ancora caricato: riprova tra poco');
  const { n, type } = m.data(), parts = [];
  for (let i = 0; i < n; i++) { const c = await getDoc(fref(id, i)); parts.push(c.data().d.toUint8Array()); }
  const blob = new Blob(parts, { type }); idbDo('readwrite', st => st.put(blob, id)).catch(() => {});
  return blob;
}
export async function delFile(id) {
  idbDo('readwrite', st => st.delete(id)).catch(() => {});
  if (!cloud()) return;
  try { const m = await getDoc(fref(id)); const n = m.exists() ? m.data().n : 30; await deleteDoc(fref(id)); for (let i = 0; i < n; i++) await deleteDoc(fref(id, i)).catch(() => {}); } catch {}
}
