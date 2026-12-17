'use strict';
/* ============ helpers ============ */
const LS_KEY = 'mf-simplebudget-v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function add(el, kids) { for (const k of kids.flat(Infinity)) { if (k == null || k === false) continue; el.append(k.nodeType ? k : document.createTextNode(k)); } }
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  add(el, kids); return el;
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const pad = n => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const D = {
  iso: d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
  parse(s) { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); },
  today: () => D.iso(new Date()),
  add(s, n) { const d = D.parse(s); d.setDate(d.getDate() + n); return D.iso(d); },
  addMonths(s, n) { const d = D.parse(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return D.iso(d); },
  diff: (a, b) => Math.round((D.parse(a) - D.parse(b)) / 864e5),
  dow: s => D.parse(s).getDay(),
  fmt(s, o) { return s ? D.parse(s).toLocaleDateString(I18N.locale, o || { day: '2-digit', month: 'short', year: 'numeric' }) : ''; },
  short: s => D.fmt(s, { day: 'numeric', month: 'short' }),
  ym: s => s.slice(0, 7),
  mk: (y, m, d = 1) => y + '-' + pad(m + 1) + '-' + pad(d), // m is 0-based
  weekStart(s, ws) { const d = D.dow(s); return D.add(s, -((d - ws + 7) % 7)); },
  dim: (y, m) => new Date(y, m + 1, 0).getDate()
};
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
function hash(s) { let n = 0; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n; }
const AV_COLORS = ['#fc9751', '#ffb37a', '#58a6ff', '#3ecf8e', '#b07cff', '#f5c451', '#ff6b9d', '#4fd1d9'];
const avColor = p => AV_COLORS[hash(p) % AV_COLORS.length];
const initials = p => String(p || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

/* ============ constants ============ */
const CURRENCIES = ['$', '€', '£', '₱', '¥', 'ƒ', '฿', '₩', '₪', '¢', '₡', '₮', '₸', '₦', '₭', '₺', '₹', '₾', '₴', '៛', '֏', '₫', '₼', 'A$', 'B/.', 'Br', 'Bs', 'BZ$', 'CHf', 'C$', 'D', 'DA', 'din', 'F', 'Ft', 'fr', 'Fr', 'G', 'Gs', 'HK$', 'J$', 'K', 'Kč', 'kn', 'kr', 'Ks', 'KM', 'Kz', 'L', 'lei', 'Lek', 'MT', 'N$', 'NT$', 'P', 'Q', 'R', 'R$', 'RD$', 'RM', 'Rp', 'Rs', 'S', 'S$', 'Sh', 'S/.', 'Z$', 'zł', 'лв', 'дин', 'ден'];
const CHART_COLORS = ['#fc9751', '#d9703f', '#b3a597', '#58a6ff', '#3ecf8e', '#b07cff', '#f5c451', '#4fd1d9', '#ff6b9d', '#8d95a3'];
const SECTIONS = {
  income: { label: 'Income', color: '#3ecf8e' }, bills: { label: 'Bills', color: '#58a6ff' }, expenses: { label: 'Expenses', color: '#fc9751' },
  savings: { label: 'Savings', color: '#b07cff' }, debt: { label: 'Debt', color: '#ff6b9d' }
};

/* ============ store ============ */
let DB, undoStack = [], cache = null;
const S = () => DB.settings;
const money = (n, sym) => {
  n = Math.round((+n || 0) * 100) / 100; const a = Math.abs(n);
  const s = a.toLocaleString(I18N.locale, { minimumFractionDigits: Number.isInteger(a) ? 0 : 2, maximumFractionDigits: 2 });
  return (n < 0 ? '-' : '') + (sym ?? S().currency) + s;
};
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const row = (name, budget = 0, extra) => Object.assign({ id: uid(), name, budget, actual: 0 }, extra);
const blankBudget = (start, name) => {
  const s = start || D.iso(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  return {
    id: uid(), name: name || '', start: s, end: D.add(D.addMonths(s, 1), -1), startBal: 0,
    income: [], bills: [], expenses: [], savings: [], debt: []
  };
};
function demoData() {
  const T = D.today(), now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const first = D.mk(y, m, 1), at = d => D.mk(y, m, Math.min(d, D.dim(y, m)));
  const b = blankBudget(first); b.startBal = 1200;
  const R = (n, bud, act, ex) => Object.assign(row(n, bud), { actual: act }, ex);
  b.income = [R('Salary', 3200, 3200), R('Freelance', 600, 450), R('Side business', 400, 520), R('Other', 100, 0)];
  b.bills = [R('Rent', 1100, 1100, { due: at(1), paid: true }), R('Electricity', 90, 84, { due: at(10), paid: true }), R('Internet', 45, 45, { due: at(12), paid: true }),
    R('Phone', 30, 0, { due: D.add(T, 3), paid: false }), R('Insurance', 120, 0, { due: D.add(T, 8), paid: false }), R('Streaming', 22, 0, { due: D.add(T, -2), paid: false })];
  b.expenses = [row('Groceries', 420), row('Dining out', 150), row('Transport', 120), row('Health', 60), row('Shopping', 140), row('Entertainment', 80), row('Gifts', 50)];
  b.savings = [R('Emergency fund', 250, 250), R('Holiday', 150, 150), R('Retirement', 200, 0)];
  b.debt = [R('Car loan', 280, 280, { due: at(5), paid: true }), R('Credit card', 150, 0, { due: D.add(T, 5), paid: false })];
  const cats = ['Groceries', 'Dining out', 'Transport', 'Health', 'Shopping', 'Entertainment', 'Gifts'];
  const notes = { Groceries: ['Supermarket', 'Farmers market', 'Bakery'], 'Dining out': ['Lunch with friends', 'Pizza night', 'Coffee'], Transport: ['Fuel', 'Train pass', 'Parking'], Health: ['Pharmacy', 'Dentist'], Shopping: ['New shoes', 'Home supplies'], Entertainment: ['Cinema', 'Concert tickets'], Gifts: ['Birthday present'] };
  const tx = []; let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const maxDay = Math.max(2, Math.min(now.getDate(), D.dim(y, m)));
  for (let i = 0; i < 26; i++) {
    const c = cats[Math.floor(rnd() * cats.length)], base = { Groceries: 24, 'Dining out': 13, Transport: 15, Health: 9, Shopping: 24, Entertainment: 14, Gifts: 18 }[c];
    const list = notes[c];
    tx.push({ id: uid(), date: at(1 + Math.floor(rnd() * maxDay)), amount: Math.round((base * (.5 + rnd())) * 100) / 100, cat: c, note: list[Math.floor(rnd() * list.length)] });
  }
  const sav = [{ id: 'gs1', name: 'Holiday', goal: 2400, start: 300 }, { id: 'gs2', name: 'Emergency fund', goal: 6000, start: 1500 }, { id: 'gs3', name: 'New laptop', goal: 1400, start: 0 }, { id: 'gs4', name: 'Wedding', goal: 8000, start: 500 }, { id: 'gs5', name: 'Renovation', goal: 5000, start: 0 }];
  const dbt = [{ id: 'gd1', name: 'Education loan', goal: 9000, start: 1200 }, { id: 'gd2', name: 'Car loan', goal: 7500, start: 2000 }, { id: 'gd3', name: 'Credit card', goal: 1800, start: 0 }];
  const glog = [];
  const gl = (type, goal, off, amount, note) => glog.push({ id: uid(), date: D.add(T, off), type, goal, amount, note });
  gl('Savings', 'gs1', -40, 150, 'Monthly transfer'); gl('Savings', 'gs1', -10, 150, 'Monthly transfer'); gl('Savings', 'gs2', -35, 250, 'Monthly transfer'); gl('Savings', 'gs2', -5, 250, 'Monthly transfer');
  gl('Savings', 'gs3', -20, 200, 'Bonus'); gl('Savings', 'gs4', -15, 300, ''); gl('Debt', 'gd1', -30, 220, 'Installment'); gl('Debt', 'gd1', -2, 220, 'Installment');
  gl('Debt', 'gd2', -28, 280, 'Installment'); gl('Debt', 'gd3', -12, 150, 'Extra payment');
  return { settings: { currency: '$', name: 'Alex', cur: b.id, spendMode: 'spend' }, budgets: [b], tx, goals: { savings: sav, debt: dbt }, glog, demo: true };
}
function emptyData() {
  const b = blankBudget();
  const g = pre => [1, 2, 3, 4, 5].map(i => ({ id: uid(), name: pre + ' ' + i, goal: 0, start: 0 }));
  return { settings: { currency: '$', name: '', cur: b.id, spendMode: 'spend' }, budgets: [b], tx: [], goals: { savings: g('Savings'), debt: g('Debt') }, glog: [] };
}
function loadDB() {
  try { const raw = localStorage.getItem(Users.key()); if (raw) DB = JSON.parse(raw); } catch (e) { }
  if (!DB || !DB.settings || !DB.budgets || !DB.budgets.length) DB = demoData();
  DB.tx ||= []; DB.glog ||= []; DB.goals ||= { savings: [], debt: [] };
  DB.settings.spendMode ||= 'spend';
  if (!DB.budgets.some(b => b.id === DB.settings.cur)) DB.settings.cur = DB.budgets[0].id;
}
const persist = debounce(() => { try { localStorage.setItem(Users.key(), JSON.stringify(DB)); } catch (e) { console.warn('Save failed', e); } }, 250);
function mutate(fn, opts = {}) {
  undoStack.push(JSON.stringify(DB)); if (undoStack.length > 40) undoStack.shift();
  fn(DB); cache = null; persist();
  if (opts.render !== false) App.render();
  if (opts.toast) toast(opts.toast, true);
}
function undo() {
  if (!undoStack.length) return toast('Nothing to undo');
  DB = JSON.parse(undoStack.pop()); cache = null; persist(); App.render(); toast('Undone');
}
function replaceDB(obj) { undoStack.push(JSON.stringify(DB)); DB = obj; loadNormalize(); cache = null; persist(); App.render(); }
function loadNormalize() {
  DB.tx ||= []; DB.glog ||= []; DB.goals ||= { savings: [], debt: [] }; DB.settings.spendMode ||= 'spend';
  if (!DB.budgets.some(b => b.id === DB.settings.cur)) DB.settings.cur = DB.budgets[0].id;
}

/* ============ derived data ============ */
const curBudget = () => DB.budgets.find(b => b.id === S().cur) || DB.budgets[0];
const sum = (arr, k) => arr.reduce((a, r) => a + num(r[k]), 0);
const inPeriod = (b, d) => d && d >= b.start && d <= b.end;
const periodTx = b => DB.tx.filter(t => inPeriod(b, t.date));
function expActual(b, name, txs) { txs = txs || periodTx(b); return txs.filter(t => t.cat === name).reduce((a, t) => a + num(t.amount), 0); }
function calc(b) {
  const txs = periodTx(b);
  const inc = { b: sum(b.income, 'budget'), a: sum(b.income, 'actual') };
  const bills = { b: sum(b.bills, 'budget'), a: sum(b.bills, 'actual') };
  const sav = { b: sum(b.savings, 'budget'), a: sum(b.savings, 'actual') };
  const debt = { b: sum(b.debt, 'budget'), a: sum(b.debt, 'actual') };
  const exp = { b: sum(b.expenses, 'budget'), a: b.expenses.reduce((a, r) => a + expActual(b, r.name, txs), 0) };
  const sb = num(b.startBal);
  const left = { b: sb + inc.b - bills.b - exp.b - sav.b - debt.b, a: sb + inc.a - bills.a - exp.a - sav.a - debt.a };
  const today = D.today();
  const total = Math.max(0, D.diff(b.end, b.start) + 1), daysLeft = Math.min(total, Math.max(0, D.diff(b.end, today) + 1));
  const unlisted = txs.filter(t => !b.expenses.some(r => r.name === t.cat));
  return { inc, bills, exp, sav, debt, left, startBal: sb, daysLeft, totalDays: total, txs, unlisted, unlistedSum: unlisted.reduce((a, t) => a + num(t.amount), 0) };
}
function goalStats(g, type) {
  const saved = DB.glog.filter(l => l.goal === g.id).reduce((a, l) => a + num(l.amount), 0);
  const total = num(g.start) + saved, goal = num(g.goal), left = Math.max(goal - total, 0);
  return { saved, total, goal, left, start: num(g.start), pct: goal > 0 ? Math.min(100, total / goal * 100) : 0, achieved: goal > 0 && total >= goal };
}
function goalName(id) { const g = [...DB.goals.savings, ...DB.goals.debt].find(x => x.id === id); return g ? g.name : '—'; }
function dueItems(b) {
  const t = D.today(), out = [];
  b.bills.forEach(r => { if (r.due && r.name) out.push({ sec: 'bills', r, name: r.name, due: r.due, paid: !!r.paid, amount: num(r.budget) }); });
  b.debt.forEach(r => { if (r.due && r.name) out.push({ sec: 'debt', r, name: r.name, due: r.due, paid: !!r.paid, amount: num(r.budget) }); });
  return out.map(i => ({ ...i, days: D.diff(i.due, t) })).sort((a, b) => a.due < b.due ? -1 : 1);
}
function newBudgetFrom(src) {
  const last = DB.budgets.reduce((a, b) => b.start > a ? b.start : a, DB.budgets[0].start);
  const start = D.addMonths(last.slice(0, 7) + '-01', 1), nb = blankBudget(start);
  if (src) for (const k of Object.keys(SECTIONS)) nb[k] = src[k].map(r => { const c = { ...r, id: uid(), actual: 0 }; if (k === 'bills' || k === 'debt') { c.paid = false; if (r.due) c.due = D.addMonths(r.due, 1); } return c; });
  return nb;
}
function csvDownload(name, rows) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const blob = new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = h('a', { href: URL.createObjectURL(blob), download: fileName(name, 'csv') }); document.body.append(a); a.click(); a.remove();
}

/* accounts + backup (see shell.js) */
const APP_CFG = { title: 'Simple_Budget', slug: 'simple-budget', required: ['settings', 'budgets'], blank: () => emptyData(), reset() { undoStack.length = 0; cache = null; } };
