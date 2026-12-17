(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  try { localStorage.setItem(TOUR_KEY, 'done'); } catch (e) {}
  if (window.Tour && Tour.active) Tour.end(true);
  
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,\/]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; } return null; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const bgOf = el => { let bg = { r: 255, g: 255, b: 255 }, stack = []; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none' && !/^linear-gradient\(rgba?\([^)]*\)[^)]*\)$/.test(cs.backgroundImage)) {} const c = parse(cs.backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= .98) break; } } for (const c of stack.reverse()) bg = { r: bg.r * (1 - c.a) + c.r * c.a, g: bg.g * (1 - c.a) + c.g * c.a, b: bg.b * (1 - c.a) + c.b * c.a }; return bg; };
  const res = {};
  for (const th of ['dashivo', 'cream', 'midnight']) {
    Theme.set(th); const bad = new Map();
    for (const r of Object.keys(Views)) {
      App.go(r); await w(160);
      const wk = document.createTreeWalker($('#view'), NodeFilter.SHOW_TEXT); let n;
      while ((n = wk.nextNode())) {
        const t = n.nodeValue.trim(); if (t.length < 2) continue; const el = n.parentElement; if (!el.getClientRects().length) continue;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
        const fg = parse(cs.color); if (!fg) continue; const bg = bgOf(el);
        const a = fg.a; const f2 = { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a) };
        const L1 = lum(f2) + .05, L2 = lum(bg) + .05, cr = Math.max(L1, L2) / Math.min(L1, L2);
        const big = parseFloat(cs.fontSize) >= 18 || (parseFloat(cs.fontSize) >= 14 && +cs.fontWeight >= 700);
        if (cr > 1.3 && cr < (big ? 2.4 : 3)) { const k = r + '|' + t.slice(0, 28) + '|' + cr.toFixed(1); if (!bad.has(k)) bad.set(k, el.className); }
      }
    }
    res[th] = [...bad].slice(0, 25).map(([k, c]) => k + ' .' + String(c).slice(0, 30)); res[th + '_n'] = bad.size;
  }
  Theme.set('dashivo'); App.go('dashboard');
  return JSON.stringify(res, null, 1);
})()
