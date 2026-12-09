/* =====================================================================
   KZ BABYBUMP1234 CLOUD — USER GUIDE ILLUSTRATIONS
   Vẽ minh họa từng loại tín hiệu bằng SVG (tự đổi màu theo Dark/Light).
   Mỗi <figure class="gfig" data-fig="..."> được vẽ từ một kịch bản bên dưới.
   ===================================================================== */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const W = 720, H = 330, PADL = 10, PADR = 96, PADT = 22, PADB = 22;

  /* ---------- dữ liệu nến ---------- */
  function rng(seed) {
    let s = seed >>> 0 || 7;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; };
  }
  // segs: [[số nến, giá đích, độ nhiễu]]
  function build(start, segs, seed, mods) {
    const r = rng(seed); let p = start; const c = [];
    segs.forEach(([n, tgt, vol]) => {
      const step = (tgt - p) / n;
      for (let i = 0; i < n; i++) {
        const o = p;
        const cl = p + step + (r() - 0.5) * vol * 2;
        c.push({ o, c: cl, h: Math.max(o, cl) + r() * vol * 0.8, l: Math.min(o, cl) - r() * vol * 0.8 });
        p = cl;
      }
    });
    Object.entries(mods || {}).forEach(([i, m]) => {
      const k = +i < 0 ? c.length + +i : +i;
      c[k] = Object.assign({}, c[k], m);
      c[k].h = Math.max(c[k].h, c[k].o, c[k].c); c[k].l = Math.min(c[k].l, c[k].o, c[k].c);
      if (c[k + 1] && m.c !== undefined) c[k + 1].o = m.c;
    });
    return c;
  }
  // trailing kiểu SuperTrend (đủ giống Super Pivot để minh họa)
  function trail(c, len, mult) {
    const line = [], dir = []; let atr = 0, up = 0, dn = 0, d = 1;
    c.forEach((b, i) => {
      const tr = i ? Math.max(b.h - b.l, Math.abs(b.h - c[i - 1].c), Math.abs(b.l - c[i - 1].c)) : b.h - b.l;
      atr = i ? (atr * (len - 1) + tr) / len : tr;
      const mid = (b.h + b.l) / 2;
      let u = mid - mult * atr, w = mid + mult * atr;
      if (i) { if (c[i - 1].c > up) u = Math.max(u, up); if (c[i - 1].c < dn) w = Math.min(w, dn); }
      if (i) { if (d === -1 && b.c > dn) d = 1; else if (d === 1 && b.c < up) d = -1; }
      up = u; dn = w;
      line.push(d === 1 ? up : dn); dir.push(d);
    });
    return { line, dir };
  }
  function ema(c, len) { const k = 2 / (len + 1); let e = c[0].c; return c.map((b) => (e = b.c * k + e * (1 - k))); }

  function analyse(sc) {
    const c = sc.candles;
    const t1 = trail(c, sc.t1 ? sc.t1[0] : 14, sc.t1 ? sc.t1[1] : 4.6);
    const t2 = trail(c, sc.t2 ? sc.t2[0] : 6, sc.t2 ? sc.t2[1] : 1.8);
    const storm = c.map((b, i) => {
      if (i < 8) return false;
      const top = Math.max(t1.line[i], t2.line[i]), bot = Math.min(t1.line[i], t2.line[i]);
      return t1.dir[i] !== t2.dir[i] || (b.c < top && b.c > bot);
    });
    const flips1 = [], flips2 = [];
    for (let i = 4; i < c.length; i++) { if (t1.dir[i] !== t1.dir[i - 1]) flips1.push(i); if (t2.dir[i] !== t2.dir[i - 1]) flips2.push(i); }
    return { c, t1, t2, storm, flips1, flips2 };
  }

  /* ---------- SVG helpers ---------- */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(parent, x, y, s, attrs) { const t = el('text', Object.assign({ x, y }, attrs), parent); t.textContent = s; return t; }
  const C = { up: 'var(--g-up)', dn: 'var(--g-dn)', tup: 'var(--g-tup)', tdn: 'var(--g-tdn)', t2up: 'var(--g-t2up, var(--g-tup))', t2dn: 'var(--g-t2dn, var(--g-tdn))', storm: 'var(--g-storm)', gold: 'var(--kz-gold)', cyan: 'var(--kz-cyan)', violet: 'var(--kz-violet)', ink: 'var(--g-ink)', mut: 'var(--kz-muted)' };

  const L = (vi, en) => (document.documentElement.lang === 'en' ? en : vi);
  function render(fig, sc) {
    fig.querySelectorAll('svg,figcaption').forEach((x) => x.remove());
    const d = analyse(sc);
    const c = d.c, n = c.length;
    const marks = typeof sc.marks === 'function' ? sc.marks(d) : sc.marks || [];
    // phạm vi giá
    let lo = Infinity, hi = -Infinity;
    const take = (v) => { if (v !== undefined && v !== null && isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
    c.forEach((b) => { take(b.h); take(b.l); });
    if (sc.lines !== false) for (let i = 6; i < n; i++) { take(d.t1.line[i]); if (sc.t2Show !== false) take(d.t2.line[i]); }
    marks.forEach((m) => { ['entry', 'sl', 'tp1', 'tp2', 'top', 'bot', 'y'].forEach((k) => take(m[k])); });
    const pad = (hi - lo) * 0.12; lo -= pad * 1.3; hi += pad * 2.1;
    const cw = (W - PADL - PADR) / n;
    const X = (i) => PADL + cw * (i + 0.5);
    const Y = (v) => PADT + (hi - v) / (hi - lo) * (H - PADT - PADB);

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': sc.title || '' });
    el('rect', { x: 0, y: 0, width: W, height: H, rx: 14, class: 'g-bg' }, svg);
    for (let g = 1; g < 6; g++) el('line', { x1: PADL, x2: W - PADR + 40, y1: PADT + g * (H - PADT - PADB) / 6, y2: PADT + g * (H - PADT - PADB) / 6, class: 'g-grid' }, svg);

    const lay = { bg: el('g', {}, svg), cloud: el('g', {}, svg), zone: el('g', {}, svg), plan: el('g', {}, svg), lines: el('g', {}, svg), candles: el('g', {}, svg), marks: el('g', {}, svg) };

    // nền vùng bão + nền Entry
    if (sc.storm !== false) {
      let s0 = -1;
      for (let i = 0; i <= n; i++) {
        const on = i < n && d.storm[i];
        if (on && s0 < 0) s0 = i;
        if (!on && s0 >= 0) {
          el('rect', { x: X(s0) - cw / 2, y: PADT - 8, width: (i - s0) * cw, height: H - PADT - PADB + 16, class: 'g-storm-bg' }, lay.bg);
          if (i - s0 >= 3 && sc.noTradeLbl !== false) badge(lay.marks, X(s0) + 4, PADT + 4, '⛈ NO TRADE', 'gray', 'start');
          s0 = -1;
        }
      }
    }
    marks.filter((m) => m.t === 'bg').forEach((m) => el('rect', { x: X(m.i) - cw * 0.7, y: PADT - 8, width: cw * 1.4, height: H - PADT - PADB + 16, fill: m.dir > 0 ? C.up : C.dn, opacity: 0.13 }, lay.bg));

    // mây Kumo giữa T-SL1 và T-SL2
    if (sc.lines !== false && sc.cloud !== false) {
      for (let i = 7; i < n; i++) {
        const a1 = d.t1.line[i - 1], b1 = d.t1.line[i], a2 = d.t2.line[i - 1], b2 = d.t2.line[i];
        if (d.t1.dir[i] !== d.t1.dir[i - 1] || d.t2.dir[i] !== d.t2.dir[i - 1]) continue;
        const col = d.storm[i] ? C.storm : d.t1.dir[i] > 0 ? C.tup : C.tdn;
        el('polygon', { points: `${X(i - 1)},${Y(a1)} ${X(i)},${Y(b1)} ${X(i)},${Y(b2)} ${X(i - 1)},${Y(a2)}`, fill: col, opacity: d.storm[i] ? 0.3 : 0.17 }, lay.cloud);
      }
    }
    // đường trailing
    if (sc.lines !== false) {
      const seg = (arr, dir, cls, from) => {
        let path = '';
        for (let i = from; i < n; i++) {
          const brk = i === from || dir[i] !== dir[i - 1];
          path += (brk ? 'M' : 'L') + X(i).toFixed(1) + ',' + Y(arr[i]).toFixed(1);
          if (i + 1 < n && dir[i + 1] === dir[i]) path += 'L' + X(i + 1).toFixed(1) + ',' + Y(arr[i]).toFixed(1);
        }
        return path;
      };
      const draw = (tr, cls) => {
        for (const s of [1, -1]) {
          const m = tr.dir.map((v) => v === s);
          let p = '';
          for (let i = 6; i < n; i++) {
            if (!m[i]) continue;
            const start = i === 6 || !m[i - 1];
            p += (start ? 'M' : 'L') + X(i).toFixed(1) + ',' + Y(tr.line[i]).toFixed(1);
            if (i + 1 < n && m[i + 1]) p += 'L' + X(i + 1).toFixed(1) + ',' + Y(tr.line[i]).toFixed(1);
          }
          if (p) el('path', { d: p, class: cls, stroke: cls === 't2' ? (s > 0 ? C.t2up : C.t2dn) : s > 0 ? C.tup : C.tdn }, lay.lines);
        }
      };
      if (sc.t2Show !== false) draw(d.t2, 't2');
      draw(d.t1, 't1');
      seg;
    }
    // EMA (cho SUNNY)
    if (sc.ema) {
      const e = ema(c, sc.ema[0]);
      el('path', { d: e.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(''), class: 'g-ema' }, lay.lines);
      txt(lay.lines, X(9), Y(e[9]) + 16, sc.ema[1], { class: 'g-small', fill: C.gold, 'text-anchor': 'middle' });
    }
    // nến
    const entryBars = new Set(); // BabyBump: nến tín hiệu giữ màu gốc, chỉ tô nền dọc
    c.forEach((b, i) => {
      const up = b.c >= b.o, x = X(i), ent = entryBars.has(i), dim = !ent && sc.dim !== false && d.storm[i] && sc.storm !== false;
      const col = ent ? 'var(--g-entry)' : up ? C.up : C.dn;
      const gg = el('g', { opacity: dim ? 0.55 : 1 }, lay.candles);
      el('line', { x1: x, x2: x, y1: Y(b.h), y2: Y(b.l), stroke: col, 'stroke-width': 1.2 }, gg);
      const y1 = Y(Math.max(b.o, b.c)), y2 = Y(Math.min(b.o, b.c));
      el('rect', { x: x - cw * 0.32, y: y1, width: cw * 0.64, height: Math.max(1.2, y2 - y1), fill: col, rx: 1 }, gg);
    });

    // nhãn giá trailing
    if (sc.lines !== false && sc.tags !== false) {
      const i = n - 1;
      priceTag(lay.marks, W - PADR + 6, Y(d.t1.line[i]), sc.t1Name || 'T-SL', d.t1.dir[i] > 0 ? C.tup : C.tdn);
      if (sc.t2Show !== false) priceTag(lay.marks, W - PADR + 6, Y(d.t2.line[i]), 'T-SL2', d.t2.dir[i] > 0 ? C.t2up : C.t2dn, true);
    }

    // các đánh dấu
    const notes = [];
    marks.forEach((m) => {
      if (m.i !== undefined && (m.i < 0 || m.i >= n)) return;
      if (m.end !== undefined) m.end = Math.min(m.end, n - 8);
      if (m.i1 !== undefined) m.i1 = Math.min(m.i1, n - 1);
      if (m.t === 'label') {
        const b = c[m.i], up = m.side !== 'dn';
        const y = up ? Y(b.l) + 8 : Y(b.h) - 8;
        sigLabel(lay.marks, X(m.i), y, m.text, m.kind || (up ? 'buy' : 'sell'), up);
      } else if (m.t === 'block') {
        const b = c[m.i], up = m.side !== 'dn';
        blockMark(lay.marks, X(m.i), up ? Y(b.l) + 10 : Y(b.h) - 10, up);
      } else if (m.t === 'x') {
        crossMark(lay.marks, X(m.i), Y(m.y !== undefined ? m.y : c[m.i].c), m.kind || 'win');
      } else if (m.t === 'tag') {
        badge(lay.marks, X(m.i), Y(m.y), m.text, m.kind || 'win', 'middle');
      } else if (m.t === 'plan') {
        plan(lay.plan, X(m.i) - cw / 2, X(m.end) + cw / 2, Y, m, lay.marks);
      } else if (m.t === 'zone') {
        el('rect', { x: X(m.i0) - cw / 2, y: Y(m.top), width: X(m.i1) - X(m.i0) + cw, height: Math.max(2, Y(m.bot) - Y(m.top)), fill: m.color || C.violet, opacity: 0.16, stroke: m.color || C.violet, 'stroke-opacity': 0.55, rx: 3 }, lay.zone);
        if (m.text) txt(lay.zone, X(m.i0) + 2 - cw / 2, Y(m.top) - 4, m.text, { class: 'g-small', fill: m.color || C.violet });
      } else if (m.t === 'hline') {
        el('line', { x1: X(m.i0), x2: X(m.i1), y1: Y(m.y), y2: Y(m.y), stroke: m.color || C.gold, 'stroke-dasharray': '5 4', 'stroke-width': 1.4 }, lay.plan);
        if (m.text) txt(lay.plan, X(m.i1) + 4, Y(m.y) + 4, m.text, { class: 'g-small', fill: m.color || C.gold });
      } else if (m.t === 'ring') {
        el('circle', { cx: X(m.i), cy: Y(m.y), r: m.r || 11, fill: 'none', stroke: m.color || C.gold, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }, lay.marks);
      } else if (m.t === 'note') {
        notes.push(m);
        const x = X(m.i), y = Y(m.y);
        el('circle', { cx: x, cy: y, r: 9, class: 'g-note' }, lay.marks);
        txt(lay.marks, x, y + 3.6, String(m.n), { class: 'g-note-t', 'text-anchor': 'middle' });
      } else if (m.t === 'text') {
        txt(lay.marks, X(m.i), Y(m.y), m.text, { class: 'g-small', fill: m.color || C.mut, 'text-anchor': m.anchor || 'middle' });
      }
    });

    fig.innerHTML = '';
    const box = document.createElement('div'); box.className = 'gfig-svg'; box.appendChild(svg); fig.appendChild(box);
    if (sc.caption) { const cap = document.createElement('figcaption'); cap.innerHTML = sc.caption; fig.appendChild(cap); }
  }

  function priceTag(g, x, y, s, col, dotted) {
    el('rect', { x, y: y - 9, width: 52, height: 18, rx: 4, fill: col, opacity: dotted ? 0.55 : 0.95 }, g);
    txt(g, x + 26, y + 4, s, { class: 'g-tag-t', 'text-anchor': 'middle' });
  }
  function badge(g, x, y, s, kind, anchor) {
    const w = s.length * 6.4 + 14;
    const x0 = anchor === 'start' ? x : x - w / 2;
    el('rect', { x: x0, y: y - 9, width: w, height: 18, rx: 5, class: 'g-badge g-' + kind }, g);
    txt(g, x0 + w / 2, y + 4, s, { class: 'g-badge-t', 'text-anchor': 'middle' });
  }
  function sigLabel(g, x, y, lines, kind, up) {
    const arr = Array.isArray(lines) ? lines : [lines];
    const w = Math.max(...arr.map((s) => s.length)) * 6.6 + 16, h = arr.length * 14 + 8;
    const top = up ? y + 7 : y - 7 - h;
    el('path', { d: up ? `M${x},${y} L${x - 6},${y + 7} L${x + 6},${y + 7} Z` : `M${x},${y} L${x - 6},${y - 7} L${x + 6},${y - 7} Z`, class: 'g-lbl g-arrow g-' + kind }, g);
    el('rect', { x: x - w / 2, y: top, width: w, height: h, rx: 5, class: 'g-lbl g-' + kind }, g);
    arr.forEach((s, k) => txt(g, x, top + 15 + k * 14, s, { class: 'g-lbl-t g-t-' + kind, 'text-anchor': 'middle' }));
  }
  function blockMark(g, x, y, up) {
    const top = up ? y + 4 : y - 22;
    el('rect', { x: x - 10, y: top, width: 20, height: 18, rx: 4, class: 'g-badge g-gray' }, g);
    txt(g, x, top + 13, '⛔', { 'text-anchor': 'middle', 'font-size': 11 });
  }
  function crossMark(g, x, y, kind) {
    const col = kind === 'loss' ? C.dn : kind === 'be' ? C.storm : C.up;
    el('path', { d: `M${x - 7},${y - 7}L${x + 7},${y + 7}M${x + 7},${y - 7}L${x - 7},${y + 7}`, stroke: col, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
  }
  function plan(g, x0, x1, Y, m, gm) {
    const zone = (a, b, col, op) => el('rect', { x: x0, y: Math.min(Y(a), Y(b)), width: x1 - x0, height: Math.abs(Y(a) - Y(b)), fill: col, opacity: op }, g);
    zone(m.entry, m.sl, C.dn, 0.12);
    zone(m.entry, m.tp2, C.up, 0.09);
    const ln = (v, col, s) => {
      el('line', { x1: x0, x2: x1, y1: Y(v), y2: Y(v), stroke: col, 'stroke-dasharray': '6 4', 'stroke-width': 1.3, opacity: 0.95 }, g);
      txt(gm, x1 + 5, Y(v) + 4, s, { class: 'g-small', fill: col });
    };
    ln(m.sl, C.dn, 'SL');
    ln(m.entry, C.ink, 'Entry');
    ln(m.tp1, C.up, m.l1 || '1R · TP1 60%');
    ln(m.tp2, C.up, m.l2 || '2R');
  }

  /* ---------- kịch bản minh họa ---------- */  const S = {};
  // nến đầu tiên từ `from` mà trời quang theo hướng dir (2 đường cùng chiều, giá ngoài mây)
  const clear = (d, from, dir) => { for (let i = Math.max(from, 8); i < d.c.length; i++) if (!d.storm[i] && d.t1.dir[i] === dir && d.t2.dir[i] === dir) return i; return -1; };
  const lastFlip = (arr, dir, from) => { for (let i = from || 0; i < arr.length; i++) if (arr[i] === dir && arr[i - 1] !== dir && i > 4) return i; return -1; };
  const nextFlip2 = (d, from, dir) => d.flips2.find((i) => i > from && d.t2.dir[i] === dir) || -1;
  const planAt = (d, e, len, dir) => { const b = d.c[e], sl = d.t1.line[e], r = (b.c - sl) * dir; return { t: 'plan', i: e, end: e + len, entry: b.c, sl, tp1: b.c + dir * r, tp2: b.c + 2 * dir * r }; };
  // nhãn BabyBump: BUY → Setup trên, Score dưới · SELL → Score trên, Setup dưới
  const lb = (i, setup, score, dir) => ({ t: 'label', i, side: dir > 0 ? 'up' : 'dn', kind: dir > 0 ? 'buy' : 'sell', text: dir > 0 ? [setup, String(score)] : [String(score), setup] });

  const DATA_TREND = () => build(100, [[12, 96, 0.9], [14, 104, 1.0], [5, 101.6, 0.8], [10, 108, 0.9], [5, 105.6, 0.8], [12, 112, 0.9]], 101);

  // 1) Giải phẫu biểu đồ
  S.anatomy = {
    candles: build(100, [[16, 92, 1.2], [14, 94, 1.3], [26, 112, 1.1], [10, 109, 1.0], [14, 118, 1.0]], 11),
    marks: (d) => {
      const f = clear(d, lastFlip(d.t1.dir, 1, 20), 1);
      const s2 = d.storm.findIndex((v, i) => i > f + 6 && v && !d.storm[i - 1]);
      const b2 = clear(d, s2 + 2, 1);
      return [
        { t: 'bg', i: f, dir: 1 }, lb(f, 'BUY', 82, 1), planAt(d, f, 12, 1),
        { t: 'block', i: f - 7, side: 'dn' },
        s2 > 0 ? { t: 'x', i: s2, y: d.c[s2].c, kind: 'win' } : null,
        b2 > 0 ? lb(b2, 'B2·3', 74, 1) : null,
        b2 > 0 ? { t: 'bg', i: b2, dir: 1 } : null,
        { t: 'note', n: 1, i: f + 10, y: d.t1.line[f + 10] - 1.4 },
        { t: 'note', n: 2, i: f + 17, y: d.t2.line[f + 17] + 1.8 },
        { t: 'note', n: 3, i: f + 13, y: (d.t1.line[f + 13] + d.t2.line[f + 13]) / 2 },
        { t: 'note', n: 4, i: f - 11, y: Math.max(...d.c.slice(f - 14, f).map((x) => x.h)) + 1.6 },
      ].filter(Boolean);
    },
  };

  // 2) Vào vùng bão ⛈ · thoát vùng bão ☀
  S.storm = {
    candles: build(100, [[18, 112, 1.0], [26, 110, 1.5], [18, 123, 1.0]], 21),
    marks: (d) => {
      let sIn = -1, sOut = -1;
      for (let i = 12; i < d.c.length; i++) { if (sIn < 0 && d.storm[i] && !d.storm[i - 1]) sIn = i; if (sIn > 0 && !d.storm[i] && d.storm[i - 1]) { sOut = i; break; } }
      const out = [];
      if (sIn > 0) out.push({ t: 'label', i: sIn, side: 'dn', text: [L('⛈ VÀO BÃO', '⛈ STORM IN')], kind: 'gray' }, { t: 'block', i: sIn + 5, side: 'up' }, { t: 'block', i: sIn + 12, side: 'dn' });
      if (sOut > 0) { out.push({ t: 'tag', i: sOut, y: d.c[sOut].h + 2.6, text: L('☀ THOÁT BÃO', '☀ STORM OUT'), kind: 'gold' }); const e = clear(d, sOut, 1); if (e > 0) out.push(lb(e, 'BUY', 77, 1), { t: 'bg', i: e, dir: 1 }); }
      return out;
    },
  };

  // 3) Tín hiệu bị chặn ⛔
  S.blocked = {
    t1: [14, 6.5],
    candles: build(100, [[16, 110, 0.9], [22, 108, 1.4], [10, 116, 0.9]], 131),
    marks: (d) => {
      const out = []; let last = -9;
      for (let i = 12; i < d.c.length - 4; i++) if (d.storm[i] && i - last >= 6) { out.push({ t: 'block', i, side: out.length % 2 ? 'dn' : 'up' }); last = i; }
      const ok = clear(d, 40, 1); if (ok > 0) out.push(lb(ok, 'B1·3', 75, 1), { t: 'bg', i: ok, dir: 1 });
      return out;
    },
  };

  // 4) Loại 2 · Đồng thuận - Nhồi lệnh
  S.type2 = {
    candles: DATA_TREND(),
    marks: (d) => {
      const f = lastFlip(d.t1.dir, 1, 8);
      const a = clear(d, f + 1, 1), s1 = nextFlip2(d, a + 2, -1);
      const b = clear(d, (s1 > 0 ? s1 : 30) + 1, 1), s2 = nextFlip2(d, b + 2, -1);
      const c = clear(d, (s2 > 0 ? s2 : 44) + 1, 1);
      return [
        lb(a, 'B1', 68, 1), { t: 'bg', i: a, dir: 1 },
        s1 > 0 ? { t: 'x', i: s1, y: d.c[s1].c, kind: 'win' } : null,
        lb(b, 'B2·3', 71, 1), { t: 'bg', i: b, dir: 1 },
        s2 > 0 ? { t: 'x', i: s2, y: d.c[s2].c, kind: 'win' } : null,
        lb(c, 'BUY', 79, 1), { t: 'bg', i: c, dir: 1 },
      ].filter(Boolean);
    },
  };
  // 5) Loại 1 · Single signal (cùng dữ liệu, ít tín hiệu hơn)
  S.type1 = {
    candles: DATA_TREND(),
    marks: (d) => {
      const a = clear(d, lastFlip(d.t1.dir, 1, 8) + 1, 1);
      return [lb(a, 'B1·2', 70, 1), { t: 'bg', i: a, dir: 1 }, { t: 'text', i: 40, y: Math.max(...d.c.map((x) => x.h)) + 1.6, text: L('các nhịp hồi sau: không báo lại', 'later pullbacks: no repeat signal'), color: 'var(--kz-muted)' }];
    },
  };

  // 6) Chiều SELL
  S.sell = {
    candles: build(110, [[12, 114, 0.9], [14, 106, 1.0], [5, 108.4, 0.8], [10, 102, 0.9], [5, 104.4, 0.8], [12, 98, 0.9]], 141),
    marks: (d) => {
      const f = lastFlip(d.t1.dir, -1, 8);
      const a = clear(d, f + 1, -1), s1 = nextFlip2(d, a + 2, 1);
      const b = clear(d, (s1 > 0 ? s1 : 30) + 1, -1);
      const out = [];
      if (a > 0) out.push(lb(a, 'S1', 66, -1), { t: 'bg', i: a, dir: -1 });
      if (s1 > 0) out.push({ t: 'x', i: s1, y: d.c[s1].c, kind: 'win' });
      if (b > 0) out.push(lb(b, 'SELL', 78, -1), { t: 'bg', i: b, dir: -1 });
      return out;
    },
  };

  // 7) Hai đường Stop · cùng một lệnh
  const DATA_2STOP = () => build(100, [[10, 97, 0.8], [10, 103, 0.8], [5, 106.6, 0.6], [5, 103.2, 0.6], [16, 114, 0.8]], 151);
  const twoStop = (mode) => ({
    t1: [14, 6.5],
    candles: DATA_2STOP(),
    marks: (d) => {
      const e = clear(d, 12, 1), p = planAt(d, e, 30, 1); p.l2 = '2R';
      let t1 = -1; for (let i = e + 1; i < d.c.length; i++) if (d.c[i].h >= p.tp1) { t1 = i; break; }
      const x = nextFlip2(d, Math.max(t1, e) + 1, -1);
      const out = [{ t: 'bg', i: e, dir: 1 }, lb(e, 'BUY', 76, 1), p];
      if (t1 > 0) out.push({ t: 'tag', i: t1, y: p.tp1 + (p.tp1 - p.entry) * 0.45, text: L('TP1 · chốt 60%', 'TP1 · take 60%'), kind: 'win' });
      if (mode === 'guard' && x > 0) {
        const R = 0.6 + 0.4 * (d.c[x].c - p.entry) / (p.entry - p.sl);
        out.push({ t: 'x', i: x, y: d.c[x].c, kind: 'win' }, { t: 'text', i: x, y: d.c[x].l - (p.entry - p.sl) * 0.45, text: '✕ T-SL2 · +' + R.toFixed(2) + 'R', color: 'var(--g-up)' });
      }
      if (mode === 'trail') {
        const n = d.c.length - 2;
        out.push({ t: 'ring', i: x > 0 ? x : 30, y: d.c[x > 0 ? x : 30].c, r: 11 }, { t: 'text', i: x > 0 ? x : 30, y: d.c[x > 0 ? x : 30].l - (p.entry - p.sl) * 0.45, text: L('nhịp hồi: vẫn giữ', 'pullback: still holding'), color: 'var(--kz-gold)' });
        out.push({ t: 'tag', i: n - 3, y: d.c[n].h + (p.entry - p.sl) * 0.5, text: L('40% còn lại theo T-SL', 'remaining 40% on T-SL'), kind: 'win' });
      }
      return out;
    },
  });
  S.stopGuard = twoStop('guard');
  S.stopTrail = twoStop('trail');

  // 8) Lệnh sai hướng: T-SL2 cắt sớm
  S.cutEarly = {
    candles: build(100, [[14, 98, 0.8], [8, 103, 0.8], [3, 103.8, 0.6], [6, 100.6, 0.7], [8, 99.4, 0.9]], 121),
    marks: (d) => {
      const e = clear(d, 18, 1), p = planAt(d, e, 14, 1); p.l2 = '2R';
      const x = nextFlip2(d, e, -1);
      const R = x > 0 ? (d.c[x].c - p.entry) / (p.entry - p.sl) : 0;
      const out = [{ t: 'bg', i: e, dir: 1 }, lb(e, 'B2', 72, 1), p];
      if (x > 0) out.push({ t: 'x', i: x, y: d.c[x].c, kind: 'loss' }, { t: 'text', i: x, y: d.c[x].h + (p.entry - p.sl) * 0.45, text: '✕ T-SL2 · ' + R.toFixed(2) + 'R', color: 'var(--g-dn)' });
      return out;
    },
  };

  // 9) Exit policy BabyBump: TP1 60% + hòa vốn + trailing T-SL
  S.exitBB = {
    t1: [14, 6.5],
    candles: build(100, [[12, 97, 0.8], [8, 101, 0.8], [7, 104.4, 0.7], [5, 103.6, 0.6], [12, 109.6, 0.8], [8, 105.6, 0.8]], 111),
    marks: (d) => {
      const e = clear(d, 14, 1), p = planAt(d, e, 26, 1), r = p.tp1 - p.entry; p.l2 = '2R';
      let t1 = -1; for (let i = e + 1; i < d.c.length; i++) if (d.c[i].h >= p.tp1) { t1 = i; break; }
      const x = nextFlip2(d, Math.max(t1, e) + 1, -1);
      const out = [{ t: 'bg', i: e, dir: 1 }, lb(e, 'BUY', 77, 1), p];
      if (t1 > 0) out.push({ t: 'tag', i: t1, y: p.tp1 + r * 0.45, text: L('TP1 · chốt 60%', 'TP1 · take 60%'), kind: 'win' }, { t: 'hline', i0: t1, i1: x > 0 ? x : t1 + 8, y: p.entry + r * 0.04, text: L('SL → hòa vốn', 'SL → breakeven'), color: 'var(--kz-gold)' });
      if (x > 0) out.push({ t: 'x', i: x, y: d.c[x].c, kind: 'win' });
      return out;
    },
  };

  /* ---------- vẽ khi cuộn tới ---------- */
  const figs = [...document.querySelectorAll('.gfig[data-fig]')];
  const draw = (f) => { const sc = S[f.dataset.fig]; if (sc && !f.dataset.done) { render(f, Object.assign({ caption: (document.documentElement.lang === 'en' && f.dataset.captionEn) || f.dataset.caption }, sc)); f.dataset.done = '1'; } };
  document.addEventListener('kz:lang', () => figs.forEach((f) => { if (f.dataset.done) { delete f.dataset.done; draw(f); } }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { draw(e.target); io.unobserve(e.target); } }), { rootMargin: '400px' });
    figs.forEach((f) => io.observe(f));
  } else figs.forEach(draw);

  /* ---------- Video YouTube (bấm mới tải) ---------- */
  document.querySelectorAll('.vid[data-yt]').forEach((v) => {
    const id = v.dataset.yt.trim();
    if (!id) { v.classList.add('soon'); return; }
    v.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
    v.addEventListener('click', () => {
      v.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="${v.dataset.title || 'Video'}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      v.classList.add('playing');
    }, { once: true });
  });

  /* ---------- Mục lục: đánh dấu mục đang xem ---------- */
  const toc = [...document.querySelectorAll('.guide-toc a[href^="#"], .toc a[href^="#"]')];
  const secs = toc.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (secs.length && 'IntersectionObserver' in window) {
    const io2 = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) toc.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-30% 0px -60% 0px' });
    secs.forEach((s) => io2.observe(s));
  }

  /* ---------- Copy JSON mẫu ---------- */
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.copy);
    if (t && navigator.clipboard) navigator.clipboard.writeText(t.textContent.trim()).then(() => { const o = b.textContent; b.textContent = L('✓ Đã sao chép', '✓ Copied'); setTimeout(() => (b.textContent = o), 2000); });
  }));
})();
