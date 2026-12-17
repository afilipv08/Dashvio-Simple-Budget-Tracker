'use strict';
/* ================= BUDGET PLANNER ================= */
function budgetPicker(extra) {
  const b = curBudget();
  return h('div', { class: 'tools' },
    field('Budget', selectEl(DB.budgets.map(x => [x.id, bLabel(x)]), b.id, v => mutate(db => db.settings.cur = v))),
    h('div', { class: 'fld' }, h('label', null, 'Period'), h('div', { class: 'perd' }, D.fmt(b.start) + ' – ' + D.fmt(b.end))),
    h('span', { class: 'sp' }), extra);
}
function numIn(value, onchange) { const i = inputEl('number', value === 0 ? '' : value, onchange, 'in num r', 'change'); i.step = '0.01'; i.placeholder = '0'; return i; }

Views.budget = () => {
  const b = curBudget();
  const curSym = S().currency;
  const sections = [
    { k: 'income', title: 'Income', sub: 'Money coming in', cols: ['name', 'budget', 'actual'], cls: 'c6', add: 'Add income' },
    { k: 'bills', title: 'Bills', sub: 'Tick “paid” to copy the budget into actual', cols: ['paid', 'name', 'due', 'budget', 'actual'], cls: 'c6', add: 'Add bill' },
    { k: 'expenses', title: 'Expenses', sub: 'Actual is calculated from the Expense Tracker', cols: ['name', 'budget', 'xact', 'xleft'], cls: 'c6', add: 'Add category' },
    { k: 'savings', title: 'Savings', sub: 'Money set aside', cols: ['name', 'budget', 'actual'], cls: 'c6', add: 'Add savings' },
    { k: 'debt', title: 'Debt', sub: 'Loan and card payments', cols: ['paid', 'name', 'due', 'budget', 'actual'], cls: 'c6', add: 'Add debt' }
  ];
  const summary = h('div'); const cards = {};
  const paintSummary = () => {
    const c = calc(b), lb = c.left.b, la = c.left.a;
    summary.replaceChildren(h('div', { class: 'kpis auto', style: { marginBottom: '16px' } },
      [['income', 'Income', c.inc], ['bills', 'Bills', c.bills], ['expenses', 'Expenses', c.exp], ['savings', 'Savings', c.sav], ['debt', 'Debt', c.debt]].map(([k, l, o]) =>
        h('div', { class: 'card kpi', style: { borderTop: '3px solid ' + secColor(k) } }, h('div', { class: 'l' }, l), h('div', { class: 'v', style: { fontSize: '22px' } }, money(o.a)), h('div', { class: 's' }, 'Budget ' + money(o.b)))),
      h('div', { class: 'card kpi' + (la < 0 ? ' hot' : '') }, h('div', { class: 'l' }, 'Left'), h('div', { class: 'v', style: { fontSize: '22px', color: la < 0 ? 'var(--bad)' : 'var(--good)' } }, money(la)), h('div', { class: 's' }, 'Budget ' + money(lb)))));
  };
  const build = sec => {
    const rows = b[sec.k], tbody = h('tbody'), foot = h('tfoot'), isPay = sec.cols.includes('paid');
    const th = { name: h('th', null, 'Category'), paid: h('th', { class: 'c', title: 'Paid' }, 'Paid'), due: h('th', null, 'Due'), budget: h('th', { class: 'r' }, 'Budget'), actual: h('th', { class: 'r' }, 'Actual'), xact: h('th', { class: 'r' }, 'Actual'), xleft: h('th', { class: 'r' }, 'Left') };
    const cells = new WeakMap();
    const totals = () => {
      const tb = sum(rows, 'budget');
      const cs = sec.cols.map(c => {
        if (c === 'name') return h('td', { style: { fontWeight: 800, letterSpacing: '.08em' } }, 'TOTAL');
        if (c === 'budget') return h('td', { class: 'num r' }, money(tb));
        if (c === 'actual') return h('td', { class: 'num r' }, money(sum(rows, 'actual')));
        if (c === 'xact') return h('td', { class: 'num r' }, money(rows.reduce((a, r) => a + expActual(b, r.name), 0)));
        if (c === 'xleft') { const l = tb - rows.reduce((a, r) => a + expActual(b, r.name), 0); return h('td', { class: 'num r', style: { color: l < 0 ? 'var(--bad)' : 'var(--good)' } }, money(l)); }
        return h('td');
      });
      foot.replaceChildren(h('tr', { class: 'tot' }, cs, h('td')));
    };
    const patch = r => {
      const d = cells.get(r); if (!d) return;
      if (d.xact) { const a = expActual(b, r.name), l = num(r.budget) - a; d.xact.textContent = money(a); d.xleft.textContent = money(l); d.xleft.style.color = l < 0 ? 'var(--bad)' : 'var(--good)'; d.bar.replaceWith(d.bar = budgetBar(a, num(r.budget))); }
      if (d.tr) d.tr.classList.toggle('done', !!r.paid);
    };
    const edit = (r, fn, refreshAll) => { mutate(() => fn(r), { render: false }); totals(); paintSummary(); if (refreshAll) rows.forEach(patch); else patch(r); };
    const mkRow = r => {
      const d = {}, tr = h('tr', { class: isPay && r.paid ? 'done' : '' }); d.tr = tr; cells.set(r, d);
      sec.cols.forEach(c => {
        if (c === 'paid') { const ck = checkEl(r.paid, v => { mutate(() => setPaid(r, v)); }); tr.append(h('td', { class: 'c' }, ck)); }
        else if (c === 'name') tr.append(h('td', { class: 'nm' }, inputEl('text', r.name, v => { v = v.trim(); edit(r, x => { if (sec.k === 'expenses') renameExpense(b, x.name, v); x.name = v; }, true); }, 'in')));
        else if (c === 'due') tr.append(h('td', null, inputEl('date', r.due || '', v => { r.due = v; edit(r, x => x.due = v); App.render(); })));
        else if (c === 'budget') tr.append(h('td', null, numIn(r.budget, v => edit(r, x => x.budget = num(v)))));
        else if (c === 'actual') tr.append(h('td', null, numIn(r.actual, v => edit(r, x => x.actual = num(v)))));
        else if (c === 'xact') { d.xact = h('td', { class: 'num r' }); tr.append(d.xact); }
        else if (c === 'xleft') { d.xleft = h('span', { class: 'num' }); d.bar = budgetBar(0, 0); tr.append(h('td', { class: 'r' }, d.xleft, d.bar)); }
      });
      tr.append(h('td', { class: 'c' }, h('button', { class: 'btn sm ghost danger', title: 'Remove', onclick: () => mutate(() => { b[sec.k] = b[sec.k].filter(x => x.id !== r.id); }, { toast: 'Row removed' }) }, icon('trash'))));
      patch(r); return tr;
    };
    rows.forEach(r => tbody.append(mkRow(r)));
    totals();
    const addRow = () => { const r = row('', 0); if (isPay) { r.paid = false; r.due = ''; } mutate(() => b[sec.k].push(r)); setTimeout(() => { const inp = $$('[data-sec="' + sec.k + '"] tbody tr:last-child td.nm input')[0]; inp && inp.focus(); }, 40); };
    const t = h('div', { class: 'tbl-wrap flat', 'data-keep': 'sec-' + sec.k }, h('table', { 'data-sec': sec.k }, h('thead', null, h('tr', null, sec.cols.map(c => th[c]), h('th'))), tbody, foot));
    const body = h('div', null, rows.length ? t : h('div', { class: 'empty' }, 'No categories yet. Add your first one.'), h('div', { style: { marginTop: '10px' } }, btn(sec.add, 'plus', addRow, 'sm')));
    return card(null, null, h('div', null, h('div', { class: 'sec-h' }, h('i', { class: 'dotk', style: { background: secColor(sec.k) } }), h('div', null, h('h3', null, sec.title), h('p', null, sec.sub))), body), null, sec.cls);
  };
  paintSummary();
  return h('div', null, budgetPicker(h('div', { class: 'row' }, btn('New budget', 'plus', newBudgetDialog, 'sm'), btn('Delete this budget', 'trash', () => {
    if (DB.budgets.length < 2) return toast('Keep at least one budget');
    if (ask('Delete this budget? Expenses stay in the tracker. (Undo is available)')) mutate(db => { db.budgets = db.budgets.filter(x => x.id !== b.id); db.settings.cur = db.budgets[0].id; }, { toast: 'Budget deleted' });
  }, 'sm danger'))), summary, h('div', { class: 'grid' }, sections.map(build)));
};

/* ================= EXPENSE TRACKER ================= */
Views.expenses = () => {
  const b = curBudget(), u = UI.exp, c = calc(b);
  const cats = b.expenses.map(r => r.name).filter(Boolean);
  const allCats = [...new Set([...cats, ...DB.tx.map(t => t.cat).filter(Boolean)])];
  const inView = () => {
    const q = u.q.toLowerCase().trim();
    return DB.tx.filter(t => (u.scope === 'all' || inPeriod(b, t.date)) && (!u.cat || t.cat === u.cat) && (!q || ((t.note || '') + ' ' + t.cat + ' ' + t.amount).toLowerCase().includes(q))).sort((x, y) => x.date < y.date ? 1 : x.date > y.date ? -1 : 0);
  };
  // quick add
  const qa = { date: inPeriod(b, D.today()) ? D.today() : b.start, amount: '', cat: u.cat || cats[0] || '', note: '' };
  const amt = inputEl('number', '', v => qa.amount = v, 'in', 'input'); amt.step = '0.01'; amt.placeholder = '0.00';
  const doAdd = () => {
    if (!(num(qa.amount) > 0)) { toast('Enter an amount greater than zero'); amt.focus(); return; }
    if (!qa.cat) { toast('Add an expense category in the Budget Planner first'); return; }
    mutate(db => db.tx.push({ id: uid(), date: qa.date, amount: num(qa.amount), cat: qa.cat, note: qa.note }), { toast: 'Expense added' }); UI.exp.focusAmt = true; App.render();
  };
  [amt].forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') doAdd(); }));
  const quick = card('Add expense', 'Press Enter in the amount field to add quickly', h('div', { class: 'tools', style: { marginBottom: 0 } },
    field('Date', inputEl('date', qa.date, v => qa.date = v)), field('Amount', amt),
    field('Category', cats.length ? selectEl(cats, qa.cat, v => qa.cat = v) : inputEl('text', qa.cat, v => qa.cat = v)),
    field('Notes', inputEl('text', qa.note, v => qa.note = v), 'w2'), btn('Add', 'plus', doAdd, 'pri')));

  const tbody = h('tbody'), totalEl = h('b'), host = h('div');
  const list = inView();
  const paintTotal = () => { const l = inView(); totalEl.textContent = money(l.reduce((a, t) => a + num(t.amount), 0)); };
  const mkRow = t => {
    const tr = h('tr', { class: !cats.includes(t.cat) && inPeriod(b, t.date) ? 'warnrow' : '' });
    makeDraggable(tr, t.id);
    const catSel = selectEl(allCats, t.cat, v => { mutate(() => t.cat = v, { render: false }); App.render(); }, 'sel');
    tr.append(h('td', null, inputEl('date', t.date, v => { mutate(() => t.date = v); })),
      h('td', null, (() => { const i = inputEl('number', t.amount, v => { mutate(() => t.amount = num(v), { render: false }); paintTotal(); }); i.step = '0.01'; i.className = 'in num r'; return i; })()),
      h('td', null, catSel), h('td', { class: 'nm' }, inputEl('text', t.note || '', v => mutate(() => t.note = v, { render: false }))),
      h('td', { class: 'c' }, h('button', { class: 'btn sm ghost danger', title: 'Delete', onclick: () => mutate(db => { db.tx = db.tx.filter(x => x.id !== t.id); }, { toast: 'Expense deleted' }) }, icon('trash'))));
    return tr;
  };
  list.slice(0, 300).forEach(t => tbody.append(mkRow(t)));
  paintTotal();
  const table = list.length ? h('div', { class: 'tbl-wrap', 'data-keep': 'tx' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Date'), h('th', { class: 'r' }, 'Amount'), h('th', null, 'Category'), h('th', null, 'Notes'), h('th'))), tbody)) : h('div', { class: 'card empty' }, 'No expenses match. Add one above.');

  const tools = h('div', { class: 'tools' },
    field('Search', inputEl('text', u.q, v => { u.q = v; App.render(); }, 'in', 'change'), 'w2'),
    field('Category', selectEl(allCats, u.cat, v => { u.cat = v; App.render(); }, 'sel', 'All categories')),
    h('div', { class: 'seg' }, [['period', 'Budget period'], ['all', 'All time']].map(([k, l]) => h('button', { class: u.scope === k ? 'on' : '', onclick: () => { u.scope = k; App.render(); } }, l))),
    h('span', { class: 'sp' }),
    h('div', { class: 'fld' }, h('label', null, 'Total shown'), h('div', { style: { font: '800 18px var(--head)' } }, totalEl)),
    btn('Export CSV', 'dl', () => csvDownload('expenses-' + D.today() + '.csv', [['Date', 'Amount', 'Category', 'Notes']].concat(inView().map(t => [t.date, t.amount, t.cat, t.note || '']))), 'sm'));

  // category panel (drop zones)
  const catRows = b.expenses.filter(r => r.name).map(r => {
    const a = expActual(b, r.name, c.txs), bud = num(r.budget), left = bud - a;
    const el = h('div', { class: 'cat-r' + (u.cat === r.name ? ' on' : ''), onclick: () => { u.cat = u.cat === r.name ? '' : r.name; App.render(); } },
      h('div', { class: 'row', style: { justifyContent: 'space-between', gap: '8px', flexWrap: 'nowrap' } }, h('b', { style: { fontSize: '13px' } }, r.name), h('span', { class: 'num', style: { fontSize: '12px', color: left < 0 ? 'var(--bad)' : 'var(--muted)' } }, money(a) + ' / ' + money(bud))),
      budgetBar(a, bud), h('div', { class: 'sub2', style: { color: left < 0 ? 'var(--bad)' : 'var(--dim)' } }, left < 0 ? 'Over by ' + money(-left) : money(left) + ' left'));
    makeDropZone(el, id => { const t = DB.tx.find(x => x.id === id); if (t && t.cat !== r.name) mutate(() => t.cat = r.name, { toast: 'Moved to ' + r.name }); });
    return el;
  });
  const side = h('div', { class: 'c4', style: { display: 'flex', flexDirection: 'column', gap: '16px' } },
    card('Category budgets', 'Click to filter · drop an expense row here to re-categorize', catRows.length ? h('div', { class: 'cats' }, catRows) : h('div', { class: 'empty' }, 'No expense categories yet'), null),
    c.unlisted.length ? card('Not in this budget', c.unlisted.length + ' expenses · ' + money(c.unlistedSum), h('p', { class: 'muted', style: { margin: 0, fontSize: '12.5px' } }, 'These entries use a category that is not in the Expenses list of this budget, so they are not counted in its totals.'), null) : null);
  return h('div', null, budgetPicker(), quick, h('div', { style: { height: '16px' } }), tools, h('div', { class: 'grid' }, h('div', { class: 'c8' }, table), side));
};
