'use strict';
const Views = {};
const UI = {
  exp: { q: '', cat: '', scope: 'period', focusAmt: false },
  glog: { type: '' }
};
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const bLabel = b => b.name || cap(D.fmt(b.start, { month: 'long', year: 'numeric' }));
const secColor = k => SECTIONS[k].color;
function setPaid(r, v) { r.paid = v; if (v && !num(r.actual)) r.actual = num(r.budget); }
function renameExpense(b, from, to) { if (!from || from === to) return; DB.tx.forEach(t => { if (t.cat === from && inPeriod(b, t.date)) t.cat = to; }); }
function demoBanner() {
  if (!DB.demo) return null;
  return h('div', { class: 'banner' }, h('span', { style: { color: 'var(--accent)' } }, icon('spark', 22)), h('div', { style: { flex: 1, minWidth: '200px' } }, h('b', null, 'You are exploring demo data. '), h('span', { class: 'muted' }, 'Everything is editable — start fresh whenever you are ready.')),
    btn('Clear demo data', 'trash', () => { if (ask('Remove all demo data and start with an empty budget?')) replaceDB(emptyData()); }, 'sm'),
    btn('Keep it', null, () => mutate(db => { db.demo = false; }), 'sm ghost'));
}

/* ================= SHARED FORMS ================= */
function expenseForm(item, def) {
  const b = curBudget(), isNew = !item;
  const t = isNew ? Object.assign({ id: uid(), date: inPeriod(b, D.today()) ? D.today() : b.start, amount: '', cat: (b.expenses[0] || {}).name || '', note: '' }, def) : { ...item };
  const cats = [...new Set([...b.expenses.map(r => r.name).filter(Boolean), t.cat].filter(Boolean))];
  const amt = inputEl('number', t.amount, v => t.amount = v, 'in', 'input'); amt.step = '0.01'; amt.min = '0'; amt.placeholder = '0.00';
  const save = () => {
    if (!(num(t.amount) > 0)) { toast('Enter an amount greater than zero'); amt.focus(); return; }
    t.amount = num(t.amount);
    mutate(db => { if (isNew) db.tx.push(t); else Object.assign(db.tx.find(x => x.id === t.id), t); }, { toast: isNew ? 'Expense added' : 'Expense saved' }); closeDrawer();
  };
  openDrawer({
    title: isNew ? 'New expense' : 'Edit expense',
    body: h('div', { class: 'fgrid', style: { gridTemplateColumns: '1fr 1fr' } },
      field('Date', inputEl('date', t.date, v => t.date = v)), field('Amount', amt),
      field('Category', cats.length ? selectEl(cats, t.cat, v => t.cat = v) : inputEl('text', t.cat, v => t.cat = v), 'full'),
      field('Notes', inputEl('text', t.note, v => t.note = v), 'full')),
    footer: [!isNew && btn('Delete', 'trash', () => { mutate(db => { db.tx = db.tx.filter(x => x.id !== t.id); }, { toast: 'Expense deleted' }); closeDrawer(); }, 'danger'), h('span', { class: 'sp' }), btn('Cancel', null, closeDrawer, 'ghost'), btn('Save', 'check', save, 'pri')].filter(Boolean)
  });
  setTimeout(() => amt.focus(), 280);
}
function goalLogForm(item, def) {
  const isNew = !item;
  const first = DB.goals.savings[0] || DB.goals.debt[0];
  const l = isNew ? Object.assign({ id: uid(), date: D.today(), type: 'Savings', goal: (DB.goals.savings[0] || {}).id || '', amount: '', note: '' }, def) : { ...item };
  const goalSel = h('div');
  const drawGoal = () => {
    const list = l.type === 'Savings' ? DB.goals.savings : DB.goals.debt;
    if (!list.some(g => g.id === l.goal)) l.goal = (list[0] || {}).id || '';
    goalSel.replaceChildren(selectEl(list.map(g => [g.id, g.name]), l.goal, v => l.goal = v));
  };
  drawGoal();
  const amt = inputEl('number', l.amount, v => l.amount = v, 'in', 'input'); amt.step = '0.01'; amt.placeholder = '0.00';
  const save = () => {
    if (!l.goal) { toast('Create a goal first'); return; }
    if (!num(l.amount)) { toast('Enter an amount'); amt.focus(); return; }
    l.amount = num(l.amount);
    mutate(db => { if (isNew) db.glog.push(l); else Object.assign(db.glog.find(x => x.id === l.id), l); }, { toast: 'Goal transaction saved' }); closeDrawer();
  };
  openDrawer({
    title: isNew ? 'Log goal transaction' : 'Edit goal transaction',
    body: h('div', { class: 'fgrid', style: { gridTemplateColumns: '1fr 1fr' } },
      field('Date', inputEl('date', l.date, v => l.date = v)), field('Amount', amt),
      field('Category', selectEl([['Savings', 'Savings'], ['Debt', 'Debt']], l.type, v => { l.type = v; drawGoal(); })), field('Sub-category', goalSel),
      field('Notes', inputEl('text', l.note, v => l.note = v), 'full')),
    footer: [!isNew && btn('Delete', 'trash', () => { mutate(db => { db.glog = db.glog.filter(x => x.id !== l.id); }, { toast: 'Entry deleted' }); closeDrawer(); }, 'danger'), h('span', { class: 'sp' }), btn('Cancel', null, closeDrawer, 'ghost'), btn('Save', 'check', save, 'pri')].filter(Boolean)
  });
  setTimeout(() => amt.focus(), 280);
}
function newBudgetDialog() {
  const last = DB.budgets.reduce((a, b) => b.start > a ? b.start : a, DB.budgets[0].start);
  const o = { start: D.addMonths(last.slice(0, 7) + '-01', 1), from: S().cur };
  openDrawer({
    title: 'New budget', sub: 'One budget per month, like duplicating the Excel tab',
    body: h('div', { class: 'fgrid', style: { gridTemplateColumns: '1fr' } },
      field('Start date', inputEl('date', o.start, v => o.start = v)),
      field('Start from', selectEl([['', 'Empty budget'], ...DB.budgets.map(b => [b.id, 'Copy categories from ' + bLabel(b)])], o.from, v => o.from = v)),
      h('p', { class: 'muted', style: { fontSize: '12px', margin: 0 } }, 'Copying keeps categories and budget amounts. Actual amounts and paid marks start at zero.')),
    footer: [h('span', { class: 'sp' }), btn('Cancel', null, closeDrawer, 'ghost'), btn('Create budget', 'plus', () => {
      if (!o.start) { toast('Pick a start date'); return; }
      const nb = blankBudget(o.start), src = DB.budgets.find(b => b.id === o.from);
      if (src) for (const k of Object.keys(SECTIONS)) nb[k] = src[k].map(r => { const c = { ...r, id: uid(), actual: 0 }; if (r.due) { c.due = D.addMonths(r.due, D.diff(nb.start, src.start) > 0 ? Math.round(D.diff(nb.start, src.start) / 30.4) : 0); c.paid = false; } return c; });
      mutate(db => { db.budgets.push(nb); db.settings.cur = nb.id; db.budgets.sort((a, b) => a.start < b.start ? -1 : 1); }, { toast: 'Budget created' }); closeDrawer(); App.go('budget');
    }, 'pri')]
  });
}

/* ================= SMALL CHART HELPERS ================= */
function pairBars(rows) {
  const max = Math.max(1, ...rows.flatMap(r => [r.b, r.a]));
  return h('div', { class: 'pairs' }, rows.map(r => h('div', { class: 'pr', style: { cursor: r.go ? 'pointer' : null }, onclick: r.go },
    h('div', { class: 'pl' }, r.label),
    h('div', { class: 'pt2' },
      h('div', { class: 'pbx' }, h('i', { class: 'bud', style: { width: r.b / max * 100 + '%' } }), h('b', null, money(r.b))),
      h('div', { class: 'pbx' }, h('i', { style: { width: r.a / max * 100 + '%', background: `linear-gradient(90deg,${r.color}66,${r.color})` } }), h('b', null, money(r.a)))))));
}
function budgetBar(a, bud, over = true) {
  const p = bud > 0 ? a / bud * 100 : (a > 0 ? 100 : 0);
  return h('div', { class: 'pbar' + (over && a > bud && bud > 0 ? ' bad' : '') }, h('i', { style: { width: clamp(p, 0, 100) + '%' } }));
}

/* ================= DASHBOARD ================= */
Views.dashboard = () => {
  const b = curBudget(), c = calc(b), today = D.today();
  const spendMode = S().spendMode, leftVal = spendMode === 'spend' ? c.left.a : c.left.b;
  const outA = c.bills.a + c.exp.a + c.sav.a + c.debt.a;
  // daily cumulative expenses for sparkline
  const days = Math.max(2, Math.min(40, D.diff(b.end, b.start) + 1)), daily = Array(days).fill(0);
  c.txs.forEach(t => { const k = clamp(D.diff(t.date, b.start), 0, days - 1); daily[k] += num(t.amount); });
  let run = 0; const cum = daily.map(v => run += v);
  const kpi = (l, v, s, o = {}) => h('div', { class: 'card kpi' + (o.hot ? ' hot' : ''), style: { cursor: o.go ? 'pointer' : null }, title: o.go ? 'Click to see details' : null, onclick: o.go },
    h('div', { class: 'l' }, l), h('div', { class: 'v', style: { color: o.vcol } }, v), h('div', { class: 's ' + (o.cls || '') }, s), o.spark && sparkline(o.spark, o.color));
  const kpis = h('div', { class: 'kpis' },
    kpi(spendMode === 'spend' ? 'Left to spend' : 'Left to budget', money(leftVal), leftVal < 0 ? 'Over budget' : leftVal === 0 ? 'Exactly on budget' : 'Available this period', { cls: leftVal < 0 ? 'down' : 'up2', vcol: leftVal < 0 ? 'var(--bad)' : '', hot: leftVal < 0, spark: cum, color: leftVal < 0 ? '#ff5d5d' : '#fc9751', go: () => App.go('expenses') }),
    kpi('Days left', c.daysLeft, `of ${c.totalDays} days`, { spark: Array.from({ length: days }, (_, i) => days - i), color: '#58a6ff' }),
    kpi('Income', money(c.inc.a), pct(c.inc.a, c.inc.b) + '% of ' + money(c.inc.b), { cls: 'up2', go: () => App.go('budget'), color: '#3ecf8e', spark: [1, 2, 2, 3, 3, 4, 5].map(v => v * (c.inc.a || 1)) }),
    kpi('Total spent', money(outA), pct(outA, c.bills.b + c.exp.b + c.sav.b + c.debt.b) + '% of budget', { go: () => App.go('budget'), color: '#fc9751', spark: cum }),
    kpi('Savings rate', pct(c.sav.a, c.inc.a) + '%', money(c.sav.a) + ' saved', { go: () => App.go('goals'), color: '#b07cff', spark: [2, 3, 3, 4, 5, 5, 6].map(v => v * (c.sav.a || 1)) }));

  // period & settings card
  const setCard = card('Budget period', 'Choose the budget and the dates it covers', h('div', { class: 'fgrid' },
    field('Budget', selectEl(DB.budgets.map(x => [x.id, bLabel(x)]), b.id, v => mutate(db => db.settings.cur = v))),
    field('Start date', inputEl('date', b.start, v => v && mutate(() => b.start = v))), field('End date', inputEl('date', b.end, v => v && mutate(() => b.end = v))),
    field('Start balance', (() => { const i = inputEl('number', b.startBal, v => mutate(() => b.startBal = num(v))); i.step = '0.01'; return i; })()),
    field('Change currency', selectEl(CURRENCIES, S().currency, v => mutate(db => db.settings.currency = v))),
    field('Your name', inputEl('text', S().name, v => mutate(db => db.settings.name = v.trim())))),
    btn('New budget', 'plus', newBudgetDialog, 'sm'), 'c12');

  // cash flow
  const cf = (sign, k, label, o) => h('tr', { style: { cursor: 'pointer' }, onclick: () => App.go('budget') }, h('td', { class: 'c', style: { color: sign === '+' ? 'var(--good)' : 'var(--muted)', fontWeight: 800 } }, sign),
    h('td', null, h('i', { class: 'dotk', style: { background: secColor(k) } }), label), h('td', { class: 'num r' }, money(o.b)), h('td', { class: 'num r' }, money(o.a)));
  const cash = card('Cash flow', 'Budget vs actual for the period', h('div', { class: 'tbl-wrap flat' }, h('table', null,
    h('thead', null, h('tr', null, h('th', null, ''), h('th', null, ''), h('th', { class: 'r' }, 'Budget'), h('th', { class: 'r' }, 'Actual'))),
    h('tbody', null,
      h('tr', null, h('td', { class: 'c', style: { color: 'var(--good)', fontWeight: 800 } }, '+'), h('td', null, 'Start balance'), h('td', { class: 'num r' }, money(c.startBal)), h('td', { class: 'num r' }, money(c.startBal))),
      cf('+', 'income', 'Income', c.inc), cf('-', 'bills', 'Bills', c.bills), cf('-', 'expenses', 'Expenses', c.exp), cf('-', 'savings', 'Savings', c.sav), cf('-', 'debt', 'Debt', c.debt),
      h('tr', { class: 'tot' }, h('td'), h('td', null, 'Left'), h('td', { class: 'num r', style: { color: c.left.b < 0 ? 'var(--bad)' : 'var(--good)' } }, money(c.left.b)), h('td', { class: 'num r', style: { color: c.left.a < 0 ? 'var(--bad)' : 'var(--good)' } }, money(c.left.a)))))),
    h('div', { class: 'seg' }, [['spend', 'Left to spend'], ['budget', 'Left to budget']].map(([k, l]) => h('button', { class: spendMode === k ? 'on' : '', onclick: () => mutate(db => db.settings.spendMode = k) }, l))), 'c5');

  const bva = card('Budget vs actual', 'Dim bar = budget · bright bar = actual', pairBars([
    { label: 'Income', b: c.inc.b, a: c.inc.a, color: secColor('income'), go: () => App.go('budget') }, { label: 'Bills', b: c.bills.b, a: c.bills.a, color: secColor('bills'), go: () => App.go('budget') },
    { label: 'Expenses', b: c.exp.b, a: c.exp.a, color: secColor('expenses'), go: () => App.go('expenses') }, { label: 'Savings', b: c.sav.b, a: c.sav.a, color: secColor('savings'), go: () => App.go('budget') },
    { label: 'Debt', b: c.debt.b, a: c.debt.a, color: secColor('debt'), go: () => App.go('budget') }]), null, 'c7');

  const brk = [['Bills', c.bills.a, 'bills'], ['Expenses', c.exp.a, 'expenses'], ['Savings', c.sav.a, 'savings'], ['Debt', c.debt.a, 'debt']].map(([label, value, k]) => ({ label, value: Math.round(value * 100) / 100, color: secColor(k), k }));
  if (c.left.a > 0) brk.push({ label: 'Left', value: Math.round(c.left.a * 100) / 100, color: '#4a5563', k: null });
  const brkCard = card('Actual breakdown', 'Where the money went', brk.some(d => d.value > 0) ? donut(brk, { center: money(outA), label: 'Spent', onSelect: d => d.k && App.go(d.k === 'expenses' ? 'expenses' : 'budget') }) : h('div', { class: 'empty' }, 'No data'), null, 'c4');

  const incCard = card('Income summary', money(c.inc.a) + ' received', b.income.length ? hbars(b.income.filter(r => r.name).map((r, k) => ({ label: r.name, value: num(r.actual), color: CHART_COLORS[k % CHART_COLORS.length] })).sort((x, y) => y.value - x.value).map(d => ({ ...d, label: d.label })), { onSelect: () => App.go('budget') }) : h('div', { class: 'empty' }, 'No data'), null, 'c4');

  const eb = b.expenses.filter(r => r.name).map((r, k) => ({ label: r.name, value: Math.round(expActual(b, r.name, c.txs) * 100) / 100, color: CHART_COLORS[k % CHART_COLORS.length] })).filter(d => d.value > 0);
  const expCard = card('Expense breakdown', money(c.exp.a) + ' spent', eb.length ? donut(eb, { center: money(c.exp.a), label: 'Expenses', onSelect: d => { UI.exp.cat = d.label; UI.exp.scope = 'period'; App.go('expenses'); } }) : h('div', { class: 'empty' }, 'No expenses logged in this period'), null, 'c4');

  const due = dueItems(b), upcoming = due.filter(i => !i.paid).concat(due.filter(i => i.paid)).slice(0, 7);
  const dueRow = i => h('div', { class: 'ti' + (i.paid ? ' done' : ''), style: { '--c': i.paid ? 'var(--good)' : i.days < 0 ? 'var(--bad)' : i.days <= 3 ? 'var(--warn)' : 'var(--accent)' } },
    checkEl(i.paid, v => mutate(() => setPaid(i.r, v))),
    h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'nm' }, i.name), h('div', { class: 'sub' }, [i.sec === 'bills' ? 'Bill' : 'Debt', D.fmt(i.due)].join(' · '))),
    h('div', { class: 'meta' }, h('b', null, money(i.amount)), i.paid ? h('span', { class: 'dl ok' }, 'paid') : h('span', { class: 'dl ' + (i.days < 0 ? 'neg' : i.days <= 3 ? 'soon' : 'ok') }, i.days < 0 ? Math.abs(i.days) + 'd late' : i.days === 0 ? 'today' : i.days + 'd')));
  const dueCard = card('Upcoming payments', 'Bills and debt payments with a due date', upcoming.length ? h('div', { class: 'tl' }, upcoming.map(dueRow)) : h('div', { class: 'empty' }, 'No payments with a due date'), btn('Planner', 'right', () => App.go('budget'), 'sm ghost'), 'c6');

  const recent = c.txs.slice().sort((x, y) => x.date < y.date ? 1 : -1).slice(0, 7);
  const recCard = card('Recent expenses', 'Latest entries in this period', recent.length ? h('div', { class: 'tl' }, recent.map(t => h('div', { class: 'ti', style: { '--c': 'var(--accent)' }, onclick: () => expenseForm(t) },
    h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'nm' }, t.note || t.cat), h('div', { class: 'sub' }, [t.cat, D.fmt(t.date)].join(' · '))), h('div', { class: 'meta' }, h('b', null, money(t.amount)))))) : h('div', { class: 'empty' }, 'No expenses logged in this period'),
    btn('Add expense', 'plus', () => expenseForm(), 'sm'), 'c6');

  return h('div', null, demoBanner(), setCard, h('div', { style: { height: '16px' } }), kpis, h('div', { class: 'grid mt' }, cash, bva, brkCard, incCard, expCard, dueCard, recCard));
};
