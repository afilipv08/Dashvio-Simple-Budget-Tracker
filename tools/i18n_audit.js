/* Paste into the browser console (or run with the browser tool) on the built app.
   Reports text/attributes that remain in English for each language. Cognates identical
   in the target language and already-localized dates/weekdays show up as false positives. */
(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  if (window.Tour && Tour.active) Tour.end(true);
  const ignore = new Set(['MF TASKFLOW', 'MF', 'JSON', 'CSV', 'SKU', 'SEO', 'Kanban', 'Gantt', 'Esc', 'MANUFACTURA FABRIKA']);
  const routes = [...document.querySelectorAll('.nav a')].map(a => a.dataset.r);   // all pages
  const res = {};
  for (const lang of ['de', 'fr', 'es', 'it', 'ro']) {
    I18N.set(lang); const missing = new Map();
    const scan = tag => {
      const wk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = wk.nextNode())) {
        if (/SCRIPT|STYLE/.test(n.parentNode.nodeName)) continue;
        const en = (n._en !== undefined ? n._en : n.nodeValue).trim();
        if (!en || !/[A-Za-z]{3,}/.test(en) || ignore.has(en)) continue;
        if (/^(false|null|undefined)$/.test(en)) missing.set('BAD:' + en, tag);             // stray falsy child bug
        if (I18N.tr(en) === en && n.nodeValue.trim() === en && !/\d/.test(en) && !/·/.test(en)) if (!missing.has(en)) missing.set(en, tag);
      }
    };
    App.render(); I18N.apply();
    for (const r of routes) { App.go(r); await w(200); I18N.apply(); scan(r); }
    // also open forms/popups of the app here, e.g.: newTask(); await w(300); I18N.apply(); scan('form'); closeDrawer();
    res[lang] = [...missing].filter(([k]) => ![...MONTHS, ...DAYN].some(x => k.includes(x))).map(([k, v]) => v + '|' + k);
  }
  I18N.set('en'); App.render(); I18N.apply();
  console.log(JSON.stringify(res, null, 1)); return res;
})();
