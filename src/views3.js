'use strict';
/* ================= GOAL TRACKER ================= */
Views.goals = () => {
  const GT = {
    savings: { type: 'Savings', color: '#b07cff', title: 'Savings goals', sub: 'Save toward each target', k: ['Goals achieved', 'Total goals', 'Total start', 'Total saved', 'Left to save'], saved: 'Saved', left: 'Left to save', add: 'Add savings goal', nm: 'Savings' },
    debt: { type: 'Debt', color: '#ff6b9d', title: 'Debt goals', sub: 'Pay each debt down to zero', k: ['Debts cleared', 'Total debt', 'Total start', 'Total paid', 'Left to pay'], saved: 'Paid', left: 'Left to pay', add: 'Add debt', nm: 'Debt' }
  };
  const section = key => {
    const g = GT[key], list = DB.goals[key], st = list.map(x => goalStats(x, key));
    const tot = { goal: st.reduce((a, s) => a + s.goal, 0), start: st.reduce((a, s) => a + s.start, 0), saved: st.reduce((a, s) => a + s.saved, 0), left: st.reduce((a, s) => a + s.left, 0) };
    const ach = st.filter(s => s.achieved).length, withGoal = st.filter(s => s.goal > 0).length;
    const kp = (l, v, col) => h('div', { class: 'card kpi', style: { borderTop: '3px solid ' + g.color } }, h('div', { class: 'l' }, l), h('div', { class: 'v', style: { fontSize: '22px', color: col } }, v));
    const kpis = h('div', { class: 'kpis auto', style: { marginBottom: '16px' } },
      kp(g.k[0], ach + ' / ' + withGoal), kp(g.k[1], money(tot.goal)), kp(g.k[2], money(tot.start)), kp(g.k[3], money(tot.saved)), kp(g.k[4], money(tot.left)));
    const goalCard = (x, i) => {
      const s = st[i], out = h('div', { class: 'gstats' });
      const paint = () => { const z = goalStats(x, key); out.replaceChildren(
        h('div', null, h('span', null, g.saved), h('b', null, money(z.saved + z.start))), h('div', null, h('span', null, g.left), h('b', null, money(z.left))), h('div', null, h('span', null, 'Goal'), h('b', null, money(z.goal)))); };
      paint();
      const ringBox = h('div', null, ring(s.pct, g.color, Math.round(s.pct) + '%'));
      const repaint = () => { const z = goalStats(x, key); ringBox.replaceChildren(ring(z.pct, g.color, Math.round(z.pct) + '%')); paint(); };
      return h('div', { class: 'card gcard c4', style: { borderTop: '3px solid ' + g.color } },
        h('div', { class: 'row', style: { flexWrap: 'nowrap' } }, inputEl('text', x.name, v => mutate(() => x.name = v.trim() || x.name), 'in gname'),
          s.achieved && badge('Achieved', 'var(--good)'),
          h('button', { class: 'btn sm ghost danger', title: 'Remove', onclick: () => { if (ask('Remove this goal and its log entries?')) mutate(db => { db.goals[key] = db.goals[key].filter(y => y.id !== x.id); db.glog = db.glog.filter(l => l.goal !== x.id); }, { toast: 'Goal removed' }); } }, icon('trash'))),
        h('div', { class: 'row', style: { gap: '18px', margin: '14px 0', flexWrap: 'nowrap' } }, ringBox, out),
        h('div', { class: 'fgrid', style: { gridTemplateColumns: '1fr 1fr' } },
          field('Goal amount', (() => { const i = numIn(x.goal, v => { mutate(() => x.goal = num(v), { render: false }); repaint(); kpiUpdate(); }); return i; })()),
          field('Start amount', (() => { const i = numIn(x.start, v => { mutate(() => x.start = num(v), { render: false }); repaint(); kpiUpdate(); }); return i; })())),
        h('div', { style: { marginTop: '12px' } }, btn('Log transaction', 'plus', () => goalLogForm(null, { type: g.type, goal: x.id }), 'sm')));
    };
    const kpiUpdate = () => App.render();
    return h('div', { style: { marginBottom: '24px' } }, h('div', { class: 'sec-h' }, h('i', { class: 'dotk', style: { background: g.color } }), h('div', null, h('h3', null, g.title), h('p', null, g.sub)), h('span', { class: 'sp' }),
      btn(g.add, 'plus', () => mutate(db => db.goals[key].push({ id: uid(), name: g.nm + ' ' + (db.goals[key].length + 1), goal: 0, start: 0 }))), ),
      kpis, list.length ? h('div', { class: 'grid' }, list.map(goalCard)) : h('div', { class: 'card empty' }, 'No goals yet.'));
  };
  // log
  const u = UI.glog;
  const logs = DB.glog.filter(l => !u.type || l.type === u.type).sort((a, b) => a.date < b.date ? 1 : -1);
  const tbody = h('tbody');
  logs.slice(0, 300).forEach(l => {
    const goals = l.type === 'Savings' ? DB.goals.savings : DB.goals.debt;
    tbody.append(h('tr', null,
      h('td', null, inputEl('date', l.date, v => mutate(() => l.date = v))),
      h('td', null, selectEl([['Savings', 'Savings'], ['Debt', 'Debt']], l.type, v => mutate(() => { l.type = v; const arr = v === 'Savings' ? DB.goals.savings : DB.goals.debt; l.goal = (arr[0] || {}).id || ''; }))),
      h('td', null, selectEl(goals.map(x => [x.id, x.name]), l.goal, v => mutate(() => l.goal = v))),
      h('td', null, (() => { const i = numIn(l.amount, v => mutate(() => l.amount = num(v))); return i; })()),
      h('td', { class: 'nm' }, inputEl('text', l.note || '', v => mutate(() => l.note = v, { render: false }))),
      h('td', { class: 'c' }, h('button', { class: 'btn sm ghost danger', title: 'Delete', onclick: () => mutate(db => { db.glog = db.glog.filter(x => x.id !== l.id); }, { toast: 'Entry deleted' }) }, icon('trash')))));
  });
  const logCard = card('Log', 'One shared log for savings and debt · use the sub-category to pick the goal', h('div', null,
    h('div', { class: 'tools' }, h('div', { class: 'seg' }, [['', 'All'], ['Savings', 'Savings'], ['Debt', 'Debt']].map(([k, l]) => h('button', { class: u.type === k ? 'on' : '', onclick: () => { u.type = k; App.render(); } }, l))), h('span', { class: 'sp' }),
      btn('Export CSV', 'dl', () => csvDownload('goal-log-' + D.today() + '.csv', [['Date', 'Category', 'Sub-category', 'Amount', 'Notes']].concat(logs.map(l => [l.date, l.type, goalName(l.goal), l.amount, l.note || '']))), 'sm'), btn('Log transaction', 'plus', () => goalLogForm(), 'pri sm')),
    logs.length ? h('div', { class: 'tbl-wrap', 'data-keep': 'glog' }, h('table', null, h('thead', null, h('tr', null, h('th', null, 'Date'), h('th', null, 'Category'), h('th', null, 'Sub-category'), h('th', { class: 'r' }, 'Amount'), h('th', null, 'Notes'), h('th'))), tbody)) : h('div', { class: 'empty' }, 'No transactions logged yet')));
  return h('div', null, demoBanner(), section('savings'), section('debt'), logCard);
};

/* ================= SETUP ================= */
Views.setup = () => {
  const general = card('General', 'Currency and name are shown across the whole app', h('div', { class: 'fgrid', style: { gridTemplateColumns: '1fr 1fr' } },
    field('Change currency', selectEl(CURRENCIES, S().currency, v => mutate(db => db.settings.currency = v))), field('Your name', inputEl('text', S().name, v => mutate(db => db.settings.name = v.trim())))));
  const blist = h('div', { class: 'list-ed' }, DB.budgets.map(b => h('div', { class: 'li', style: { flexWrap: 'wrap' } },
    inputEl('text', b.name, v => mutate(() => b.name = v.trim()), 'in'), inputEl('date', b.start, v => v && mutate(() => b.start = v)), inputEl('date', b.end, v => v && mutate(() => b.end = v)),
    btn('', 'copy', () => { const nb = newBudgetFrom(b); mutate(db => { db.budgets.push(nb); db.settings.cur = nb.id; }, { toast: 'Budget duplicated to next month' }); }, 'sm ghost'),
    h('button', { class: 'btn sm ghost danger', title: 'Remove', onclick: () => { if (DB.budgets.length < 2) return toast('Keep at least one budget'); if (ask('Delete this budget? Expenses stay in the tracker. (Undo is available)')) mutate(db => { db.budgets = db.budgets.filter(x => x.id !== b.id); db.settings.cur = db.budgets[0].id; }); } }, icon('trash')))),
    h('div', null, btn('New budget', 'plus', newBudgetDialog, 'sm')));
  blist.querySelectorAll('input.in').forEach((i, k) => { if (k % 3 === 0) i.placeholder = 'Name (optional)'; });
  const budgets = card('Budgets', 'Leave the name empty to use the month. The copy button duplicates a budget to the next month.', blist);
  const file = h('input', { type: 'file', accept: '.json', style: { display: 'none' }, onchange: e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const o = JSON.parse(t); if (!o.settings || !o.budgets || !o.budgets.length) throw 0; replaceDB(o); toast('Backup imported'); } catch { toast('That file is not a valid budget backup'); } }); } });
  const data = h('div', { class: 'row' },
    btn('Export backup (JSON)', 'dl', () => Users.exportData()),
    btn('Import backup', 'upload', () => file.click()), file,
    btn('Load demo data', 'grid', () => { if (ask('Replace everything with demo data?')) replaceDB(demoData()); }),
    btn('Reset everything', 'undo', () => { if (ask('Delete ALL budgets, expenses and goals and start empty? (Undo is available)')) replaceDB(emptyData()); }, 'danger'));
  return h('div', { class: 'grid' }, h('div', { class: 'c6' }, general), h('div', { class: 'c6' }, card('Data & backup', 'Everything is stored locally in your browser. Export a backup regularly.', data)), h('div', { class: 'c12' }, budgets));
};

/* ================= GUIDE ================= */
Views.guide = () => {
  const g = (t, ...li) => card(null, null, h('div', { class: 'guide' }, h('h4', null, t), h('ul', null, li.map(x => h('li', null, x)))), null, 'c4');
  return h('div', null,
    h('div', { class: 'banner' }, h('span', { style: { color: 'var(--accent)' } }, icon('book', 22)), h('div', { style: { flex: 1, minWidth: '220px' } }, h('b', null, 'Welcome to Dashivo Simple Budget. '), h('span', { class: 'muted' }, 'Everything saves automatically in your browser. Set the period, fill the planner, log expenses and watch the dashboard update.')), btn('Start interactive tour', 'help', () => Tour.start(), 'sm')),
    h('div', { class: 'grid' },
      g('1 · Set the period', 'On the Dashboard choose the budget dates, start balance, currency and your name.', 'Create one budget per month with “New budget”. Copy the categories from the previous month to save time.'),
      g('2 · Plan the month', 'Budget Planner has Income, Bills, Expenses, Savings and Debt, exactly like the Excel sheet.', 'Enter a budget amount for each category. For income, bills, savings and debt also enter the actual amount.', 'Tick “paid” on a bill or debt to copy its budget into actual.'),
      g('3 · Track expenses', 'Expense Tracker: add each purchase with date, amount and category.', 'Actual spending per expense category is calculated from the log for the budget period.', 'Drag an expense onto a category to re-categorize it.'),
      g('4 · Read the dashboard', 'Left to spend uses actual amounts. Switch to Left to budget to see the plan.', 'Days left counts down to the end date of the period.', 'Click any tile, chart segment or bar to jump to the matching page.'),
      g('5 · Reach your goals', 'Goal Tracker has five savings goals and five debts to start with. Add more if you need them.', 'Set the goal and start amount, then log each deposit or payment. Saved, left and the progress rings update automatically.'),
      g('Shortcuts', h('span', null, h('kbd', null, '⌘/Ctrl'), ' + ', h('kbd', null, 'K'), '  search & jump'), h('span', null, h('kbd', null, 'N'), '  new expense'), h('span', null, h('kbd', null, '⌘/Ctrl'), ' + ', h('kbd', null, 'Z'), '  undo last change'), h('span', null, h('kbd', null, 'Esc'), '  close panels'))));
};

/* ================= APP SHELL ================= */
const TITLES = {
  dashboard: ['Dashboard', 'Your money at a glance'], budget: ['Budget Planner', 'Income, bills, expenses, savings and debt'], expenses: ['Expense Tracker', 'Log every purchase'],
  goals: ['Goal Tracker', 'Savings and debt goals'], setup: ['Setup', 'Currency, budgets and data'], guide: ['Guide', 'Get started in five minutes']
};
const App = {
  cur: null,
  route() { if (this.cur && Views[this.cur]) return this.cur; const r = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('?')[0]; return Views[r] ? r : 'dashboard'; },
  go(r) { if (!Views[r]) return; this.cur = r; try { history.replaceState(null, '', '#/' + r); } catch (e) { } $('#side').classList.remove('on'); this.render(); },
  render() {
    const r = this.route(), view = $('#view'), y = scrollY;
    const keep = {}; $$('[data-keep]', view).forEach(e => keep[e.dataset.keep] = [e.scrollLeft, e.scrollTop]);
    let node; try { node = Views[r](); } catch (err) { console.error(err); node = h('div', { class: 'card empty' }, 'Something went wrong rendering this page: ' + err.message); }
    view.replaceChildren(node); $$('[data-keep]', view).forEach(e => { const k = keep[e.dataset.keep]; if (k && this._lastRoute === r) { e.scrollLeft = k[0]; e.scrollTop = k[1]; } });
    if (this._lastRoute === r) scrollTo(0, y); else scrollTo(0, 0);
    this._lastRoute = r; const t = TITLES[r];
    $('.ttl h1').textContent = t[0]; $('.ttl p').textContent = t[1]; document.title = tr(t[0]) + ' · Dashivo Simple Budget';
    $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.r === r)); this.updateNav();
    if (r === 'expenses' && UI.exp.focusAmt) { UI.exp.focusAmt = false; const i = $('#view .tools input[type=number]'); i && i.focus(); }
  },
  alerts() {
    const b = curBudget(), c = calc(b), due = dueItems(b).filter(i => !i.paid);
    return { late: due.filter(i => i.days < 0), soon: due.filter(i => i.days >= 0 && i.days <= 7), over: b.expenses.filter(r => r.name && num(r.budget) > 0 && expActual(b, r.name, c.txs) > num(r.budget)) };
  },
  updateNav() {
    const a = this.alerts();
    $$('.nav .cnt').forEach(c => { const r = c.dataset.r; const v = r === 'budget' ? a.late.length : r === 'expenses' ? a.over.length : r === 'dashboard' ? null : null; c.textContent = v ?? ''; c.style.display = v ? '' : 'none'; c.classList.toggle('hot', false); c.title = r === 'budget' ? 'Overdue payments' : r === 'expenses' ? 'Categories over budget' : ''; });
    const bd = $('#bellDot'); if (bd) { const n = a.late.length + a.soon.length + a.over.length; bd.textContent = n; bd.style.display = n ? '' : 'none'; }
  },
  boot() {
    loadDB(); I18N.init(); Theme.init();
    const groups = []; NAV.forEach(n => { let g = groups.find(x => x[0] === n[3]); if (!g) groups.push(g = [n[3], []]); g[1].push(n); });
    $('#side').append(h('div', { class: 'brand' }, h('div', { class: 'brand-logo' }, brandImg()), h('div', { class: 'brand-app' }, 'SIMPLE BUDGET')),
      h('nav', { class: 'nav' }, groups.map(([g, ns]) => [h('div', { class: 'nav-g' }, g), ns.map(n => h('a', { href: '#/' + n[0], 'data-r': n[0], onclick: e => { e.preventDefault(); App.go(n[0]); }, html: svgIcon(n[2]) + '<span>' + n[1] + '</span>' }, h('span', { class: 'cnt', 'data-r': n[0] })))])),
      h('div', { class: 'side-foot' }, 'DASHIVO', h('br'), 'DRIVE PROGRESS · v1.0'));
    const pop = h('div', { class: 'pop', id: 'bellPop' }), langPop = h('div', { class: 'pop', id: 'langPop', style: { width: '280px' } }), themePop = h('div', { class: 'pop', id: 'themePop', style: { width: '320px' } });
    $('#top').append(h('button', { class: 'ico-btn burger', title: 'Show / hide menu', onclick: toggleSide, html: svgIcon('menu') }), h('div', { class: 'ttl' }, h('h1'), h('p')), userSwitcher(),
      h('div', { class: 'search', onclick: openPalette }, icon('search', 16), 'Search or jump to…', h('kbd', null, '⌘K')),
      h('div', { style: { position: 'relative' } }, h('button', { class: 'ico-btn theme-btn', id: 'themeBtn', title: 'Design', onclick: e => { e.stopPropagation(); pop.classList.remove('on'); langPop.classList.remove('on'); themeMenu(themePop); }, html: svgIcon('palette') }), themePop),
      h('div', { style: { position: 'relative' } }, h('button', { class: 'ico-btn lang-btn', id: 'langBtn', title: 'Language', onclick: e => { e.stopPropagation(); pop.classList.remove('on'); themePop.classList.remove('on'); langMenu(langPop); } }), langPop),
      h('button', { class: 'ico-btn', title: 'Take the interactive tour', onclick: () => Tour.start(), html: svgIcon('help') }),
      h('button', { class: 'ico-btn', title: 'Undo (Ctrl/⌘+Z)', onclick: undo, html: svgIcon('undo') }),
      h('div', { style: { position: 'relative' } }, h('button', { class: 'ico-btn', title: 'Reminders', onclick: e => { e.stopPropagation(); langPop.classList.remove('on'); themePop.classList.remove('on'); this.bell(pop); }, html: svgIcon('bell') + '<span class="dot" id="bellDot"></span>' }), pop),
      btn('New expense', 'plus', () => expenseForm(), 'pri hide-s'));
    addEventListener('hashchange', () => { this.cur = null; $('#side').classList.remove('on'); this.render(); });
    addEventListener('click', e => { if (!e.target.closest('#bellPop')) pop.classList.remove('on'); if (!e.target.closest('#langPop') && !e.target.closest('#langBtn')) langPop.classList.remove('on'); if (!e.target.closest('#themePop') && !e.target.closest('#themeBtn')) themePop.classList.remove('on'); if (!e.target.closest('#side') && !e.target.closest('.burger')) $('#side').classList.remove('on'); });
    $('#back').addEventListener('click', () => { closeDrawer(); closePalette(); });
    addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
      else if (e.key === 'Escape') { closeDrawer(); closePalette(); pop.classList.remove('on'); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(); }
      else if (e.key.toLowerCase() === 'n' && !typing && !e.metaKey && !e.ctrlKey && !$('#drawer').classList.contains('on')) { e.preventDefault(); expenseForm(); }
    });
    langBtnUpdate(); this.render(); I18N.apply(); I18N.observe(); Tour.maybeStart();
  },
  bell(pop) {
    const a = this.alerts(), b = curBudget();
    const dueRow = i => h('div', { class: 'ti', style: { '--c': i.days < 0 ? 'var(--bad)' : 'var(--warn)' }, onclick: () => { pop.classList.remove('on'); App.go('budget'); } },
      h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { class: 'nm' }, i.name), h('div', { class: 'sub' }, [i.sec === 'bills' ? 'Bill' : 'Debt', D.fmt(i.due)].join(' · '))),
      h('div', { class: 'meta' }, h('b', null, money(i.amount)), h('span', { class: 'dl ' + (i.days < 0 ? 'neg' : 'soon') }, i.days < 0 ? Math.abs(i.days) + 'd late' : i.days === 0 ? 'today' : i.days + 'd')));
    pop.replaceChildren(...[h('div', { class: 'up', style: { marginBottom: '8px' } }, 'Overdue payments · ' + a.late.length), listOrEmpty(a.late.slice(0, 5), dueRow, 'No overdue payments'),
      h('div', { class: 'up', style: { margin: '14px 0 8px' } }, 'Due in the next 7 days · ' + a.soon.length), listOrEmpty(a.soon.slice(0, 5), dueRow, 'Nothing due soon'),
      h('div', { class: 'up', style: { margin: '14px 0 8px' } }, 'Over budget · ' + a.over.length),
      listOrEmpty(a.over.slice(0, 5), r => h('div', { class: 'ti', style: { '--c': 'var(--bad)' }, onclick: () => { UI.exp.cat = r.name; pop.classList.remove('on'); App.go('expenses'); } }, h('div', { class: 'nm' }, r.name), h('div', { class: 'meta' }, h('b', { style: { color: 'var(--bad)' } }, money(expActual(b, r.name) - num(r.budget)))), ), 'All categories are within budget')]);
    pop.classList.toggle('on');
  }
};
function listOrEmpty(list, make, msg = 'Nothing here') { return list.length ? h('div', { class: 'tl' }, list.map(make)) : h('div', { class: 'empty', style: { padding: '14px' } }, msg); }
