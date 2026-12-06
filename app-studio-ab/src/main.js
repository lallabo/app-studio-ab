import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import { parse, splitDictation, pad, ymd, pymd, addD, today, MO } from './parse.js';
import { store, init, onChange, put as sput, del as sdel, getConfig, parseConfig, saveConfig, removeConfig, login, register, resetPw, logout, importItems } from './data.js';
import { native, App, tap, dictate, setupAlerts, alertStatus, askAlerts, askExact, scheduleAlerts } from './native.js';
import { putFile, getFile, delFile } from './data.js';
import { G, saveG, gcalStatus, gcalConnect, listCals, gcalSync, gcalRemoveAll, gcalEvents, gcalLink } from './gcal.js';
import { updateWidget } from './widget.js';
import MANUALE from '../MANUALE.md?raw';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const okD = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const okT = s => typeof s === 'string' && /^\d{2}:\d{2}$/.test(s);
const WD = ['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'];
const WDS = ['dom','lun','mar','mer','gio','ven','sab'];
const MOS = ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
const PAL = ['#e0475f','#4a7bd8','#2f9e6b','#e39a2f','#7b61d9','#149bb0','#6a6e77'];
const PRIO = ['Nessuna','Bassa','Media','Alta'];
const REP = { '': 'Non si ripete', d: 'Ogni giorno', wd: 'Giorni feriali', w: 'Ogni settimana', m: 'Ogni mese', y: 'Ogni anno' };
const REM = [[null, 'Predefinito'], [0, 'All’ora esatta'], [5, '5 min prima'], [15, '15 min prima'], [30, '30 min prima'], [60, '1 ora prima'], [120, '2 ore prima'], [1440, '1 giorno prima']];
const noAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const sv = p => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  today: sv('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15.5" r="1.8" fill="currentColor"/>'),
  week: sv('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M7 15h10"/>'),
  inbox: sv('<path d="M3 13l3-8h12l3 8v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1 3h6l1-3h5"/>'),
  all: sv('<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>'),
  done: sv('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),
  late: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5M12 16h.01"/>'),
  cal: sv('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  grid: sv('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>'),
  timer: sv('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'),
  habit: sv('<path d="M12 21v-9"/><path d="M12 12C12 8 9 6 5 6c0 4 3 6 7 6z"/><path d="M12 12c0-3 2-5.5 6-5.5 0 3.5-2 5.5-6 5.5z"/>'),
  gear: sv('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
  plus: sv('<path d="M12 5v14M5 12h14"/>'), x: sv('<path d="M6 6l12 12M18 6L6 18"/>'),
  tag: sv('<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>'),
  rep: sv('<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>'),
  sub: sv('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12l3 3 5-6"/>'),
  note: sv('<path d="M5 4h14v16H5zM8 9h8M8 13h8M8 17h5"/>'),
  bell: sv('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  trash: sv('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  mic: sv('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  clip: sv('<path d="M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15.5 7"/>'),
  cam: sv('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  file: sv('<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>'),
  gcal: sv('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5"/>'),
  board: sv('<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>'),
  tline: sv('<path d="M3 5h18M3 12h18M3 19h18" opacity=".35"/><rect x="5" y="3.5" width="8" height="3" rx="1.5" fill="currentColor"/><rect x="9" y="10.5" width="10" height="3" rx="1.5" fill="currentColor"/><rect x="4" y="17.5" width="6" height="3" rx="1.5" fill="currentColor"/>'),
  hist: sv('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'),
  bin: sv('<path d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  book: sv('<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-4a3 3 0 0 0-3 3"/><path d="M20 4v14h-6"/>'),
  more: sv('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'),
  l: sv('<path d="M15 6l-6 6 6 6"/>'), r: sv('<path d="M9 6l6 6-6 6"/>')
};
document.querySelectorAll('[data-act=dictate],[data-act=stoplisten]').forEach(b => { b.innerHTML = I.mic; });

/* ---------- impostazioni ---------- */
const DEF = { morning: '08:30', evening: '20:30', rem: 0, nag: 'all', nagEvery: 60, nagTimes: 3, digest: true, banner: true };
let SET = { ...DEF };
try { SET = { ...DEF, ...JSON.parse(localStorage.getItem('sab.settings') || '{}') }; } catch {}
const saveSet = () => { try { localStorage.setItem('sab.settings', JSON.stringify(SET)); } catch {} scheduleAlerts(store.items, SET); };

const S = { view: 'list', filter: 'today', q: '', sel: null, showDone: true, board: null, histN: 200, tlSpan: 31, tlStart: null, tlGroup: 'list', tlDone: true, confirmB: false, drawer: false, addingList: false, confirmL: null, cal: [new Date().getFullYear(), new Date().getMonth()], calDay: today(), undo: null, stale: false, ac: null, alerts: { display: 'prompt', exact: 'granted' }, authErr: '', authMode: 'login', ev: {}, evKey: '', gst: 'prompt', cals: null };

/* ---------- dati ---------- */
function norm(v) {
  const k = v.kind;
  if (k === 'task') return { ...v, title: String(v.title || ''), notes: String(v.notes || ''), due: okD(v.due) ? v.due : null, time: okT(v.time) ? v.time : null, prio: Math.max(0, Math.min(3, v.prio | 0)), tags: Array.isArray(v.tags) ? v.tags.map(String) : [], subs: Array.isArray(v.subs) ? v.subs.filter(s => s && typeof s === 'object').map(s => ({ id: String(s.id || uid()), t: String(s.t || ''), d: !!s.d })) : [], list: typeof v.list === 'string' ? v.list : null, rep: Object.hasOwn(REP, v.rep) ? v.rep : '', done: !!v.done, created: +v.created || 0, doneAt: +v.doneAt || null, rem: Number.isFinite(v.rem) ? v.rem : null, nag: typeof v.nag === 'boolean' ? v.nag : null, snz: +v.snz || null, start: okD(v.start) ? v.start : null, board: typeof v.board === 'string' ? v.board : null, col: typeof v.col === 'string' ? v.col : null, deleted: +v.deleted || null, from: typeof v.from === 'string' ? v.from : null, att: Array.isArray(v.att) ? v.att.filter(a => a && typeof a.id === 'string').map(a => ({ id: a.id.replace(/[^a-z0-9]/gi, ''), name: String(a.name || 'allegato'), type: String(a.type || ''), size: +a.size || 0, thumb: typeof a.thumb === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.thumb) ? a.thumb : null })) : [] };
  if (k === 'list') return { ...v, name: String(v.name || 'Lista'), color: Math.abs(v.color | 0) % PAL.length, created: +v.created || 0 };
  if (k === 'board') return { ...v, name: String(v.name || 'Bacheca'), cols: Array.isArray(v.cols) && v.cols.length ? v.cols.filter(c => c && typeof c.id === 'string').map(c => ({ id: c.id.replace(/[^a-z0-9]/gi, ''), name: String(c.name || 'Colonna'), done: !!c.done })) : defCols(), created: +v.created || 0 };
  if (k === 'habit') return { ...v, name: String(v.name || ''), log: v.log && typeof v.log === 'object' && !Array.isArray(v.log) ? v.log : {}, created: +v.created || 0 };
  if (k === 'focus') return { ...v, mins: Math.max(0, +v.mins || 0), date: okD(v.date) ? v.date : today() };
  if (k === 'timer') return { ...v, dur: +v.dur || 1500000, left: +v.left || +v.dur || 1500000, end: +v.end || null, start: +v.start || null, mode: v.mode === 'break' ? 'break' : 'focus', task: typeof v.task === 'string' ? v.task : null };
  return null;
}
let ITEMS = {};
const rebuild = () => { ITEMS = {}; for (const v of Object.values(store.items)) { if (!v || typeof v.id !== 'string') continue; const n = norm(v); if (n) ITEMS[n.id] = n; } };
const put = (it, quiet) => { const r = sput(it); if (quiet) { ITEMS[r.id] = norm(r); } return r; };
const del = id => sdel(id);
const all = k => Object.values(ITEMS).filter(i => i.kind === k);
const tasks = () => all('task').filter(t => !t.deleted);
const trash = () => all('task').filter(t => t.deleted).sort((a, b) => b.deleted - a.deleted);
const boards = () => all('board').sort((a, b) => a.created - b.created);
const defCols = () => [{ id: 'c1', name: 'Da fare', done: false }, { id: 'c2', name: 'In corso', done: false }, { id: 'c3', name: 'In attesa', done: false }, { id: 'c4', name: 'Fatto', done: true }];
const doneCol = b => b && b.cols.find(c => c.done);
const colOf = (t, b) => b.cols.some(c => c.id === t.col) ? t.col : (t.done && doneCol(b) ? doneCol(b).id : b.cols[0].id);
const hm = ts => { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const lists = () => all('list').sort((a, b) => a.created - b.created);
function ensureDefaults() {
  if (localStorage.getItem('sab.init')) return;
  if (store.mode === 'login') return;
  if (!lists().length && !tasks().length) {
    sput({ id: uid(), kind: 'list', name: 'Lavoro', color: 0, created: Date.now() });
    sput({ id: uid() + 'b', kind: 'list', name: 'Studio AB', color: 1, created: Date.now() + 1 });
    sput({ id: uid() + 'c', kind: 'list', name: 'Personale', color: 2, created: Date.now() + 2 });
  }
  localStorage.setItem('sab.init', '1');
}

/* ---------- utilità ---------- */
function fmtD(s, long) {
  const td = today(); if (!long) { if (s === td) return 'Oggi'; if (s === addD(td, 1)) return 'Domani'; if (s === addD(td, -1)) return 'Ieri'; }
  const d = pymd(s), y = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
  return long ? `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}${y}` : `${WDS[d.getDay()]} ${d.getDate()} ${MOS[d.getMonth()]}${y}`;
}
const cmp = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.time || '99').localeCompare(b.time || '99') || b.prio - a.prio || a.created - b.created;
function nextDue(s, r) {
  const d = pymd(s);
  if (r === 'd') d.setDate(d.getDate() + 1); else if (r === 'w') d.setDate(d.getDate() + 7);
  else if (r === 'wd') { do d.setDate(d.getDate() + 1); while (d.getDay() % 6 === 0); }
  else { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + (r === 'm' ? 1 : 12)); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  return ymd(d);
}
const mmss = ms => { const s = Math.ceil(ms / 1000); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
let tt;
function toast(msg, undo) { const el = $('#toast'); el.innerHTML = '<span></span>' + (undo ? '<button data-act="undo">Annulla</button>' : ''); el.firstChild.textContent = msg; S.undo = undo || null; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 6000); }
function beep() { try { const a = S.ac || (S.ac = new (window.AudioContext || window.webkitAudioContext)()); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.001, a.currentTime); g.gain.exponentialRampToValueAtTime(.2, a.currentTime + .03); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .9); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .9); } catch {} }
const TIPS = `<div class="tips"><span>Tocca il microfono e parla, ad esempio:</span><span><code>Chiamare il notaio domani alle 3 del pomeriggio, urgente</code></span><span><code>Report fondo ogni lunedì alle 9 nella lista lavoro</code></span><span><code>Pagare F24 tra due giorni, ricordamelo un’ora prima</code></span><span><code>Comprare toner domani poi chiamare la banca venerdì alle 10</code></span></div>`;
const empty = (h, p, tips) => `<div class="empty"><h3>${esc(h)}</h3><div>${esc(p)}</div>${tips ? TIPS : ''}</div>`;

/* ---------- aggiunta: scritta o dettata ---------- */
function addTask(raw, extra = {}) {
  if (!raw.trim()) return null;
  const p = parse(raw); let list = null;
  if (p.list) {
    const L = lists().find(l => noAcc(l.name.toLowerCase()).startsWith(noAcc(p.list.toLowerCase())));
    if (L) list = L.id; else list = put({ id: uid(), kind: 'list', name: p.list[0].toUpperCase() + p.list.slice(1), color: lists().length % PAL.length, created: Date.now() }, 1).id;
  } else if (S.view === 'list' && S.filter.startsWith('l:')) list = S.filter.slice(2);
  const tags = [...p.tags]; if (S.view === 'list' && S.filter.startsWith('t:') && !tags.includes(S.filter.slice(2))) tags.push(S.filter.slice(2));
  const due = p.due || extra.due || (S.view === 'list' && (S.filter === 'today' || S.filter === 'week') ? today() : null);
  return put({ id: uid(), kind: 'task', title: p.title, notes: '', due, start: p.start || null, board: extra.board || null, col: extra.col || null, time: p.time, prio: p.prio, tags, subs: [], list, rep: p.rep, rem: p.rem, nag: null, att: [], done: false, created: Date.now(), doneAt: null, snz: null });
}
function preview() {
  const v = $('#qa').value, el = $('#qp'); if (!v.trim()) { el.innerHTML = ''; return; }
  const p = parse(v), c = [];
  if (p.due) c.push(fmtD(p.due) + (p.time ? ' · ' + p.time : ''));
  if (p.rep) c.push(REP[p.rep]); if (p.prio) c.push('Priorità ' + PRIO[p.prio].toLowerCase());
  if (p.rem) c.push('Avviso ' + (p.rem >= 60 ? p.rem / 60 + ' h' : p.rem + ' min') + ' prima');
  if (p.list) c.push('Lista ' + p.list); p.tags.forEach(x => c.push('#' + x));
  el.innerHTML = c.map(x => `<span class="chip">${esc(x)}</span>`).join('');
}
let stopFn = null;
async function voiceAdd(target) {
  try {
    if (!native) { $('#listen').hidden = false; }
    tap();
    const text = await dictate(stop => { stopFn = stop; });
    $('#listen').hidden = true; stopFn = null;
    if (!text.trim()) { toast('Non ho sentito nulla, riprova'); return; }
    if (target === 'notes') { const t = ITEMS[S.sel]; if (t) { put({ ...t, notes: (t.notes ? t.notes + '\n' : '') + text }); renderDetail(); toast('Nota aggiunta'); } return; }
    const parts = splitDictation(text), added = [];
    const ex = target === 'day' ? { due: S.calDay } : target && target.startsWith('kb:') ? { board: S.board, col: target.slice(3) } : {};
    for (const p of parts) { const r = addTask(p, ex); if (r) added.push(r); }
    if (!added.length) return;
    const first = ITEMS[added[0].id] || norm(added[0]);
    toast(added.length === 1 ? `Aggiunta: ${first.title}${first.due ? ' · ' + fmtD(first.due) + (first.time ? ' ' + first.time : '') : ''}` : `Aggiunte ${added.length} attività`, () => added.forEach(a => del(a.id)));
  } catch (e) { $('#listen').hidden = true; toast(e.message || 'Dettatura non riuscita'); }
}

/* ---------- allegati ---------- */
const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
async function shrink(f) {
  try {
    const bmp = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
    const tk = 160 / Math.max(bmp.width, bmp.height), tc = document.createElement('canvas'); tc.width = Math.round(bmp.width * tk); tc.height = Math.round(bmp.height * tk); tc.getContext('2d').drawImage(bmp, 0, 0, tc.width, tc.height);
    return { blob: blob && blob.size < f.size ? blob : f, thumb: tc.toDataURL('image/jpeg', .6), jpg: !!(blob && blob.size < f.size) };
  } catch { return { blob: f, thumb: null }; }
}
async function addFiles(files) {
  for (const f of files) {
    if (!ITEMS[S.sel]) return;
    if (f.size > 15 * 1048576) { toast('«' + f.name + '» supera 15 MB: non allegato'); continue; }
    let blob = f, thumb = null, name = f.name || 'foto.jpg';
    if ((f.type || '').startsWith('image/')) { const r = await shrink(f); blob = r.blob; thumb = r.thumb; if (r.jpg) name = name.replace(/\.[^.]+$/, '') + '.jpg'; }
    const a = { id: uid(), name, type: blob.type || f.type || 'application/octet-stream', size: blob.size, thumb };
    const cur = ITEMS[S.sel]; put({ ...cur, att: [...cur.att, a] }); renderDetail();
    toast('Salvataggio di «' + name + '»…');
    try { await putFile(a.id, blob); toast('Allegato salvato: ' + name); } catch { toast('Allegato non salvato: riprova con la connessione attiva'); }
  }
}
async function openAtt(a) {
  try {
    toast('Apro «' + a.name + '»…');
    const blob = await getFile(a.id);
    if (native) {
      const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
      const w = await Filesystem.writeFile({ path: 'allegati/' + a.name.replace(/[^\w.\- ]+/g, '_'), data: b64, directory: Directory.Cache, recursive: true });
      await FileOpener.open({ filePath: w.uri, contentType: a.type || blob.type });
    } else {
      const url = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = url; if (!/^(image\/|application\/pdf)/.test(a.type)) l.download = a.name; else l.target = '_blank';
      document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  } catch (e) { toast(e.message || 'Impossibile aprire l’allegato'); }
}

/* ---------- appuntamenti del calendario ---------- */
async function loadEvents(from, to) {
  const key = from + to + G.show; if (S.evKey === key) return; S.evKey = key;
  const ev = await gcalEvents(from, to), by = {};
  for (const e of ev) { const d = new Date(e.start); const k = e.allDay ? new Date(e.start + d.getTimezoneOffset() * 60000) : d; const day = ymd(k); (by[day] = by[day] || []).push(e); }
  S.ev = by; if (!busy($('#mc'))) renderMain();
}
const evRow = e => `<li class="task evt"><span class="evd" style="background:${/^#[0-9a-f]{6}$/i.test(e.color || '') ? e.color : 'var(--p1)'}"></span><div class="tb"><div class="tt">${esc(e.title)}</div><div class="tm"><span>${e.allDay ? 'Tutto il giorno' : new Date(e.start).toTimeString().slice(0, 5) + '–' + new Date(e.end).toTimeString().slice(0, 5)}</span>${e.location ? `<span>${esc(e.location)}</span>` : ''}<span>Google Calendar</span></div></div></li>`;

/* ---------- azioni ---------- */
function toggle(id) {
  const t = ITEMS[id]; if (!t) return; const prev = { ...t };
  tap();
  const b = t.board && ITEMS[t.board], dc = doneCol(b);
  if (!t.done && t.rep && t.due) {
    // ricorrente: resta nello storico una copia «fatta», l'originale passa alla prossima data
    const copy = { ...t, id: uid(), done: true, doneAt: Date.now(), rep: '', from: t.id, att: [], snz: null, col: dc ? dc.id : t.col, created: Date.now() };
    let n = nextDue(t.due, t.rep); while (n < today()) n = nextDue(n, t.rep);
    put(copy, 1); put({ ...t, due: n, start: t.start ? addD(t.start, Math.round((pymd(n) - pymd(t.due)) / 864e5)) : null, snz: null, subs: t.subs.map(s => ({ ...s, d: false })), runs: (t.runs | 0) + 1, col: b ? b.cols.find(c => !c.done)?.id || t.col : t.col });
    toast('Fatta · prossima: ' + fmtD(n), () => { sdel(copy.id); put(prev); });
  } else {
    let col = t.col; if (b && dc) col = !t.done ? dc.id : (colOf(t, b) === dc.id ? (b.cols.find(c => !c.done)?.id || col) : col);
    put({ ...t, done: !t.done, col, snz: null, doneAt: t.done ? null : Date.now() }); if (!t.done) toast('Fatta · resta nello storico', () => put(prev));
  }
}
function saveField(f, v) {
  const t = ITEMS[S.sel]; if (!t) return; let val = v;
  if (f === 'tags') val = v.split(',').map(s => s.trim().replace(/^#/, '').toLowerCase()).filter(Boolean);
  if (f === 'due' || f === 'time' || f === 'list' || f === 'start' || f === 'col') val = v || null;
  if (f === 'board') { const b = ITEMS[v]; put({ ...t, board: v || null, col: b ? (t.done && doneCol(b) ? doneCol(b).id : b.cols[0].id) : null }); return; }
  if (f === 'col') { moveCard(t.id, v); return; }
  if (f === 'rem') val = v === '' ? null : +v;
  if (f === 'nag') val = v === '' ? null : v === '1';
  if (f === 'title' && !v.trim()) return;
  const n = { ...t, [f]: val, snz: null }; if (f === 'due' && !val) n.time = null;
  put(n);
}
let pendingAct = null;
function onAlertAction(act, x) {
  if (act === 'shown') { toast(x.title); beep(); return; }
  const t = x.task && ITEMS[x.task];
  if (x.task && !t) { pendingAct = [act, x]; return; } // dati non ancora caricati: riprova appena arrivano
  if (act === 'done' && t) { if (!t.done) toggle(t.id); return; }
  if (act === 'snooze' && t) { put({ ...t, snz: Date.now() + 3600e3 }); toast('Rimandata di un’ora: ' + t.title); return; }
  if (act === 'tomorrow' && t) { put({ ...t, due: addD(today(), 1), snz: null }); toast('Spostata a domani: ' + t.title); return; }
  if (t) { S.view = 'list'; S.sel = t.id; render(); return; }
  if (x.view) { S.view = x.view; S.filter = 'today'; S.sel = null; render(); }
}

/* ---------- disegno ---------- */
const busy = r => { const a = document.activeElement; return r && a && r.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
function render(guard) {
  S.stale = false;
  if (guard && busy($('#sl'))) S.stale = true; else renderSide();
  renderFoot(); renderHead(); renderBn();
  if (guard && busy($('#mc'))) S.stale = true; else renderMain();
  if (guard && S.dFor === S.sel && busy($('#dp'))) S.stale = true; else renderDetail();
}
function renderFoot() {
  const el = $('#sync'), m = store.mode === 'cloud' ? ['cloud', 'Sincronizzato · ' + (store.user?.email || '')] : store.mode === 'login' ? ['wait', 'Accedi per sincronizzare'] : ['local', 'Solo su questo dispositivo'];
  if (store.error) m.splice(0, 2, 'error', store.error);
  el.className = 'sync ' + m[0]; el.lastChild.textContent = m[1];
}
function counts() { const T = tasks().filter(t => !t.done), td = today(), wk = addD(td, 6); return { T, today: T.filter(t => t.due && t.due <= td).length, late: T.filter(t => t.due && t.due < td).length, week: T.filter(t => t.due && t.due <= wk).length, inbox: T.filter(t => !t.list).length, all: T.length }; }
function renderSide() {
  const c = counts(), T = c.T;
  const nav = (f, ic, lab, n) => `<button class="nv ${S.view === 'list' && S.filter === f && !S.q ? 'on' : ''}" data-act="nav" data-f="${esc(f)}">${ic}<span>${esc(lab)}</span>${n ? `<span class="c">${n}</span>` : ''}</button>`;
  const vw = (v, ic, lab) => `<button class="nv ${S.view === v ? 'on' : ''}" data-act="view" data-v="${v}">${ic}<span>${lab}</span></button>`;
  const L = lists().map(l => `<div class="lr" data-lid="${esc(l.id)}">${nav('l:' + l.id, `<i class="dot" style="background:${PAL[l.color]}"></i>`, l.name, T.filter(t => t.list === l.id).length)}<button class="lx ${S.confirmL === l.id ? 'cf' : ''}" data-act="${S.confirmL === l.id ? 'ldel2' : 'ldel'}" aria-label="Elimina lista">${S.confirmL === l.id ? 'Elimina' : I.x}</button></div>`).join('');
  const tags = [...new Set(T.flatMap(t => t.tags))].sort();
  $('#sl').innerHTML = nav('today', I.today, 'Oggi', c.today) + nav('late', I.late, 'In ritardo', c.late) + nav('week', I.week, 'Prossimi 7 giorni', c.week) + nav('inbox', I.inbox, 'Posta in arrivo', c.inbox) + nav('all', I.all, 'Tutte', c.all) + nav('done', I.hist, 'Storico fatte', tasks().filter(t => t.done).length) + nav('trash', I.bin, 'Cestino', trash().length)
    + '<div class="sh">Strumenti</div>' + vw('cal', I.cal, 'Calendario') + vw('kb', I.board, 'Bacheca Kanban') + vw('tl', I.tline, 'Linea temporale') + vw('mx', I.grid, 'Matrice priorità') + vw('focus', I.timer, 'Focus') + vw('habits', I.habit, 'Abitudini') + vw('settings', I.gear, 'Impostazioni e sync') + vw('guide', I.book, 'Guida all’uso')
    + `<div class="sh">Liste<button class="ib" data-act="addlist" aria-label="Nuova lista">${I.plus}</button></div>` + (S.addingList ? '<input id="newlist" class="nl" placeholder="Nome lista, poi Invio" enterkeyhint="done">' : '') + L
    + (tags.length ? '<div class="sh">Etichette</div>' + tags.map(g => nav('t:' + g, I.tag, '#' + g, T.filter(t => t.tags.includes(g)).length)).join('') : '');
}
function renderBn() {
  const b = [['list', I.today, 'Attività'], ['cal', I.cal, 'Calendario'], ['kb', I.board, 'Bacheca'], ['tl', I.tline, 'Timeline']];
  $('#bn').innerHTML = b.map(([v, ic, l]) => `<button class="${S.view === v ? 'on' : ''}" data-act="view" data-v="${v}">${ic}<span>${l}</span></button>`).join('') + `<button class="${['mx', 'focus', 'habits', 'settings', 'guide'].includes(S.view) ? 'on' : ''}" data-act="menu">${I.more}<span>Altro</span></button>`;
  $('#side').classList.toggle('open', S.drawer); $('#scrim').classList.toggle('on', S.drawer);
  $('#fab').hidden = ['settings', 'focus', 'habits', 'guide', 'kb'].includes(S.view) || (S.view === 'list' && (S.filter === 'done' || S.filter === 'trash'));
}
function title() {
  const v = S.view;
  if (v === 'cal') return ['Calendario', 'Tocca un giorno per vederlo e aggiungere attività'];
  if (v === 'mx') return ['Matrice priorità', 'Cosa fare subito, cosa pianificare, cosa lasciare andare'];
  if (v === 'focus') return ['Focus', 'Pomodoro sincronizzato tra telefono e PC'];
  if (v === 'habits') return ['Abitudini', 'Segna ogni giorno: la sera ti ricordo quelle mancanti'];
  if (v === 'settings') return ['Impostazioni', 'Sincronizzazione, avvisi e backup'];
  if (v === 'kb') return ['Bacheca Kanban', 'Sposta le schede da una colonna all’altra'];
  if (v === 'tl') return ['Linea temporale', 'Le attività come barre sul calendario, dall’inizio alla scadenza'];
  if (v === 'guide') return ['Guida all’uso', 'Tutto quello che l’app sa fare, passo per passo'];
  if (S.q) return ['Ricerca', 'Risultati per «' + S.q + '»'];
  const td = pymd(today()), long = `${WD[td.getDay()]} ${td.getDate()} ${MO[td.getMonth()]}`, f = S.filter;
  if (f === 'today') return ['Oggi', long]; if (f === 'late') return ['In ritardo', 'Attività scadute e non ancora fatte'];
  if (f === 'week') return ['Prossimi 7 giorni', 'Da oggi a ' + fmtD(addD(today(), 6), true).toLowerCase()];
  if (f === 'inbox') return ['Posta in arrivo', 'Attività senza lista']; if (f === 'all') return ['Tutte', 'Ogni attività aperta']; if (f === 'done') return ['Storico fatte', 'Tutte le attività completate, giorno per giorno'];
  if (f === 'trash') return ['Cestino', 'Attività eliminate: puoi ripristinarle quando vuoi'];
  if (f.startsWith('l:')) { const l = ITEMS[f.slice(2)]; return [l ? l.name : 'Lista', 'Lista']; }
  if (f.startsWith('t:')) return ['#' + f.slice(2), 'Etichetta']; return ['Attività', ''];
}
function renderHead() { const [a, b] = title(); $('#vt').textContent = a; $('#vs').textContent = b; $('#qaw').hidden = !(S.view === 'list' && S.filter !== 'done' && S.filter !== 'trash'); }
function row(t) {
  const late = t.due && t.due < today() && !t.done, sd = t.subs.filter(s => s.d).length, l = t.list && ITEMS[t.list], m = [];
  if (t.done) m.push(`<span class="okb">✓ Fatta ${esc(t.doneAt ? fmtD(ymd(new Date(t.doneAt))).toLowerCase() + ' alle ' + hm(t.doneAt) : '')}</span>`);
  if (t.due) m.push(`<span class="${late ? 'late' : ''}">${t.start && t.start < t.due ? esc(fmtD(t.start)) + ' → ' : ''}${esc(fmtD(t.due))}${t.time ? ' · ' + esc(t.time) : ''}</span>`);
  if (t.board && ITEMS[t.board] && S.view !== 'kb') { const b = ITEMS[t.board]; m.push(`<span>${I.board}${esc(b.cols.find(c => c.id === colOf(t, b))?.name || '')}</span>`); }
  if (t.time && !t.done && !t.from) m.push(`<span>${I.bell}${t.rem ?? SET.rem ? esc(REM.find(r => r[0] === (t.rem ?? SET.rem))?.[1] || '') : ''}</span>`);
  if (t.rep) m.push(`<span>${I.rep}${esc(REP[t.rep])}</span>`);
  if (t.subs.length) m.push(`<span>${I.sub}${sd}/${t.subs.length}</span>`);
  if (t.notes) m.push(`<span>${I.note}</span>`);
  if (t.att.length) m.push(`<span>${I.clip}${t.att.length}</span>`);
  if (l && S.filter !== 'l:' + l.id) m.push(`<span><i class="dot" style="background:${PAL[l.color]}"></i>${esc(l.name)}</span>`);
  t.tags.forEach(g => m.push(`<span class="tag">#${esc(g)}</span>`));
  return `<li class="task ${t.done ? 'done' : ''} ${S.sel === t.id ? 'on' : ''}" data-id="${esc(t.id)}"><button class="chk p${t.prio}" data-act="toggle" aria-label="${t.done ? 'Riapri' : 'Completa'}"></button><div class="tb" data-act="open"><div class="tt">${esc(t.title)}</div>${m.length ? `<div class="tm">${m.join('')}</div>` : ''}</div></li>`;
}
function inF(t) {
  const f = S.filter, td = today();
  if (f === 'today') return t.due && t.due <= td; if (f === 'late') return t.due && t.due < td; if (f === 'week') return t.due && t.due <= addD(td, 6);
  if (f === 'inbox') return !t.list; if (f.startsWith('l:')) return t.list === f.slice(2); if (f.startsWith('t:')) return t.tags.includes(f.slice(2)); return true;
}
function groups(a) { const td = today(), tm = addD(td, 1), wk = addD(td, 6); const g = [['Scadute', []], ['Oggi', []], ['Domani', []], ['Entro 7 giorni', []], ['Più avanti', []], ['Senza data', []]]; for (const t of a) { const d = t.due; g[!d ? 5 : d < td ? 0 : d === td ? 1 : d === tm ? 2 : d <= wk ? 3 : 4][1].push(t); } return g.filter(x => x[1].length); }
function banners() {
  let h = '';
  if (S.alerts.display !== 'granted' && S.alerts.display !== 'unsupported') h += `<div class="banner"><span><b>Attiva gli avvisi</b> per ricevere promemoria e solleciti sulle cose non fatte, anche ad app chiusa.</span><button class="btn pr" data-act="askalerts">Attiva</button></div>`;
  else if (native && S.alerts.exact !== 'granted') h += `<div class="banner"><span>Per avvisi <b>all’ora esatta</b> consenti «Sveglie e promemoria».</span><button class="btn pr" data-act="askexact">Consenti</button></div>`;
  if (!getConfig() && SET.banner && !native) h += `<div class="banner"><span>Vuoi le stesse attività su telefono e PC? Collega la sincronizzazione gratuita.</span><button class="btn gh" data-act="view" data-v="settings">Imposta</button></div>`;
  if (store.mode === 'login') h += `<div class="banner"><span>Sincronizzazione configurata: accedi per vedere le tue attività.</span><button class="btn pr" data-act="view" data-v="settings">Accedi</button></div>`;
  return h;
}
function listView() {
  let arr = tasks();
  if (S.q) { const q = S.q.toLowerCase(); arr = arr.filter(t => (t.title + ' ' + t.notes + ' ' + t.tags.join(' ') + ' ' + t.subs.map(s => s.t).join(' ')).toLowerCase().includes(q)); return arr.length ? `<ul class="tl" style="margin-top:12px">${arr.sort((a, b) => a.done - b.done || cmp(a, b)).map(row).join('')}</ul>` : empty('Nessun risultato', 'Prova con un’altra parola o un’etichetta.'); }
  if (S.filter === 'done') return histView();
  if (S.filter === 'trash') return trashView();
  arr = arr.filter(inF); let done = arr.filter(t => t.done); arr = arr.filter(t => !t.done).sort(cmp);
  if (S.filter === 'today' || S.filter === 'late') done = tasks().filter(t => t.done && t.doneAt && ymd(new Date(t.doneAt)) === today());
  if (S.filter === 'week') done = done.filter(t => t.doneAt && ymd(new Date(t.doneAt)) >= addD(today(), -6));
  let h = banners();
  if (S.filter === 'today') {
    const td = today(), F = all('focus').filter(f => f.date === td).reduce((s, f) => s + f.mins, 0), late = arr.filter(t => t.due < td).length;
    loadEvents(td, addD(td, 1)); const evs = (S.ev[td] || []).sort((a, b) => a.start - b.start);
    if (evs.length) h += `<section class="grp"><div class="ghd">Appuntamenti di oggi<span>${evs.length}</span></div><ul class="tl">${evs.map(evRow).join('')}</ul></section>`;
    h += `<div class="sum"><span><b>${arr.length - late}</b>per oggi</span><span class="${late ? 'l' : ''}"><b>${late}</b>in ritardo</span><span><b>${done.length}</b>completate</span><span><b>${F}</b>min di focus</span></div>`;
  }
  h += arr.length ? groups(arr).map(([n, a]) => `<section class="grp"><div class="ghd ${n === 'Scadute' ? 'late' : ''}">${n}<span>${a.length}</span></div><ul class="tl">${a.map(row).join('')}</ul></section>`).join('')
    : empty(S.filter === 'today' ? 'Giornata libera' : 'Niente in sospeso', S.filter === 'today' ? 'Nessuna attività per oggi.' : 'Tocca il microfono per dettarne una.', true);
  if (done.length) h += `<section class="grp"><button class="ghd okh" data-act="showdone">${S.showDone ? '▾' : '▸'} Fatte${S.filter === 'today' || S.filter === 'late' ? ' oggi' : S.filter === 'week' ? ' negli ultimi 7 giorni' : ''}<span>${done.length}</span></button>${S.showDone ? `<ul class="tl">${done.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 60).map(row).join('')}</ul>${done.length > 60 ? '<button class="btn gh" data-act="nav" data-f="done" style="margin-top:10px">Vedi tutto lo storico</button>' : ''}` : ''}</section>`;
  return h;
}
function calView() {
  const [y, m] = S.cal, off = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate(), cells = Math.ceil((off + dim) / 7) * 7, td = today(), by = {};
  for (const t of tasks()) if (t.due && !t.done) (by[t.due] = by[t.due] || []).push(t);
  const first = ymd(new Date(y, m, 1 - off)); loadEvents(first, addD(first, cells));
  let g = ['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(w => `<div class="cw">${w}</div>`).join('');
  for (let i = 0; i < cells; i++) {
    const d = new Date(y, m, 1 - off + i), s = ymd(d), it = (by[s] || []).sort(cmp);
    g += `<button class="cd ${s === td ? 'td' : ''} ${s === S.calDay ? 'on' : ''} ${d.getMonth() !== m ? 'out' : ''}" data-act="day" data-d="${s}" aria-label="${esc(fmtD(s, true))}, ${it.length} attività"><span class="n">${d.getDate()}</span><span class="cl">${(S.ev[s] || []).slice(0, 2).map(e => `<i class="ci ev">${esc(e.title)}</i>`).join('')}${it.slice(0, 3).map(t => `<i class="ci p${t.prio}">${esc(t.title)}</i>`).join('')}${it.length > 3 ? `<i class="more">+${it.length - 3}</i>` : ''}</span></button>`;
  }
  const day = tasks().filter(t => t.due === S.calDay).sort((a, b) => a.done - b.done || cmp(a, b));
  return `<div class="calwrap"><div><div class="calh"><h2>${MO[m][0].toUpperCase() + MO[m].slice(1)} ${y}</h2><button class="ib" data-act="calm" data-n="-1" aria-label="Mese precedente">${I.l}</button><button class="btn gh" data-act="calt">Oggi</button><button class="ib" data-act="calm" data-n="1" aria-label="Mese successivo">${I.r}</button></div><div class="cg">${g}</div></div>
  <aside class="cday"><h3>${esc(fmtD(S.calDay, true))}</h3><div class="qbox" style="box-shadow:none"><input class="dayadd" placeholder="Aggiungi per questo giorno" enterkeyhint="done" aria-label="Aggiungi attività per il giorno selezionato"><button class="mic" data-act="dictateday" aria-label="Detta per questo giorno">${I.mic}</button></div><ul class="tl">${(S.ev[S.calDay] || []).sort((a, b) => a.start - b.start).map(evRow).join('')}${day.map(row).join('')}</ul>${day.length || (S.ev[S.calDay] || []).length ? '' : '<p class="mute sm">Nessuna attività in questo giorno.</p>'}</aside></div>`;
}
function mxView() {
  const T = tasks().filter(t => !t.done), tm = addD(today(), 1), U = t => t.due && t.due <= tm, Im = t => t.prio >= 2;
  const Q = [['Fai subito', 'Importante e urgente', t => Im(t) && U(t), 'var(--p3)'], ['Pianifica', 'Importante, non urgente', t => Im(t) && !U(t), 'var(--p1)'], ['Sbriga o delega', 'Urgente, poco importante', t => !Im(t) && U(t), 'var(--p2)'], ['Rimanda', 'Né urgente né importante', t => !Im(t) && !U(t), 'var(--p0)']];
  return `<p class="mute sm" style="margin:12px 0 0">Importante = priorità media o alta. Urgente = scade entro domani. Le attività cambiano quadrante da sole.</p><div class="mx">${Q.map(([h, p, f, c]) => { const a = T.filter(f).sort(cmp); return `<section class="q"><h3><i style="background:${c}"></i>${h}<span class="qc">${a.length}</span></h3><p>${p}</p><ul class="tl">${a.slice(0, 40).map(row).join('')}</ul>${a.length ? '' : '<p class="mute sm">Vuoto.</p>'}</section>`; }).join('')}</div>`;
}
const TM = () => ITEMS.timer || { id: 'timer', kind: 'timer', dur: 1500000, left: 1500000, end: null, start: null, mode: 'focus', task: null };
const rem = () => { const t = TM(); return t.end ? Math.max(0, t.end - Date.now()) : t.left; };
const C = 289.03;
function focusView() {
  const t = TM(), r = rem(), F = all('focus'), td = today(), FT = F.filter(f => f.date === td);
  const days = [...Array(7)].map((_, i) => addD(td, i - 6)).map(d => [d, F.filter(f => f.date === d).reduce((s, f) => s + f.mins, 0)]), mx = Math.max(25, ...days.map(x => x[1]));
  const open = tasks().filter(x => !x.done).sort(cmp).slice(0, 80), tot = F.reduce((s, f) => s + f.mins, 0);
  return `<div class="fz"><div><div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="var(--line)" stroke-width="2.6"/><circle id="farc" cx="50" cy="50" r="46" fill="none" stroke="${t.mode === 'focus' ? 'var(--acc)' : 'var(--ok)'}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (r / t.dur)}"/></svg><div class="tx"><span class="mute sm">${t.mode === 'focus' ? 'Concentrazione' : 'Pausa'}</span><b id="ftime">${mmss(r)}</b><span class="mute sm">${t.end ? 'In corso' : t.left < t.dur ? 'In pausa' : 'Pronto'}</span></div></div>
  <div class="modes">${[[25, 'focus', '25 min'], [50, 'focus', '50 min'], [5, 'break', 'Pausa 5'], [15, 'break', 'Pausa 15']].map(([n, md, l]) => `<button class="cb ${t.dur === n * 60000 && t.mode === md ? 'on' : ''}" data-act="fmode" data-n="${n}" data-m="${md}">${l}</button>`).join('')}</div>
  <div class="ctl">${t.end ? '<button class="btn pr" data-act="fpause">Pausa</button>' : `<button class="btn pr" data-act="fstart">${t.left < t.dur ? 'Riprendi' : 'Avvia'}</button>`}<button class="btn gh" data-act="freset">Azzera</button></div>
  <label class="full">Attività collegata<select class="in" id="ftask"><option value="">Nessuna</option>${open.map(x => `<option value="${esc(x.id)}" ${t.task === x.id ? 'selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label></div>
  <div><div class="stat"><div><b>${FT.reduce((s, f) => s + f.mins, 0)}</b><span>minuti oggi</span></div><div><b>${FT.length}</b><span>sessioni oggi</span></div><div><b>${(Math.round(tot / 6) / 10).toLocaleString('it-IT')}</b><span>ore totali</span></div></div>
  <h3 class="h3">Minuti di focus, ultimi 7 giorni</h3><div class="bars">${days.map(([d, v]) => `<div class="${d === td ? 't' : ''}"><span>${v || ''}</span><div class="bw"><i style="height:${v / mx * 100}%"></i></div><span>${WDS[pymd(d).getDay()]}</span></div>`).join('')}</div>
  <p class="mute sm" style="margin-top:14px">Il timer è condiviso: avvialo sul PC e lo vedi sul telefono. A fine sessione arriva una notifica anche ad app chiusa.</p></div></div>`;
}
function streak(h) { let d = today(), n = 0; if (!h.log[d]) d = addD(d, -1); while (h.log[d] === true) { n++; d = addD(d, -1); } return n; }
function rate(h) { let n = 0; for (let i = 0; i < 30; i++) if (h.log[addD(today(), -i)] === true) n++; return Math.round(n / 30 * 100); }
function habView() {
  const H = all('habit').sort((a, b) => a.created - b.created), td = today(), days = [...Array(7)].map((_, i) => addD(td, i - 6));
  return `<div class="hadd"><input id="newhabit" class="in" placeholder="Nuova abitudine, es. Leggere 20 minuti" enterkeyhint="done" aria-label="Nuova abitudine"><button class="btn pr" data-act="addhabit">Aggiungi</button></div><div class="hb">${H.map(h => { const st = streak(h); return `<div class="hr" data-hid="${esc(h.id)}"><div><h3>${esc(h.name)}</h3><small>Serie di ${st} ${st === 1 ? 'giorno' : 'giorni'} · ${rate(h)}% negli ultimi 30 giorni</small></div><div class="hd">${days.map(d => { const dt = pymd(d); return `<button class="${h.log[d] === true ? 'on' : ''}" data-act="hday" data-d="${d}" aria-pressed="${h.log[d] === true}" aria-label="${esc(fmtD(d, true))}"><span>${WDS[dt.getDay()]}</span><b>${dt.getDate()}</b></button>`; }).join('')}<button class="ib sm" data-act="hdel" aria-label="Elimina abitudine">${I.trash}</button></div></div>`; }).join('') || empty('Nessuna abitudine', 'Aggiungi la prima: la sera ti ricordo quelle non segnate.')}</div>`;
}
function setView() {
  const cfg = getConfig(), A = S.alerts;
  const st = x => x === 'granted' ? '<span class="ok">attivi</span>' : x === 'unsupported' ? '<span class="ko">non supportati</span>' : '<span class="ko">disattivati</span>';
  let sync;
  if (!cfg) sync = `<p>Oggi le attività restano solo su questo dispositivo. Per averle uguali su telefono e PC collega un progetto Firebase gratuito (5 minuti, una volta sola; vedi GUIDA.md).</p>
    <label class="full">Incolla qui la configurazione copiata da Firebase<textarea class="in" id="cfgtext" rows="6" placeholder="const firebaseConfig = { apiKey: &quot;…&quot;, … }"></textarea></label><div class="row"><button class="btn pr" data-act="savecfg">Collega</button></div><div class="err" id="cfgerr"></div>`;
  else if (store.mode === 'cloud') sync = `<p>Sincronizzazione attiva con <b>${esc(store.user?.email)}</b>. Usa lo stesso account sul PC e sul telefono.</p><div class="row"><button class="btn gh" data-act="logout">Esci</button><button class="btn gh dg" data-act="rmcfg">Scollega Firebase</button></div>`;
  else sync = `<p>Progetto <b>${esc(cfg.projectId)}</b> collegato. ${S.authMode === 'login' ? 'Accedi' : 'Crea il tuo account (la prima volta)'}:</p>
    <div class="grid2"><label>Email<input class="in" id="em" type="email" autocomplete="username"></label><label>Password<input class="in" id="pw" type="password" autocomplete="${S.authMode === 'login' ? 'current-password' : 'new-password'}"></label></div>
    <div class="row"><button class="btn pr" data-act="${S.authMode === 'login' ? 'login' : 'register'}">${S.authMode === 'login' ? 'Accedi' : 'Crea account'}</button><button class="btn gh" data-act="authswap">${S.authMode === 'login' ? 'Prima volta? Crea account' : 'Ho già un account'}</button>${S.authMode === 'login' ? '<button class="btn gh" data-act="reset">Password dimenticata</button>' : ''}</div><div class="err">${esc(S.authErr)}</div><div class="row"><button class="btn gh dg" data-act="rmcfg">Scollega Firebase</button></div>`;
  const opt = (v, cur, l) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  return `<div class="set">
  <section class="card"><h3>Sincronizzazione telefono e PC</h3>${sync}</section>
  <section class="card"><h3>Google Calendar</h3>${!native ? '<p>Sul PC: nel dettaglio di un’attività usa «Aggiungi a Google Calendar». Le attività che il telefono copia nel tuo Google Calendar le vedi già anche qui, nel calendario Google sul PC.</p>'
    : S.gst !== 'granted' || !S.cals ? `<p>Copia in automatico nel tuo Google Calendar le attività con data, e mostra qui i tuoi appuntamenti. Funziona tramite il calendario del telefono, collegato al tuo account Google.</p><div class="row" style="margin-top:0"><button class="btn pr" data-act="gconnect">${S.gst === 'granted' ? 'Scegli il calendario' : 'Collega Google Calendar'}</button></div>`
    : `<div class="grid2"><label>Calendario in cui copiare le attività<select class="in" data-g="cal"><option value="">Non copiare</option>${S.cals.map(c => `<option value="${esc(c.id)}" ${G.cal === c.id ? 'selected' : ''}>${esc(c.name)}${c.account ? ' · ' + esc(c.account) : ''}</option>`).join('')}</select></label>
      <label>Mostra i miei appuntamenti nell’app<select class="in" data-g="show"><option value="1" ${G.show ? 'selected' : ''}>Sì</option><option value="0" ${!G.show ? 'selected' : ''}>No</option></select></label></div>
      <p style="margin-top:10px">Le attività fatte o eliminate spariscono dal calendario. Gli avvisi restano quelli dell’app, senza doppioni.</p><div class="row"><button class="btn gh dg" data-act="gremove">Togli dal calendario gli eventi dell’app</button></div>`}</section>
  <section class="card"><h3>Avvisi</h3><p>Notifiche: ${st(A.display)}${native ? ` · ora esatta: ${A.exact === 'granted' ? '<span class="ok">sì</span>' : '<span class="ko">no</span>'}` : ' · sul PC arrivano con l’app aperta'}</p>
   <div class="row" style="margin-top:0">${A.display !== 'granted' ? '<button class="btn pr" data-act="askalerts">Attiva notifiche</button>' : ''}${native && A.exact !== 'granted' ? '<button class="btn pr" data-act="askexact">Consenti ora esatta</button>' : ''}<button class="btn gh" data-act="testalert">Prova un avviso</button></div>
   <div class="grid2" style="margin-top:14px">
    <label>Riepilogo del mattino<input class="in" type="time" data-s="morning" value="${SET.morning}"></label>
    <label>Controllo serale «non fatte»<input class="in" type="time" data-s="evening" value="${SET.evening}"></label>
    <label>Avviso predefinito<select class="in" data-s="rem">${REM.slice(1).map(([v, l]) => opt(v, SET.rem, l)).join('')}</select></label>
    <label>Solleciti se non fatta<select class="in" data-s="nag">${opt('all', SET.nag, 'Per tutte le attività con orario')}${opt('important', SET.nag, 'Solo priorità media e alta')}${opt('off', SET.nag, 'Mai')}</select></label>
    <label>Ripeti il sollecito ogni<select class="in" data-s="nagEvery">${[15, 30, 60, 120, 180].map(v => opt(v, SET.nagEvery, v < 60 ? v + ' minuti' : v / 60 + (v === 60 ? ' ora' : ' ore'))).join('')}</select></label>
    <label>Numero di solleciti<select class="in" data-s="nagTimes">${[1, 2, 3, 5, 8].map(v => opt(v, SET.nagTimes, v)).join('')}</select></label>
    <label>Riepiloghi mattina e sera<select class="in" data-s="digest">${opt('true', SET.digest, 'Attivi')}${opt('false', SET.digest, 'Spenti')}</select></label>
   </div></section>
  <section class="card"><h3>Backup</h3><p>Copia tutte le attività come testo, oppure incolla un backup per ripristinarlo.</p><div class="row" style="margin-top:0"><button class="btn gh" data-act="copy">Copia backup</button><button class="btn gh" data-act="import">Ripristina da testo incollato</button></div><textarea class="in" id="imptext" rows="3" placeholder="Incolla qui il backup e premi Ripristina" style="margin-top:10px"></textarea></section>
  <section class="card"><h3>Come dettare</h3>${TIPS}<p style="margin-top:12px">Parole che l’app capisce: oggi, domani, dopodomani, lunedì…, tra due giorni, il 15 dicembre, 16/12, alle 3 del pomeriggio, alle 10 e mezza, stasera · urgente, importante, priorità alta/media/bassa · ogni giorno, giorni feriali, ogni lunedì, ogni mese · nella lista lavoro, etichetta sbi · ricordamelo un’ora prima.</p></section>
  <p class="mute sm">App Studio AB 1.0 · dati tuoi: sul telefono o nel tuo Firebase, nessun servizio di terzi.</p></div>`;
}
/* ---------- storico e cestino ---------- */
function histView() {
  const D = tasks().filter(t => t.done).sort((a, b) => (b.doneAt || b.created) - (a.doneAt || a.created));
  if (!D.length) return empty('Lo storico è vuoto', 'Ogni attività che segni come fatta resta qui per sempre, con giorno e ora.');
  const td = today(), wk = D.filter(t => ymd(new Date(t.doneAt || t.created)) >= addD(td, -6)).length, mo = D.filter(t => ymd(new Date(t.doneAt || t.created)).slice(0, 7) === td.slice(0, 7)).length;
  let h = `<div class="sum"><span><b>${D.length}</b>fatte in totale</span><span><b>${wk}</b>negli ultimi 7 giorni</span><span><b>${mo}</b>questo mese</span></div>`, cur = '';
  for (const t of D.slice(0, S.histN)) {
    const d = ymd(new Date(t.doneAt || t.created));
    if (d !== cur) { if (cur) h += '</ul></section>'; cur = d; const n = D.filter(x => ymd(new Date(x.doneAt || x.created)) === d).length; h += `<section class="grp"><div class="ghd okh">${esc(fmtD(d, true))}<span>${n} ${n === 1 ? 'fatta' : 'fatte'}</span></div><ul class="tl">`; }
    h += row(t);
  }
  h += '</ul></section>';
  if (D.length > S.histN) h += `<button class="btn gh" data-act="histmore" style="margin-top:14px">Mostra le precedenti (${D.length - S.histN})</button>`;
  return h;
}
function trashView() {
  const T = trash();
  if (!T.length) return empty('Il cestino è vuoto', 'Le attività eliminate finiscono qui e puoi ripristinarle quando vuoi.');
  return `<p class="mute sm" style="margin:12px 0 0">Le attività nel cestino non compaiono altrove e non danno avvisi. Restano qui finché non le elimini definitivamente.</p><ul class="tl" style="margin-top:8px">${T.map(t => `<li class="task" data-id="${esc(t.id)}"><div class="tb"><div class="tt">${esc(t.title)}</div><div class="tm"><span>Eliminata ${esc(fmtD(ymd(new Date(t.deleted))).toLowerCase())} alle ${hm(t.deleted)}</span>${t.done ? '<span class="okb">✓ Era fatta</span>' : ''}</div></div><button class="btn gh" data-act="restore" style="min-height:38px">Ripristina</button><button class="ib sm" data-act="purge" aria-label="Elimina definitivamente">${I.trash}</button></li>`).join('')}</ul><div class="row"><button class="btn gh dg" data-act="emptytrash">Svuota il cestino</button></div>`;
}

/* ---------- bacheca Kanban ---------- */
function kbView() {
  const B = boards();
  const newB = `<div class="kbnew"><input id="newboard" class="in" placeholder="Nome della bacheca, es. Trattative, Cantiere, Marketing" enterkeyhint="done" aria-label="Nome nuova bacheca"><button class="btn pr" data-act="addboard">Crea bacheca</button></div>`;
  if (!B.length) return `<div class="empty"><h3>Nessuna bacheca</h3><div>Una bacheca è un insieme di colonne (per esempio Da fare, In corso, Fatto). Ogni attività è una scheda che sposti da una colonna all’altra man mano che avanza.</div></div>${newB}`;
  const b = ITEMS[S.board] && ITEMS[S.board].kind === 'board' ? ITEMS[S.board] : B[0]; S.board = b.id;
  const dc = doneCol(b), T = tasks().filter(t => t.board === b.id);
  const tabs = `<div class="kbtabs">${B.map(x => `<button class="cb ${x.id === b.id ? 'on' : ''}" data-act="kbsel" data-b="${esc(x.id)}">${esc(x.name)}</button>`).join('')}<button class="cb" data-act="kbnew">${I.plus} Nuova</button></div>`;
  const tools = `<div class="kbtools"><input class="in kbname" data-kb="name" value="${esc(b.name)}" aria-label="Nome bacheca"><button class="btn gh" data-act="kbaddcol">${I.plus} Colonna</button><button class="btn gh dg" data-act="kbdel">${S.confirmB ? 'Confermi? Tocca di nuovo' : 'Elimina bacheca'}</button></div>`;
  const cols = b.cols.map((c, i) => {
    const cards = T.filter(t => colOf(t, b) === c.id).sort((x, y) => x.done - y.done || (x.done ? (y.doneAt || 0) - (x.doneAt || 0) : cmp(x, y)));
    return `<section class="kc ${c.done ? 'kd' : ''}" data-col="${esc(c.id)}"><header class="kh"><input class="kname" data-kcol="${esc(c.id)}" value="${esc(c.name)}" aria-label="Nome colonna"><span class="kn">${cards.length}</span></header>
    <div class="kops"><button class="ib sm" data-act="kcolmove" data-d="-1" aria-label="Sposta colonna a sinistra" ${i === 0 ? 'disabled' : ''}>${I.l}</button><button class="ib sm" data-act="kcolmove" data-d="1" aria-label="Sposta colonna a destra" ${i === b.cols.length - 1 ? 'disabled' : ''}>${I.r}</button><button class="kflag ${c.done ? 'on' : ''}" data-act="kcoldone">${c.done ? '✓ Colonna «fatto»' : 'Segna come «fatto»'}</button><button class="ib sm" data-act="kcoldel" aria-label="Elimina colonna">${I.x}</button></div>
    <ul class="kl">${cards.map(t => card(t, b)).join('')}</ul>
    <div class="kadd"><input class="kin" placeholder="+ Aggiungi scheda" enterkeyhint="done" aria-label="Aggiungi scheda in ${esc(c.name)}"><button class="ib sm mic" data-act="kdictate" aria-label="Detta scheda">${I.mic}</button></div></section>`;
  }).join('');
  return `${tabs}${tools}<p class="mute sm" style="margin:4px 0 10px">${dc ? `Le schede spostate in «${esc(dc.name)}» diventano fatte e restano visibili, evidenziate in verde.` : 'Nessuna colonna «fatto»: spuntare una scheda la segna come fatta ma la lascia nella sua colonna.'} Sul PC trascina le schede; sul telefono usa le frecce.</p><div class="kb">${cols}</div>${S.addingBoard ? newB : ''}`;
}
function card(t, b) {
  const i = b.cols.findIndex(c => c.id === colOf(t, b)), late = t.due && t.due < today() && !t.done;
  return `<li class="kcard ${t.done ? 'done' : ''} p${t.prio}" data-id="${esc(t.id)}" draggable="true"><div class="kt"><button class="chk p${t.prio} ${t.done ? 'is' : ''}" data-act="toggle" aria-label="${t.done ? 'Riapri' : 'Fatta'}"></button><div class="tb" data-act="open"><div class="tt">${esc(t.title)}</div><div class="tm">${t.done ? `<span class="okb">✓ ${esc(t.doneAt ? fmtD(ymd(new Date(t.doneAt))).toLowerCase() : '')}</span>` : ''}${t.due ? `<span class="${late ? 'late' : ''}">${esc(fmtD(t.due))}${t.time ? ' · ' + t.time : ''}</span>` : ''}${t.subs.length ? `<span>${I.sub}${t.subs.filter(s => s.d).length}/${t.subs.length}</span>` : ''}${t.att.length ? `<span>${I.clip}${t.att.length}</span>` : ''}</div></div></div>
  <div class="kmv"><button class="ib sm" data-act="kmove" data-d="-1" aria-label="Colonna precedente" ${i <= 0 ? 'disabled' : ''}>${I.l}</button><button class="ib sm" data-act="kmove" data-d="1" aria-label="Colonna successiva" ${i >= b.cols.length - 1 ? 'disabled' : ''}>${I.r}</button></div></li>`;
}
function moveCard(id, colId) {
  const t = ITEMS[id], b = t && ITEMS[t.board]; if (!b) return;
  const c = b.cols.find(x => x.id === colId); if (!c) return;
  const dc = doneCol(b), n = { ...t, col: c.id };
  if (dc) { if (c.done && !t.done) { n.done = true; n.doneAt = Date.now(); n.snz = null; } else if (!c.done && t.done) { n.done = false; n.doneAt = null; } }
  put(n); tap();
  if (n.done && !t.done) toast('Spostata in «' + c.name + '»: fatta', () => put(t)); 
}
function saveBoard(b) { put({ ...b }); }

/* ---------- linea temporale ---------- */
const dd = (a, b) => Math.round((pymd(b) - pymd(a)) / 864e5);
const monday = d => { const x = pymd(d), k = (x.getDay() + 6) % 7; return addD(d, -k); };
function tlView() {
  const span = S.tlSpan; if (!S.tlStart) S.tlStart = addD(monday(today()), span > 14 ? -7 : 0);
  const start = S.tlStart, end = addD(start, span - 1), td = today(), dw = span <= 14 ? 52 : span <= 31 ? 30 : 12, W = span * dw;
  const items = tasks().filter(t => t.due && (S.tlDone || !t.done)).map(t => ({ t, s: t.start && t.start <= t.due ? t.start : t.due, e: t.due })).filter(x => x.e >= start && x.s <= end)
    .sort((a, b) => a.s.localeCompare(b.s) || a.e.localeCompare(b.e));
  const ctl = `<div class="tlctl"><div class="seg">${[[14, '2 settimane'], [31, 'Mese'], [92, 'Trimestre']].map(([n, l]) => `<button class="cb ${span === n ? 'on' : ''}" data-act="tlspan" data-n="${n}">${l}</button>`).join('')}</div>
   <div class="seg"><button class="ib" data-act="tlnav" data-n="-1" aria-label="Indietro">${I.l}</button><button class="btn gh" data-act="tltoday">Oggi</button><button class="ib" data-act="tlnav" data-n="1" aria-label="Avanti">${I.r}</button></div>
   <label class="tlsel">Raggruppa<select class="in" data-tl="group"><option value="list" ${S.tlGroup === 'list' ? 'selected' : ''}>per lista</option><option value="board" ${S.tlGroup === 'board' ? 'selected' : ''}>per bacheca</option><option value="none" ${S.tlGroup === 'none' ? 'selected' : ''}>nessuno</option></select></label>
   <label class="tlsel">Fatte<select class="in" data-tl="done"><option value="1" ${S.tlDone ? 'selected' : ''}>mostra</option><option value="0" ${!S.tlDone ? 'selected' : ''}>nascondi</option></select></label></div>`;
  // intestazione: mesi e giorni
  let mh = '', dh = '', bg = '';
  for (let i = 0; i < span; i++) {
    const d = addD(start, i), x = pymd(d), we = x.getDay() % 6 === 0;
    if (i === 0 || x.getDate() === 1) mh += `<span class="tlm" style="left:${i * dw}px">${MO[x.getMonth()]} ${x.getFullYear()}</span>`;
    if (span <= 31 || x.getDay() === 1) dh += `<span class="tld ${d === td ? 'td' : ''}" style="left:${i * dw}px;width:${span <= 31 ? dw : dw * 7}px">${span <= 31 ? `${WDS[x.getDay()][0].toUpperCase()}<b>${x.getDate()}</b>` : `<b>${x.getDate()}</b>`}</span>`;
    if (we) bg += `<i class="tlwe" style="left:${i * dw}px;width:${dw}px"></i>`;
  }
  const now = td >= start && td <= end ? `<i class="tlnow" style="left:${dd(start, td) * dw + dw / 2}px"></i>` : '';
  const gname = it => { if (S.tlGroup === 'list') { const l = it.t.list && ITEMS[it.t.list]; return l ? [l.id, l.name, PAL[l.color]] : ['', 'Posta in arrivo', 'var(--p0)']; } if (S.tlGroup === 'board') { const b = it.t.board && ITEMS[it.t.board]; return b ? [b.id, b.name, 'var(--p1)'] : ['', 'Senza bacheca', 'var(--p0)']; } return ['', '', '']; };
  const groups = []; for (const it of items) { const [k, n, c] = gname(it); let g = groups.find(x => x.k === k); if (!g) groups.push(g = { k, n, c, a: [] }); g.a.push(it); }
  let rows = '';
  for (const g of groups) {
    if (S.tlGroup !== 'none') rows += `<div class="tlg"><div class="tll"><i class="dot" style="background:${g.c}"></i>${esc(g.n)}</div><div class="tlt" style="width:${W}px"></div></div>`;
    for (const { t, s, e } of g.a) {
      const a = Math.max(0, dd(start, s)), z = Math.min(span - 1, dd(start, e)), late = !t.done && t.due < td;
      const lab = (t.start && t.start < t.due ? fmtD(s) + ' → ' : '') + fmtD(e);
      rows += `<div class="tlr" data-id="${esc(t.id)}"><div class="tll" data-act="open"><span class="tt">${esc(t.title)}</span><small>${esc(lab)}</small></div><div class="tlt" style="width:${W}px"><button class="tlb p${t.prio} ${t.done ? 'done' : ''} ${late ? 'late' : ''} ${s < start ? 'cl' : ''} ${e > end ? 'cr' : ''}" data-act="open" style="left:${a * dw + 2}px;width:${Math.max(dw - 4, (z - a + 1) * dw - 4)}px" title="${esc(t.title)}">${t.done ? '✓ ' : ''}${(z - a + 1) * dw > 90 ? esc(t.title) : ''}</button></div></div>`;
    }
  }
  if (!items.length) return ctl + empty('Niente in questo periodo', 'Le attività compaiono qui quando hanno una data di scadenza. Imposta anche la data di «Inizio» (o detta «dal 5 al 12 gennaio») per vederne la durata.');
  return `${ctl}<div class="tlw" data-today="${td >= start && td <= end ? dd(start, td) * dw : 0}"><div class="tlin" style="--W:${W}px"><div class="tlhead"><div class="tll"></div><div class="tlt" style="width:${W}px">${mh}${dh}</div></div><div class="tlbody"><div class="tlbg" style="width:${W}px">${bg}${now}</div>${rows}</div></div></div>
  <p class="mute sm" style="margin-top:10px">Barra = dall’inizio alla scadenza. Verde = fatta · bordo rosso = in ritardo. Tocca una barra per aprire l’attività e cambiarne le date.</p>`;
}

/* ---------- guida (dal file MANUALE.md) ---------- */
let guideHtml = '';
function md(src) {
  const inl = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const out = []; let list = null, tbl = null;
  const flush = () => { if (list) { out.push(`<${list.t}>${list.i.map(x => `<li>${x}</li>`).join('')}</${list.t}>`); list = null; } if (tbl) { out.push(`<div class="scroll"><table class="gt"><thead><tr>${tbl[0].map(c => `<th>${inl(c)}</th>`).join('')}</tr></thead><tbody>${tbl.slice(2).map(r => `<tr>${r.map(c => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); tbl = null; } };
  for (const line of src.split('\n')) {
    const l = line.trimEnd(); let m;
    if (/^\|/.test(l)) { if (list) { const keep = tbl; tbl = null; flush(); tbl = keep; } (tbl = tbl || []).push(l.split('|').slice(1, -1).map(c => c.trim())); continue; }
    if (tbl) flush();
    if ((m = l.match(/^(#{1,3})\s+(.*)/))) { flush(); const n = m[1].length; out.push(n === 1 ? '' : `<h${n + 1} id="g${out.length}">${inl(m[2])}</h${n + 1}>`); continue; }
    if ((m = l.match(/^\s*(\d+)\.\s+(.*)/))) { if (!list || list.t !== 'ol') { flush(); list = { t: 'ol', i: [] }; } list.i.push(inl(m[2])); continue; }
    if ((m = l.match(/^\s*-\s+(.*)/))) { if (!list || list.t !== 'ul') { flush(); list = { t: 'ul', i: [] }; } list.i.push(inl(m[1])); continue; }
    flush(); if (l.trim()) out.push(`<p>${inl(l)}</p>`);
  }
  flush(); return out.join('');
}
function guideView() {
  if (!guideHtml) guideHtml = md(MANUALE);
  const toc = [...MANUALE.matchAll(/^## (.*)$/gm)].map(m => m[1]);
  return `<div class="guide"><nav class="gtoc">${toc.map((t, i) => `<button class="cb" data-act="gjump" data-i="${i}">${esc(t.replace(/^\d+\.\s*/, ''))}</button>`).join('')}</nav>${guideHtml}</div>`;
}

function renderMain() {
  const v = S.view;
  $('#mc').innerHTML = v === 'cal' ? calView() : v === 'mx' ? mxView() : v === 'focus' ? focusView() : v === 'habits' ? habView() : v === 'settings' ? setView() : v === 'kb' ? kbView() : v === 'tl' ? tlView() : v === 'guide' ? guideView() : listView();
  const tw = v === 'tl' && $('.tlw'); if (tw && innerWidth < 900) tw.scrollLeft = Math.max(0, +tw.dataset.today - 60);
}
function renderDetail() {
  const t = S.sel && ITEMS[S.sel], dp = $('#dp');
  $('#app').classList.toggle('det', !!t); S.dFor = S.sel;
  if (!t) { dp.innerHTML = ''; if (S.sel) S.sel = null; return; }
  const nagAuto = SET.nag === 'all' || (SET.nag === 'important' && t.prio >= 2);
  dp.innerHTML = `<div data-id="${esc(t.id)}"><div class="dh"><button class="chk p${t.prio} ${t.done ? 'is' : ''}" data-act="toggle" aria-label="${t.done ? 'Riapri' : 'Completa'}"></button><span>${t.done ? 'Completata' : t.rep ? 'Ricorrente' : 'Attività'}</span><button class="ib" data-act="close" aria-label="Chiudi">${I.x}</button></div>
  <textarea class="dtitle" data-f="title" rows="2" aria-label="Titolo">${esc(t.title)}</textarea>
  ${t.done ? `<div class="donebar">✓ Fatta ${esc(t.doneAt ? fmtD(ymd(new Date(t.doneAt)), true).toLowerCase() + ' alle ' + hm(t.doneAt) : '')} · resta nello storico</div>` : ''}
  <div class="fl"><label>Scadenza<input class="in" type="date" data-f="due" value="${esc(t.due || '')}"></label><label>Ora<input class="in" type="time" data-f="time" value="${esc(t.time || '')}"></label>
  <label>Inizio (per la linea temporale)<input class="in" type="date" data-f="start" value="${esc(t.start || '')}"></label>
  <label>Bacheca<select class="in" data-f="board"><option value="">Nessuna</option>${boards().map(b => `<option value="${esc(b.id)}" ${t.board === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>
  ${t.board && ITEMS[t.board] ? `<label>Colonna<select class="in" data-f="col">${ITEMS[t.board].cols.map(c => `<option value="${esc(c.id)}" ${colOf(t, ITEMS[t.board]) === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>` : ''}
  <label>Avviso<select class="in" data-f="rem">${REM.map(([v, l]) => `<option value="${v ?? ''}" ${t.rem === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <label>Solleciti se non fatta<select class="in" data-f="nag"><option value="" ${t.nag === null ? 'selected' : ''}>Automatico (${nagAuto ? 'sì' : 'no'})</option><option value="1" ${t.nag === true ? 'selected' : ''}>Sì</option><option value="0" ${t.nag === false ? 'selected' : ''}>No</option></select></label>
  <label>Ripeti<select class="in" data-f="rep">${Object.entries(REP).map(([k, l]) => `<option value="${k}" ${t.rep === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <label>Lista<select class="in" data-f="list"><option value="">Posta in arrivo</option>${lists().map(l => `<option value="${esc(l.id)}" ${t.list === l.id ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label></div>
  ${t.due && !t.time ? '<p class="mute sm" style="margin:8px 0 0">Senza orario l’attività compare nei riepiloghi di mattina e sera. Aggiungi un’ora per un avviso preciso.</p>' : ''}
  <div class="prio" role="group" aria-label="Priorità">${[3, 2, 1, 0].map(p => `<button class="p${p} ${t.prio === p ? 'on' : ''}" data-act="prio" data-p="${p}"><i></i>${PRIO[p]}</button>`).join('')}</div>
  <label class="full">Etichette, separate da virgola<input class="in" data-f="tags" value="${esc(t.tags.join(', '))}" placeholder="sbi, banca"></label>
  <h4>Sotto-attività${t.subs.length ? ` · ${t.subs.filter(s => s.d).length}/${t.subs.length}` : ''}</h4><ul class="subs">${t.subs.map(s => `<li class="${s.d ? 'd' : ''}" data-sid="${esc(s.id)}"><button class="chk ${s.d ? 'is' : ''}" data-act="subt" aria-label="Spunta"></button><span>${esc(s.t)}</span><button class="ib sm" data-act="subx" aria-label="Rimuovi">${I.x}</button></li>`).join('')}</ul><input class="in subadd" placeholder="Aggiungi sotto-attività, poi Invio" enterkeyhint="done">
  <h4>Allegati${t.att.length ? ' · ' + t.att.length : ''}</h4><ul class="atts">${t.att.map(a => `<li data-aid="${esc(a.id)}"><button class="atb" data-act="attopen">${a.thumb ? `<img src="${esc(a.thumb)}" alt="">` : `<span class="ati">${I.file}</span>`}<span><b>${esc(a.name)}</b><small>${fmtSize(a.size)}</small></span></button><button class="ib sm" data-act="attdel" aria-label="Rimuovi allegato">${I.x}</button></li>`).join('')}</ul>
  <div class="row" style="margin-top:4px"><label class="btn gh fileb">${I.cam} Foto<input type="file" accept="image/*" capture="environment" data-up="1" hidden></label><label class="btn gh fileb">${I.clip} File o documento<input type="file" multiple data-up="1" hidden></label></div>
  <div class="full"><div class="dnote"><span>Note</span><button class="btn gh" data-act="dictatenote" style="min-height:36px;padding:5px 10px">${I.mic} Detta nota</button></div><textarea class="in" data-f="notes" rows="6" aria-label="Note">${esc(t.notes)}</textarea></div>
  ${t.due ? (native && G.cal && G.push ? `<p class="mute sm" style="margin:14px 0 0">${I.gcal} Copiata automaticamente nel tuo Google Calendar.</p>` : `<a class="btn gh fileb" style="margin-top:14px" href="${esc(gcalLink(t))}" target="_blank" rel="noopener">${I.gcal} Aggiungi a Google Calendar</a>`) : ''}
  <div class="dact"><button class="btn gh" data-act="snooze">Rimanda 1 ora</button><button class="btn gh" data-act="tomorrow">A domani</button><button class="btn gh" data-act="focusTask">Avvia focus</button><button class="btn gh dg" data-act="delete">Elimina</button></div>
  <div class="meta">Creata ${esc(fmtD(ymd(new Date(t.created || Date.now())), true).toLowerCase())}${t.runs ? ` · ripetuta ${t.runs | 0} volte` : ''}${t.snz && t.snz > Date.now() ? ' · rimandata alle ' + new Date(t.snz).toTimeString().slice(0, 5) : ''}</div></div>`;
}

/* ---------- timer focus ---------- */
function finish(t) {
  if (t.mode === 'focus') { put({ id: 'f' + (t.start || t.end), kind: 'focus', date: today(), mins: Math.round(t.dur / 60000), task: t.task, at: Date.now() }, 1); put({ ...t, mode: 'break', dur: 300000, left: 300000, end: null, start: null }); toast('Sessione completata · pausa di 5 minuti'); }
  else { put({ ...t, mode: 'focus', dur: 1500000, left: 1500000, end: null, start: null }); toast('Pausa finita'); }
  beep(); tap();
}
setInterval(() => {
  const t = TM(), r = rem();
  if (t.end && r <= 0) finish(t);
  const ft = $('#ftime'); if (ft && S.view === 'focus') { ft.textContent = mmss(r); const a = $('#farc'); if (a) a.style.strokeDashoffset = C * (r / t.dur); }
  document.title = t.end ? `${mmss(r)} · ${t.mode === 'focus' ? 'Focus' : 'Pausa'}` : 'App Studio AB';
}, 500);

/* ---------- eventi ---------- */
const closeDrawer = () => { if (S.drawer) { S.drawer = false; renderBn(); } };
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, id = a.closest('[data-id]')?.dataset.id, t = ITEMS[S.sel];
  switch (act) {
    case 'toggle': toggle(id); break;
    case 'open': S.sel = id; render(); break;
    case 'close': S.sel = null; render(); break;
    case 'nav': S.view = 'list'; S.filter = a.dataset.f; S.q = ''; $('#q').value = ''; S.confirmL = null; S.drawer = false; render(); break;
    case 'view': S.view = a.dataset.v; S.drawer = false; if (S.view === 'settings') { S.sel = null; S.alerts = await alertStatus(); S.gst = await gcalStatus(); if (S.gst === 'granted' && !S.cals) S.cals = await listCals().catch(() => null); } render(); $('#mc').scrollTop = 0; break;
    case 'qadd': { const r = addTask($('#qa').value); if (r) toast('Aggiunta: ' + r.title, () => del(r.id)); $('#qa').value = ''; preview(); break; }
    case 'dictate': voiceAdd(); break;
    case 'dictateday': voiceAdd('day'); break;
    case 'dictatenote': voiceAdd('notes'); break;
    case 'stoplisten': stopFn && stopFn(); break;
    case 'prio': if (t) put({ ...t, prio: +a.dataset.p }); break;
    case 'snooze': if (t) { put({ ...t, snz: Date.now() + 3600e3 }); toast('Ti riavviso tra un’ora'); } break;
    case 'tomorrow': if (t) { put({ ...t, due: addD(today(), 1), snz: null }); toast('Spostata a domani'); } break;
    case 'delete': if (t) { const prev = { ...t }; S.sel = null; put({ ...t, deleted: Date.now() }); toast('Spostata nel cestino', () => put({ ...prev, deleted: null })); } break;
    case 'restore': { const x = ITEMS[id]; if (x) { put({ ...x, deleted: null }); toast('Ripristinata: ' + x.title); } break; }
    case 'purge': { const x = ITEMS[id]; if (x && confirmTwice(a, '?')) { x.att.forEach(f => delFile(f.id)); del(x.id); toast('Eliminata definitivamente'); } break; }
    case 'emptytrash': if (confirmTwice(a, 'Eliminare tutto definitivamente? Tocca di nuovo')) { for (const x of trash()) { x.att.forEach(f => delFile(f.id)); del(x.id); } toast('Cestino svuotato'); } break;
    case 'gjump': { const h = document.querySelectorAll('.guide h3')[+a.dataset.i]; h && h.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
    case 'histmore': S.histN += 300; renderMain(); break;
    case 'kbsel': S.board = a.dataset.b; S.confirmB = false; renderMain(); break;
    case 'kbnew': S.addingBoard = true; renderMain(); $('#newboard')?.focus(); break;
    case 'addboard': { const i = $('#newboard'), n = i && i.value.trim(); if (!n) { i?.focus(); break; } const b = put({ id: uid(), kind: 'board', name: n, cols: defCols(), created: Date.now() }); S.board = b.id; S.addingBoard = false; renderMain(); toast('Bacheca creata: ' + n); break; }
    case 'kbaddcol': { const b = ITEMS[S.board]; if (b) { saveBoard({ ...b, cols: [...b.cols.filter(c => !c.done), { id: uid(), name: 'Nuova colonna', done: false }, ...b.cols.filter(c => c.done)] }); renderMain(); } break; }
    case 'kbdel': { const b = ITEMS[S.board]; if (!b) break; if (!S.confirmB) { S.confirmB = true; renderMain(); break; } S.confirmB = false; for (const x of tasks().filter(x => x.board === b.id)) put({ ...x, board: null, col: null }, 1); del(b.id); S.board = null; toast('Bacheca eliminata · le attività restano nelle liste'); break; }
    case 'kcolmove': { const b = ITEMS[S.board], cid = a.closest('[data-col]').dataset.col, cols = [...b.cols], i = cols.findIndex(c => c.id === cid), j = i + +a.dataset.d; if (j >= 0 && j < cols.length) { [cols[i], cols[j]] = [cols[j], cols[i]]; saveBoard({ ...b, cols }); renderMain(); } break; }
    case 'kcoldone': { const b = ITEMS[S.board], cid = a.closest('[data-col]').dataset.col; const on = !b.cols.find(c => c.id === cid).done; saveBoard({ ...b, cols: b.cols.map(c => ({ ...c, done: on && c.id === cid })) }); if (on) for (const x of tasks().filter(x => x.board === b.id && colOf(x, b) === cid && !x.done)) put({ ...x, done: true, doneAt: Date.now() }, 1); renderMain(); toast(on ? 'Le schede in questa colonna ora contano come fatte' : 'Colonna normale'); break; }
    case 'kcoldel': { const b = ITEMS[S.board], cid = a.closest('[data-col]').dataset.col; if (b.cols.length < 2) { toast('Una bacheca ha almeno una colonna'); break; } if (!confirmTwice(a, '?')) break; const rest = b.cols.filter(c => c.id !== cid); for (const x of tasks().filter(x => x.board === b.id && colOf(x, b) === cid)) put({ ...x, col: x.done && doneCol({ cols: rest }) ? doneCol({ cols: rest }).id : rest[0].id }, 1); saveBoard({ ...b, cols: rest }); renderMain(); break; }
    case 'kmove': { const x = ITEMS[id], b = x && ITEMS[x.board]; if (b) { const i = b.cols.findIndex(c => c.id === colOf(x, b)), c = b.cols[i + +a.dataset.d]; if (c) moveCard(x.id, c.id); } break; }
    case 'kdictate': voiceAdd('kb:' + a.closest('[data-col]').dataset.col); break;
    case 'tlspan': S.tlSpan = +a.dataset.n; S.tlStart = null; renderMain(); break;
    case 'tlnav': S.tlStart = addD(S.tlStart || today(), +a.dataset.n * (S.tlSpan <= 14 ? 7 : S.tlSpan <= 31 ? 14 : 30)); renderMain(); break;
    case 'tltoday': S.tlStart = null; renderMain(); break;
    case 'subt': if (t) { const sid = a.closest('[data-sid]').dataset.sid; put({ ...t, subs: t.subs.map(s => s.id === sid ? { ...s, d: !s.d } : s) }); renderDetail(); } break;
    case 'subx': if (t) { const sid = a.closest('[data-sid]').dataset.sid; put({ ...t, subs: t.subs.filter(s => s.id !== sid) }); renderDetail(); } break;
    case 'showdone': S.showDone = !S.showDone; renderMain(); break;
    case 'day': S.calDay = a.dataset.d; renderMain(); break;
    case 'calm': { let [y, m] = S.cal; m += +a.dataset.n; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } S.cal = [y, m]; renderMain(); break; }
    case 'calt': S.cal = [new Date().getFullYear(), new Date().getMonth()]; S.calDay = today(); renderMain(); break;
    case 'fstart': { try { S.ac = S.ac || new (window.AudioContext || window.webkitAudioContext)(); S.ac.resume(); } catch {} const k = TM(); const end = Date.now() + k.left; put({ ...k, end, start: k.start || Date.now() }); break; }
    case 'fpause': put({ ...TM(), left: rem(), end: null }); break;
    case 'freset': { const k = TM(); put({ ...k, left: k.dur, end: null, start: null }); break; }
    case 'fmode': { const n = +a.dataset.n * 60000; put({ ...TM(), mode: a.dataset.m, dur: n, left: n, end: null, start: null }); break; }
    case 'focusTask': if (t) { put({ ...TM(), task: t.id }, 1); S.view = 'focus'; S.sel = null; render(); } break;
    case 'addhabit': { const i = $('#newhabit'); if (i.value.trim()) { put({ id: uid(), kind: 'habit', name: i.value.trim(), log: {}, created: Date.now() }); i.value = ''; renderMain(); } break; }
    case 'hday': { const h = ITEMS[a.closest('[data-hid]').dataset.hid]; if (h) { const log = { ...h.log }; if (log[a.dataset.d] === true) delete log[a.dataset.d]; else log[a.dataset.d] = true; tap(); put({ ...h, log }); } break; }
    case 'hdel': { const h = ITEMS[a.closest('[data-hid]').dataset.hid]; if (h) { const prev = { ...h }; del(h.id); toast('Abitudine eliminata', () => put(prev)); } break; }
    case 'addlist': S.addingList = !S.addingList; renderSide(); if (S.addingList) $('#newlist').focus(); break;
    case 'ldel': S.confirmL = a.closest('[data-lid]').dataset.lid; renderSide(); break;
    case 'ldel2': { const lid = a.closest('[data-lid]').dataset.lid; for (const k of tasks()) if (k.list === lid) put({ ...k, list: null }, 1); if (S.filter === 'l:' + lid) S.filter = 'inbox'; S.confirmL = null; del(lid); toast('Lista eliminata · le attività sono in Posta in arrivo'); break; }
    case 'menu': S.drawer = true; renderBn(); break;
    case 'scrim': closeDrawer(); break;
    case 'undo': if (S.undo) { const u = S.undo; S.undo = null; u(); $('#toast').classList.remove('on'); } break;
    case 'askalerts': S.alerts = await askAlerts(); scheduleAlerts(store.items, SET); render(); break;
    case 'askexact': S.alerts = await askExact(); scheduleAlerts(store.items, SET); render(); break;
    case 'testalert': {
      if (native) { const { LocalNotifications } = await import('@capacitor/local-notifications'); await LocalNotifications.schedule({ notifications: [{ id: 9999, title: 'Prova avviso Studio AB', body: 'Gli avvisi funzionano.', schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, channelId: 'promemoria', smallIcon: 'ic_stat_ab', iconColor: '#e0475f' }] }).catch(() => {}); toast('Avviso di prova tra 5 secondi'); }
      else { setTimeout(() => { try { new Notification('Prova avviso Studio AB', { body: 'Gli avvisi funzionano.', icon: 'icon-192.png' }); } catch {} beep(); }, 3000); toast('Avviso di prova tra 3 secondi'); }
      break;
    }
    case 'attopen': if (t) { const a0 = t.att.find(x => x.id === a.closest('[data-aid]').dataset.aid); if (a0) openAtt(a0); } break;
    case 'attdel': if (t) { const aid = a.closest('[data-aid]').dataset.aid; put({ ...t, att: t.att.filter(x => x.id !== aid) }); renderDetail(); delFile(aid); toast('Allegato rimosso'); } break;
    case 'gconnect': try { S.cals = await gcalConnect(); S.gst = 'granted'; if (!G.cal && S.cals[0]) { G.cal = S.cals[0].id; saveG(); } gcalSync(tasks()); S.evKey = ''; renderMain(); toast('Google Calendar collegato'); } catch (x) { toast(x.message || 'Collegamento non riuscito'); } break;
    case 'gremove': if (confirmTwice(a, 'Confermi? Tocca di nuovo')) { const old = G.cal; G.push = false; saveG(); await gcalRemoveAll(); G.cal = old; toast('Eventi dell’app tolti dal calendario; copia automatica sospesa'); renderMain(); } break;
    case 'savecfg': { const c = parseConfig($('#cfgtext').value); if (c) saveConfig(c); else $('#cfgerr').textContent = 'Non trovo apiKey, projectId e appId: copia tutto il blocco firebaseConfig.'; break; }
    case 'rmcfg': if (confirmTwice(a, 'Confermi? Tocca di nuovo')) removeConfig(); break;
    case 'authswap': S.authMode = S.authMode === 'login' ? 'register' : 'login'; S.authErr = ''; renderMain(); break;
    case 'login': case 'register': { const em = $('#em').value.trim(), pw = $('#pw').value; S.authErr = 'Attendere…'; a.disabled = true; S.authErr = await (act === 'login' ? login(em, pw) : register(em, pw)); renderMain(); break; }
    case 'reset': { const em = $('#em').value.trim(); S.authErr = em ? await resetPw(em) : 'Scrivi prima la tua email'; renderMain(); break; }
    case 'logout': await logout(); break;
    case 'copy': navigator.clipboard.writeText(JSON.stringify(Object.values(store.items))).then(() => toast('Backup copiato: incollalo in una nota o email'), () => toast('Copia non consentita')); break;
    case 'import': { try { const arr = JSON.parse($('#imptext').value); if (!Array.isArray(arr)) throw 0; importItems(arr); toast(`Ripristinati ${arr.length} elementi`); $('#imptext').value = ''; } catch { toast('Testo di backup non valido'); } break; }
  }
  if (act !== 'ldel' && act !== 'ldel2' && S.confirmL && !a.closest('#sl')) { S.confirmL = null; renderSide(); }
});
function confirmTwice(btn, label) { if (btn.dataset.ok) return true; btn.dataset.ok = '1'; btn.textContent = label; return false; }
let dragId = null;
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.kcard'); if (!c) return; dragId = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); c.classList.add('drag'); });
document.addEventListener('dragend', () => { dragId = null; document.querySelectorAll('.kc.over,.kcard.drag').forEach(x => x.classList.remove('over', 'drag')); });
document.addEventListener('dragover', e => { const c = dragId && e.target.closest && e.target.closest('.kc'); if (!c) return; e.preventDefault(); document.querySelectorAll('.kc.over').forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); });
document.addEventListener('drop', e => { const c = dragId && e.target.closest && e.target.closest('.kc'); if (!c) return; e.preventDefault(); const id = dragId; dragId = null; moveCard(id, c.dataset.col); });
let deb;
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'qa') preview();
  if (el.id === 'q') { S.q = el.value.trim(); S.view = 'list'; renderHead(); renderMain(); renderSide(); }
  const f = el.dataset.f; if (f === 'title' || f === 'notes' || f === 'tags') { clearTimeout(deb); deb = setTimeout(() => saveField(f, el.value), 450); }
});
document.addEventListener('change', e => {
  const el = e.target, f = el.dataset.f;
  if (f && !['title', 'notes', 'tags'].includes(f)) saveField(f, el.value);
  if (f === 'title' || f === 'notes' || f === 'tags') { clearTimeout(deb); saveField(f, el.value); }
  if (el.id === 'ftask') put({ ...TM(), task: el.value || null });
  if (el.dataset.kcol) { const b = ITEMS[S.board]; if (b && el.value.trim()) saveBoard({ ...b, cols: b.cols.map(c => c.id === el.dataset.kcol ? { ...c, name: el.value.trim() } : c) }); }
  if (el.dataset.kb === 'name') { const b = ITEMS[S.board]; if (b && el.value.trim()) saveBoard({ ...b, name: el.value.trim() }); }
  if (el.dataset.tl) { if (el.dataset.tl === 'group') S.tlGroup = el.value; else S.tlDone = el.value === '1'; renderMain(); }
  if (el.dataset.up && el.files && el.files.length) { addFiles([...el.files]); el.value = ''; }
  const g = el.dataset.g; if (g) { if (g === 'cal') { G.cal = el.value || null; G.push = !!el.value; } else G.show = el.value === '1'; saveG(); S.evKey = ''; gcalSync(tasks()); toast('Impostazione salvata'); }
  const s = el.dataset.s; if (s) { SET[s] = ['rem', 'nagEvery', 'nagTimes'].includes(s) ? +el.value : s === 'digest' ? el.value === 'true' : el.value; saveSet(); toast('Impostazione salvata'); }
});
document.addEventListener('focusout', () => setTimeout(() => { if (S.stale) render(true); }, 0));
document.addEventListener('keydown', e => {
  const el = e.target;
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    if (el.id === 'qa') { e.preventDefault(); const r = addTask(el.value); if (r) toast('Aggiunta: ' + r.title, () => del(r.id)); el.value = ''; preview(); }
    else if (el.classList.contains('dayadd')) { e.preventDefault(); addTask(el.value, { due: S.calDay }); renderMain(); $('.dayadd')?.focus(); }
    else if (el.classList.contains('subadd')) { e.preventDefault(); const t = ITEMS[S.sel]; if (t && el.value.trim()) { put({ ...t, subs: [...t.subs, { id: uid(), t: el.value.trim(), d: false }] }); renderDetail(); $('.subadd')?.focus(); } }
    else if (el.id === 'newlist') { e.preventDefault(); const n = el.value.trim(); S.addingList = false; if (n) { const l = put({ id: uid(), kind: 'list', name: n, color: lists().length % PAL.length, created: Date.now() }, 1); S.view = 'list'; S.filter = 'l:' + l.id; render(); } else renderSide(); }
    else if (el.classList.contains('kin')) { e.preventDefault(); const col = el.closest('[data-col]').dataset.col; if (el.value.trim()) { addTask(el.value, { board: S.board, col }); renderMain(); const ni = document.querySelector(`[data-col="${col}"] .kin`); ni && ni.focus(); } }
    else if (el.id === 'newboard') { e.preventDefault(); $('[data-act=addboard]').click(); }
    else if (el.classList.contains('kname') || el.dataset.kb) { e.preventDefault(); el.blur(); }
    else if (el.id === 'newhabit') { e.preventDefault(); $('[data-act=addhabit]').click(); $('#newhabit')?.focus(); }
    else if (el.id === 'pw') { e.preventDefault(); $('[data-act=login],[data-act=register]')?.click(); }
    else if (el.dataset.f === 'title') { e.preventDefault(); el.blur(); }
  }
  if (e.key === 'Escape') { if (S.drawer) closeDrawer(); else if (S.sel) { S.sel = null; render(); } else if (el.id === 'newlist') { S.addingList = false; renderSide(); } }
  if (!/INPUT|TEXTAREA|SELECT/.test(el.tagName || '') && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); if (S.view !== 'list' || S.filter === 'done' || S.filter === 'trash') { S.view = 'list'; S.filter = 'today'; render(); } $('#qa').focus(); }
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); voiceAdd(); }
    if (e.key === '/') { e.preventDefault(); if (innerWidth <= 860) { S.drawer = true; renderBn(); } $('#q').focus(); }
  }
});
if (native) App.addListener('backButton', () => {
  if (!$('#listen').hidden) { $('#listen').hidden = true; return; }
  if (S.drawer) closeDrawer(); else if (S.sel) { S.sel = null; render(); }
  else if (S.view !== 'list' || S.filter !== 'today' || S.q) { S.view = 'list'; S.filter = 'today'; S.q = ''; $('#q').value = ''; render(); }
  else App.minimizeApp();
});
if (native) App.addListener('appStateChange', async s => { if (s.isActive) { S.alerts = await alertStatus(); S.evKey = ''; render(true); scheduleAlerts(store.items, SET); gcalSync(tasks()); updateWidget(tasks()); } });

/* ---------- collegamenti dal widget ---------- */
function deepLink(url) {
  if (!url || !url.startsWith('studioab://')) return;
  const p = url.slice(11); S.drawer = false;
  if (p.startsWith('dictate')) { S.view = 'list'; S.filter = 'today'; S.sel = null; render(); setTimeout(() => voiceAdd(), 400); }
  else if (p.startsWith('new')) { S.view = 'list'; S.filter = 'today'; S.sel = null; render(); setTimeout(() => $('#qa').focus(), 300); }
  else if (p.startsWith('task/')) { const id = p.slice(5); S.view = 'list'; S.filter = 'today'; if (ITEMS[id]) { S.sel = id; render(); } else { pendingAct = ['tap', { task: id }]; render(); } }
  else { S.view = 'list'; S.filter = 'today'; S.sel = null; render(); }
}
if (native) { App.addListener('appUrlOpen', e => deepLink(e.url)); App.getLaunchUrl().then(r => r && deepLink(r.url)).catch(() => {}); }

/* ---------- avvio ---------- */
onChange(() => { rebuild(); ensureDefaults(); render(true); scheduleAlerts(store.items, SET); gcalSync(tasks()); updateWidget(tasks()); if (pendingAct && ITEMS[pendingAct[1].task]) { const p = pendingAct; pendingAct = null; onAlertAction(...p); } });
setupAlerts(onAlertAction).then(async () => { S.alerts = await alertStatus(); render(true); });
init();
rebuild(); render();
if (!native && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// a mezzanotte e al ritorno nell'app ricalcola "oggi"
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { lastDay = today(); render(true); scheduleAlerts(store.items, SET); } }, 60000);
