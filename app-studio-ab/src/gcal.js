// Collegamento con Google Calendar tramite il calendario del telefono (che si sincronizza con Google)
import { CapacitorCalendar } from '@ebarooni/capacitor-calendar';
import { native } from './native.js';
import { pymd, addD, today } from './parse.js';

const KEY = 'sab.gcal';
export let G = { cal: null, push: true, show: true };
try { G = { ...G, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
export const saveG = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch {} };
const TAG = /\[sab:([a-z0-9]+)\]/;

export async function gcalStatus() {
  if (!native) return 'web';
  try { const r = await CapacitorCalendar.checkPermission({ scope: 'writeCalendar' }); const s = await CapacitorCalendar.checkPermission({ scope: 'readCalendar' }); return r.result === 'granted' && s.result === 'granted' ? 'granted' : 'prompt'; } catch { return 'prompt'; }
}
export async function gcalConnect() {
  const r = await CapacitorCalendar.requestFullCalendarAccess();
  if (r.result !== 'granted') throw new Error('Permesso calendario negato');
  return listCals();
}
export async function listCals() {
  const { calendars } = await CapacitorCalendar.listCalendars();
  return calendars.filter(c => c.allowsContentModifications !== false && c.visible !== false)
    .sort((a, b) => (/@gmail|google/i.test(b.accountName || '') ? 1 : 0) - (/@gmail|google/i.test(a.accountName || '') ? 1 : 0))
    .map(c => ({ id: c.id, name: c.title || c.internalTitle || 'Calendario', account: c.accountName || '', color: c.color }));
}
const startOf = t => { const d = pymd(t.due); if (t.time) { const [h, m] = t.time.split(':').map(Number); d.setHours(h, m, 0, 0); } return d.getTime(); };

// Copia nel calendario scelto le attività aperte con data; toglie quelle fatte o eliminate
let syncT = null, running = false;
export function gcalSync(tasks) { if (!native || !G.cal || !G.push) return; clearTimeout(syncT); syncT = setTimeout(() => run(tasks), 3000); }
async function run(tasks) {
  if (running) return; running = true;
  try {
    if (await gcalStatus() !== 'granted') return;
    const from = pymd(addD(today(), -30)).getTime(), to = pymd(addD(today(), 400)).getTime();
    const { result } = await CapacitorCalendar.listEventsInRange({ from, to, calendarIds: [G.cal] });
    const mine = {};
    for (const e of result) { const m = (e.description || '').match(TAG); if (m) { if (mine[m[1]]) await CapacitorCalendar.deleteEvent({ id: e.id }).catch(() => {}); else mine[m[1]] = e; } }
    const want = tasks.filter(t => t.due && t.due >= addD(today(), -30) && t.due <= addD(today(), 400));
    const seen = new Set();
    for (const t of want) {
      seen.add(t.id);
      const start = startOf(t), allDay = !t.time, end = allDay ? start : start + 30 * 60000;
      const title = (t.done ? '✅ ' : t.prio === 3 ? '❗ ' : '') + t.title;
      const description = (t.notes ? t.notes + '\n\n' : '') + 'Da App Studio AB [sab:' + t.id + ']';
      const e = mine[t.id];
      if (!e) await CapacitorCalendar.createEvent({ calendarId: G.cal, title, startDate: start, endDate: end, isAllDay: allDay, description, alerts: [] }).catch(() => {});
      else if (e.title !== title || !!e.isAllDay !== allDay || (!allDay && Math.abs(e.startDate - start) > 60000) || (allDay && Math.abs(e.startDate - start) > 864e5) || (e.description || '') !== description)
        await CapacitorCalendar.modifyEvent({ id: e.id, title, startDate: start, endDate: end, isAllDay: allDay, description }).catch(() => {});
    }
    for (const [id, e] of Object.entries(mine)) if (!seen.has(id)) await CapacitorCalendar.deleteEvent({ id: e.id }).catch(() => {});
  } catch (e) { console.warn('gcal', e); } finally { running = false; }
}
export async function gcalRemoveAll() {
  if (!G.cal) return;
  try {
    const { result } = await CapacitorCalendar.listEventsInRange({ from: pymd(addD(today(), -400)).getTime(), to: pymd(addD(today(), 800)).getTime(), calendarIds: [G.cal] });
    for (const e of result) if (TAG.test(e.description || '')) await CapacitorCalendar.deleteEvent({ id: e.id }).catch(() => {});
  } catch {}
}
// Appuntamenti del calendario (esclusi quelli creati dall'app) da mostrare nell'app
export async function gcalEvents(fromDay, toDay) {
  if (!native || !G.show || await gcalStatus() !== 'granted') return [];
  try {
    const { result } = await CapacitorCalendar.listEventsInRange({ from: pymd(fromDay).getTime(), to: pymd(addD(toDay, 1)).getTime() });
    return result.filter(e => !TAG.test(e.description || '')).map(e => ({ id: e.id, title: e.title || '(senza titolo)', start: e.startDate, end: e.endDate, allDay: !!e.isAllDay, location: e.location || '', color: e.color }));
  } catch { return []; }
}
// Link «Aggiungi a Google Calendar» (funziona anche sul PC)
export function gcalLink(t) {
  const p2 = n => String(n).padStart(2, '0'), f = d => d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate());
  const d = pymd(t.due); let dates;
  if (t.time) { const s = new Date(startOf(t)), e = new Date(s.getTime() + 30 * 60000), g = x => f(x) + 'T' + p2(x.getHours()) + p2(x.getMinutes()) + '00'; dates = g(s) + '/' + g(e); }
  else { const n = new Date(d); n.setDate(n.getDate() + 1); dates = f(d) + '/' + f(n); }
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t.title) + '&dates=' + dates + '&ctz=Europe/Rome&details=' + encodeURIComponent(t.notes || '');
}
