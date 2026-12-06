// Passa al widget della schermata Home le attività di oggi (solo Android)
import { registerPlugin } from '@capacitor/core';
import { native } from './native.js';
import { addD, today } from './parse.js';
const W = registerPlugin('StudioWidget');
let t = null, last = '';
export function updateWidget(tasks) {
  if (!native) return;
  clearTimeout(t);
  t = setTimeout(() => {
    const lim = addD(today(), 2);
    const items = tasks.filter(x => !x.done && x.due && x.due <= lim)
      .sort((a, b) => a.due.localeCompare(b.due) || (a.time || '99').localeCompare(b.time || '99') || b.prio - a.prio)
      .slice(0, 30).map(x => ({ id: x.id, t: x.title, d: x.due, h: x.time || '', p: x.prio }));
    const data = JSON.stringify({ items });
    if (data === last) return; last = data;
    W.update({ data }).catch(() => {});
  }, 800);
}
