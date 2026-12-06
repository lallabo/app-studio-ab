// Linguaggio naturale italiano per scrittura e dettatura
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const pymd = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
export const addD = (s, n) => { const d = pymd(s); d.setDate(d.getDate() + n); return ymd(d); };
export const today = () => ymd(new Date());
export const MO = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const WDN = ['domenica','lunedi','martedi','mercoledi','giovedi','venerdi','sabato'];
const noAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const NUM = { un:1, uno:1, una:1, due:2, tre:3, quattro:4, cinque:5, sei:6, sette:7, otto:8, nove:9, dieci:10, undici:11, dodici:12, quindici:15, venti:20, trenta:30, quaranta:40, primo:1 };
const num = s => { s = String(s).toLowerCase(); return /^\d+$/.test(s) ? +s : (NUM[s] ?? NaN); };
const NW = '(\\d{1,3}|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|undici|dodici|quindici|venti|trenta|quaranta)';
const WRE = '(domenica|luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato)';
const wIdx = s => WDN.indexOf(noAcc(s.toLowerCase()));
export function nextWd(w) { const d = new Date(); d.setDate(d.getDate() + ((w - d.getDay() + 7) % 7 || 7)); return ymd(d); }
function nextWork() { let d = today(); while ([0, 6].includes(pymd(d).getDay())) d = addD(d, 1); return d; }

export function parse(raw) {
  let t = ' ' + raw.replace(/[,;]/g, ' ') + ' ';
  const o = { due: null, start: null, days: 0, time: null, prio: 0, tags: [], list: null, rep: '', rem: null };
  const cut = (re, fn) => { t = t.replace(re, (...a) => fn(a) === false ? a[0] : ' '); };
  // etichette, liste, priorità (scritte e parlate)
  cut(/\s#([\p{L}\p{N}_-]+)(?=\s)/gu, a => { o.tags.push(a[1].toLowerCase()); });
  cut(/\s(?:etichetta|tag)\s+([\p{L}\p{N}_-]+)(?=\s)/giu, a => { o.tags.push(a[1].toLowerCase()); });
  cut(/\s@([\p{L}\p{N}_-]+)(?=\s)/u, a => { o.list = a[1]; });
  cut(/\s(?:nella|in|alla|sulla)\s+lista\s+([\p{L}\p{N}_-]+)(?=\s)/iu, a => { o.list = a[1]; });
  cut(/\s!(alta|media|bassa)(?=\s)/iu, a => { o.prio = { alta: 3, media: 2, bassa: 1 }[a[1].toLowerCase()]; });
  cut(/\s(?:con\s+)?priorit[aà]\s+(alta|media|bassa)(?=\s)/iu, a => { o.prio = { alta: 3, media: 2, bassa: 1 }[a[1].toLowerCase()]; });
  cut(/\s(!{1,3})(?=\s)/u, a => { o.prio = a[1].length; });
  cut(/\s(?:[eè]\s+)?urgente(?=\s)/iu, () => { o.prio = 3; });
  cut(/\s(?:[eè]\s+)?importante(?=\s)/iu, () => { if (!o.prio) o.prio = 2; });
  // promemoria anticipato
  cut(new RegExp('\\s(?:ricordamelo|ricordamela|avvisami|avvisarmi|con\\s+promemoria)\\s+(?:' + NW + "['’]?\\s*(minuti|minuto|ore|ora|giorni|giorno)|(mezz['’]?ora))\\s+prima(?=\\s)", 'iu'), a => {
    if (a[3]) { o.rem = 30; return; }
    const n = num(a[1]); if (!n) return false;
    o.rem = n * (/^or/i.test(a[2]) ? 60 : /^gior/i.test(a[2]) ? 1440 : 1);
  });
  // ricorrenze
  cut(/\s(?:ogni\s+giorno\s+feriale|(?:nei\s+|tutti\s+i\s+)?giorni\s+feriali)(?=\s)/iu, () => { o.rep = 'wd'; });
  cut(new RegExp('\\s(?:ogni|tutti\\s+i|tutte\\s+le)\\s+' + WRE + '(?=\\s)', 'iu'), a => { o.rep = 'w'; const w = wIdx(a[1]); o.due = new Date().getDay() === w ? today() : nextWd(w); });
  cut(/\s(?:ogni|tutti\s+i|tutte\s+le)\s+(giorno|giorni|settimana|settimane|mese|mesi|anno|anni)(?=\s)/iu, a => { o.rep = { g: 'd', s: 'w', m: 'm', a: 'y' }[a[1][0].toLowerCase()]; });
  // orari
  const setT = (h, m, part) => {
    h = +h; m = +(m || 0);
    if (part) { part = part.toLowerCase(); if (/pomeriggio|sera/.test(part) && h < 12) h += 12; if (/notte/.test(part) && h === 12) h = 0; }
    if (h > 23 || m > 59) return false; o.time = pad(h) + ':' + pad(m);
  };
  const PART = '(?:\\s+(del\\s+pomeriggio|di\\s+pomeriggio|di\\s+sera|della\\s+sera|del\\s+mattino|di\\s+mattina|della\\s+mattina|di\\s+notte))?';
  cut(new RegExp("\\s(?:alle|ore|verso\\s+le|per\\s+le|h)\\s*(\\d{1,2})(?:[:.](\\d{2})|\\s+e\\s+(mezza|mezzo|un\\s+quarto|tre\\s+quarti|\\d{1,2}))?" + PART + '(?=\\s)', 'iu'), a => {
    let m = a[2]; if (a[3]) { const x = a[3].toLowerCase(); m = /mezz/.test(x) ? 30 : x === 'un quarto' ? 15 : x === 'tre quarti' ? 45 : +x; }
    return setT(a[1], m, a[4]);
  });
  cut(new RegExp("\\s(?:all'|alle\\s+)una(?:\\s+e\\s+(mezza|un\\s+quarto))?" + PART + '(?=\\s)', 'iu'), a => setT(/notte|mattin/i.test(a[2] || '') ? 1 : 13, a[1] ? (/mezza/i.test(a[1]) ? 30 : 15) : 0));
  cut(/\s(?:a\s+)?mezzogiorno(?=\s)/iu, () => setT(12, 0));
  cut(/\s(?:a\s+)?mezzanotte(?=\s)/iu, () => setT(23, 59));
  cut(/\s(\d{1,2}):(\d{2})(?=\s)/u, a => setT(a[1], a[2]));
  // date
  cut(/\s(oggi|stasera|stamattina|stamani|stanotte|oggi\s+pomeriggio)(?=\s)/iu, a => {
    o.due = today(); const w = a[1].toLowerCase();
    if (!o.time) o.time = w === 'stasera' ? '20:00' : /stamatt|staman/.test(w) ? '09:00' : w === 'stanotte' ? '22:30' : /pomeriggio/.test(w) ? '15:00' : null;
  });
  cut(/\sdopodomani(?=\s)/iu, () => { o.due = addD(today(), 2); });
  cut(/\sdomani(?:\s+(mattina|pomeriggio|sera))?(?=\s)/iu, a => { o.due = addD(today(), 1); if (!o.time && a[1]) o.time = { mattina: '09:00', pomeriggio: '15:00', sera: '20:00' }[a[1].toLowerCase()]; });
  cut(new RegExp('\\s(?:tra|fra)\\s+' + NW + '\\s+(giorni|giorno|settimane|settimana|mesi|mese)(?=\\s)', 'iu'), a => {
    const n = num(a[1]); if (!n) return false; const u = a[2][0].toLowerCase();
    if (u === 'm') { const d = new Date(); d.setMonth(d.getMonth() + n); o.due = ymd(d); } else o.due = addD(today(), u === 's' ? 7 * n : n);
  });
  cut(/\s(?:la\s+)?(?:settimana\s+prossima|prossima\s+settimana)(?=\s)/iu, () => { o.due = nextWd(1); });
  cut(new RegExp('\\s(?:(?:il|di|per|entro|da|dal|a\\s+partire\\s+da)\\s+)?' + WRE + '(?:\\s+prossimo)?(?=\\s)', 'iu'), a => { if (o.due) return false; o.due = nextWd(wIdx(a[1])); });
  const mk = (d, m, y) => {
    const yy = y ? (y < 100 ? 2000 + y : y) : new Date().getFullYear();
    const dt = new Date(yy, m - 1, d); if (dt.getMonth() !== m - 1 || dt.getDate() !== d) return false;
    let s = ymd(dt); if (!y && s < today()) s = ymd(new Date(yy + 1, m - 1, d)); o.due = s;
  };
  // periodi: «dal 5 al 12 dicembre», «dal 5/12 al 12/12», «per 3 giorni»
  cut(new RegExp('\\s(?:dal|da)\\s+(\\d{1,2}|primo)(?:\\s+(' + MO.join('|') + '))?\\s+(?:al|a)\\s+(\\d{1,2})\\s+(' + MO.join('|') + ')(?=\\s)', 'iu'), a => {
    const m2 = MO.indexOf(a[4].toLowerCase()) + 1, m1 = a[2] ? MO.indexOf(a[2].toLowerCase()) + 1 : m2;
    if (mk(num(a[3]), m2, 0) === false) return false; const end = o.due;
    if (mk(num(a[1]), m1, 0) === false) return false; o.start = o.due; o.due = end;
    if (o.start > o.due) o.start = addD(o.start, -365);
  });
  cut(/\s(?:(?:il|dal|da|entro\s+il)\s+)?(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?(?=\s)/u, a => mk(+a[1], +a[2], a[3] ? +a[3] : 0));
  cut(new RegExp('\\s(?:(?:il|dal|per\\s+il|entro\\s+il)\\s+)?(\\d{1,2}|primo)\\s+(' + MO.join('|') + ')(?:\\s+(\\d{4}))?(?=\\s)', 'iu'), a => mk(num(a[1]), MO.indexOf(a[2].toLowerCase()) + 1, a[3] ? +a[3] : 0));
  cut(new RegExp('\\s(?:per|durata)\\s+' + NW + '\\s+giorni(?=\\s)', 'iu'), a => { const n = num(a[1]); if (!n || n > 365) return false; o.days = n; });
  if (o.days) { if (!o.due) o.due = today(); o.start = o.due; o.due = addD(o.due, o.days - 1); }
  if (o.time && !o.due) o.due = today();
  if (o.rep && !o.due) o.due = o.rep === 'wd' ? nextWork() : today();
  let title = t.replace(/\s+/g, ' ').trim()
    .replace(/^(?:ricordami\s+(?:di\s+)?|ricordarmi\s+di\s+|aggiungi\s+(?:attivit[aà]\s+)?|nuova\s+attivit[aà]\s+|promemoria\s+(?:per\s+)?|devo\s+|dovrei\s+|da\s+fare\s+)/iu, '')
    .replace(/\s+(?:e|di|per|il|la|alle|da|dal)$/iu, '').trim();
  o.title = title ? title[0].toUpperCase() + title.slice(1) : raw.trim();
  return o;
}

// Una dettatura può contenere più attività: «… e poi …», «… punto …»
export function splitDictation(text) {
  return text.split(/\s*(?:\.\s+|\bpunto\b|\be poi\b|\bpoi\b|\be dopo\b|\bdopodich[eé]\b|\bnuova attivit[aà]\b)\s*/iu).map(s => s.trim()).filter(s => s.length > 1);
}
