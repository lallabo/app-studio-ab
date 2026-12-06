// Voce, notifiche, vibrazione: Android nativo, con ripiego web sul PC
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App } from '@capacitor/app';
import { pad, ymd, addD, today, pymd } from './parse.js';

export const native = Capacitor.isNativePlatform();
export { App };
export const tap = () => { if (native) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}); };

/* ---------- dettatura ---------- */
export async function dictate(onListening) {
  if (native) {
    const { available } = await SpeechRecognition.available();
    if (!available) throw new Error('Riconoscimento vocale non disponibile: installa o aggiorna l’app Google');
    const p = await SpeechRecognition.requestPermissions();
    if (p.speechRecognition !== 'granted') throw new Error('Serve il permesso del microfono');
    const r = await SpeechRecognition.start({ language: 'it-IT', maxResults: 1, prompt: 'Detta: cosa, quando, priorità…', partialResults: false, popup: true });
    return (r.matches && r.matches[0]) || '';
  }
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) throw new Error('Questo browser non supporta la dettatura: usa Chrome o Edge');
  return new Promise((res, rej) => {
    const r = new R(); let done = false, text = '';
    r.lang = 'it-IT'; r.interimResults = false; r.maxAlternatives = 1; r.continuous = false;
    r.onresult = e => { text = Array.from(e.results).map(x => x[0].transcript).join(' '); };
    r.onerror = e => { if (!done) { done = true; rej(new Error(e.error === 'not-allowed' ? 'Microfono non consentito nel browser' : e.error === 'no-speech' ? 'Non ho sentito nulla' : 'Dettatura interrotta')); } };
    r.onend = () => { if (!done) { done = true; res(text); } };
    r.start(); onListening && onListening(() => r.stop());
  });
}

/* ---------- notifiche ---------- */
let onAct = () => {}, webTimers = [];
export async function setupAlerts(handler) {
  onAct = handler;
  if (!native) return;
  try {
    await LocalNotifications.createChannel({ id: 'promemoria', name: 'Promemoria attività', description: 'Scadenze, insistenze e riepiloghi', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: '#e0475f' });
    await LocalNotifications.registerActionTypes({ types: [
      { id: 'TASK', actions: [{ id: 'done', title: 'Fatto' }, { id: 'snooze', title: 'Tra 1 ora' }, { id: 'tomorrow', title: 'Domani' }] },
      { id: 'DIGEST', actions: [{ id: 'open', title: 'Apri' }] }
    ] });
    await LocalNotifications.addListener('localNotificationActionPerformed', a => onAct(a.actionId, a.notification.extra || {}));
  } catch {}
}
export async function alertStatus() {
  if (native) {
    let display = 'prompt', exact = 'granted';
    try { display = (await LocalNotifications.checkPermissions()).display; } catch {}
    try { exact = (await LocalNotifications.checkExactNotificationSetting()).exact_alarm; } catch {}
    return { display, exact };
  }
  return { display: 'Notification' in window ? Notification.permission.replace('default', 'prompt') : 'unsupported', exact: 'granted' };
}
export async function askAlerts() {
  if (native) { try { await LocalNotifications.requestPermissions(); } catch {} return alertStatus(); }
  if ('Notification' in window) await Notification.requestPermission();
  return alertStatus();
}
export async function askExact() { try { await LocalNotifications.changeExactNotificationSetting(); } catch {} return alertStatus(); }

const when = (d, hm) => { const [h, m] = hm.split(':').map(Number); const x = pymd(d); x.setHours(h, m, 0, 0); return x.getTime(); };
const short = (a, n = 5) => a.slice(0, n).map(t => '• ' + t.title).join('\n') + (a.length > n ? `\n…e altre ${a.length - n}` : '');
const PR = ['', 'bassa', 'media', 'alta'];

// Costruisce tutti gli alert dei prossimi 7 giorni a partire dai dati attuali
export function buildPlan(items, s) {
  const now = Date.now(), all = Object.values(items), T = all.filter(i => i.kind === 'task' && !i.done && !i.deleted), H = all.filter(i => i.kind === 'habit');
  const out = [];
  const nagOn = t => t.nag === true || (t.nag !== false && (s.nag === 'all' || (s.nag === 'important' && (t.prio | 0) >= 2)));
  for (const t of T) {
    if (!t.due || !t.time) continue;
    const due = when(t.due, t.time);
    const rem = t.rem ?? s.rem;
    let at = due - rem * 60000;
    if (t.snz && t.snz > now) at = t.snz;
    if (at > now) out.push({ at, title: t.title, body: (rem && at < due ? `Tra ${rem >= 60 ? Math.round(rem / 60) + ' h' : rem + ' min'} · ` : '') + `ore ${t.time}` + (t.prio ? ` · priorità ${PR[t.prio]}` : ''), extra: { task: t.id }, type: 'TASK' });
    if (nagOn(t)) {
      const base = Math.max(due, t.snz || 0);
      for (let k = 1; k <= s.nagTimes; k++) { const a = base + k * s.nagEvery * 60000; if (a > now) out.push({ at: a, title: 'Ancora da fare: ' + t.title, body: `Era per le ${t.time}. Segnala come fatta o rimandala.`, extra: { task: t.id }, type: 'TASK' }); }
    }
  }
  for (let d = 0; d < 7; d++) {
    const day = addD(today(), d);
    const list = T.filter(t => t.due && t.due <= day).sort((a, b) => (b.prio | 0) - (a.prio | 0));
    const late = list.filter(t => t.due < day);
    const m = when(day, s.morning), e = when(day, s.evening);
    if (s.digest && m > now && list.length) out.push({ at: m, title: `${list.length} ${list.length === 1 ? 'attività' : 'attività'} per oggi` + (late.length ? ` · ${late.length} in ritardo` : ''), body: short(list), extra: { view: 'list' }, type: 'DIGEST' });
    if (s.digest && e > now) {
      const hab = H.filter(h => !(h.log && h.log[day] === true)).map(h => h.name);
      if (list.length || hab.length) out.push({ at: e, title: list.length ? `Non fatte oggi: ${list.length}` : 'Abitudini da segnare', body: (list.length ? short(list) : '') + (hab.length ? (list.length ? '\n' : '') + 'Abitudini: ' + hab.slice(0, 4).join(', ') : ''), extra: { view: list.length ? 'list' : 'habits' }, type: 'DIGEST' });
    }
  }
  return out.sort((a, b) => a.at - b.at).slice(0, 320);
}

let schedT = null;
export function scheduleAlerts(items, s) { clearTimeout(schedT); schedT = setTimeout(() => doSchedule(items, s), 1200); }
async function doSchedule(items, s) {
  const plan = buildPlan(items, s);
  if (native) {
    try {
      const st = await alertStatus(); if (st.display !== 'granted') return;
      const exact = st.exact === 'granted';
      const pend = await LocalNotifications.getPending();
      if (pend.notifications.length) await LocalNotifications.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });
      const ns = plan.map((p, i) => ({ id: i + 1, title: p.title, body: p.body.split('\n')[0], largeBody: p.body, schedule: { at: new Date(p.at), allowWhileIdle: true }, channelId: 'promemoria', actionTypeId: p.type, extra: p.extra, smallIcon: 'ic_stat_ab', iconColor: '#e0475f', isExactNotification: exact, autoCancel: true }));
      for (let i = 0; i < ns.length; i += 60) await LocalNotifications.schedule({ notifications: ns.slice(i, i + 60) });
    } catch (e) { console.warn(e); }
    return;
  }
  // PC: avvisi finché la pagina o l'app installata è aperta (prossime 24 ore)
  webTimers.forEach(clearTimeout); webTimers = [];
  const lim = Date.now() + 864e5;
  for (const p of plan) if (p.at < lim) webTimers.push(setTimeout(() => webNotify(p), p.at - Date.now()));
}
async function webNotify(p) {
  onAct('shown', p);
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) { r.showNotification(p.title, { body: p.body, icon: 'icon-192.png', tag: p.title, data: p.extra }); return; } } catch {}
  try { const n = new Notification(p.title, { body: p.body, icon: 'icon-192.png' }); n.onclick = () => { window.focus(); onAct('tap', p.extra); }; } catch {}
}
export const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
export { ymd };
