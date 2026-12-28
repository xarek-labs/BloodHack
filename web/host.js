// The page around the game: draws its grid of characters, passes keys, clicks and touches in, and
// keeps its files in this browser. Nothing is sent anywhere. 2026-12-28; see LICENSE.
'use strict';
(async () => {
  const $ = id => document.getElementById(id);
  const canvas = $('screen'), pen = canvas.getContext('2d', { alpha: false }), typer = $('type'), say = $('say'), trouble = $('trouble');
  const complain = t => { trouble.textContent = t; };

  // ---- files kept in the browser ----
  // IndexedDB holds them; localStorage stands in where it is missing.
  const files = await (async () => {
    const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    try {
      const open = indexedDB.open('bloodhack', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('files');
      const db = await Promise.race([wait(open), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]);
      const store = mode => db.transaction('files', mode).objectStore('files');
      const all = async () => { const s = store('readonly'); const [k, v] = await Promise.all([wait(s.getAllKeys()), wait(s.getAll())]); return k.map((x, i) => [x, v[i]]); };
      await all();
      return { all, put: (k, v) => wait(store('readwrite').put(v, k)), drop: k => wait(store('readwrite').delete(k)) };
    } catch (_) {
      const pre = 'bloodhack/', enc = v => { let s = ''; for (let i = 0; i < v.length; i += 8192) s += String.fromCharCode(...v.subarray(i, i + 8192)); return btoa(s); };
      try {
        localStorage.setItem(pre + 'test', '1'); localStorage.removeItem(pre + 'test');
        return {
          all: async () => Object.keys(localStorage).filter(k => k.startsWith(pre)).map(k => [k.slice(pre.length), Uint8Array.from(atob(localStorage.getItem(k)), c => c.charCodeAt(0))]),
          put: async (k, v) => localStorage.setItem(pre + k, enc(v)), drop: async k => localStorage.removeItem(pre + k),
        };
      } catch (_) {
        complain('This browser will not keep files for this page, so games can not be saved here. Try another browser, or leave private browsing.');
        return { all: async () => [], put: async () => {}, drop: async () => {} };
      }
    }
  })();
  // The browser drops an unfinished write when a tab closes. So each file is first put in
  // localStorage, which is done at once, and leaves it when the real write has finished.
  const LATE = 'bloodhack-late/', b64 = v => { let s = ''; for (let i = 0; i < v.length; i += 8192) s += String.fromCharCode(...v.subarray(i, i + 8192)); return btoa(s); };
  const late = { set(k, v) { try { localStorage.setItem(LATE + k, v ? b64(v) : ''); } catch (_) { try { localStorage.removeItem(LATE + k); } catch (_) {} } }, done(k, v) { try { if (localStorage.getItem(LATE + k) === (v ? b64(v) : '')) localStorage.removeItem(LATE + k); } catch (_) {} } };
  const put = async (k, v) => { late.set(k, v); await files.put(k, v); late.done(k, v); };
  const drop = async k => { late.set(k, null); await files.drop(k); late.done(k, null); };
  const lost = e => complain('The game could not be saved: ' + (e && e.message || e) + '. Free some space for this site, or save a copy to a file from the title screen.');

  // ---- the program ----
  const packed = Uint8Array.from(atob($('wasm').textContent), c => c.charCodeAt(0));
  const code = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { instance } = await WebAssembly.instantiate(code, {});
  const x = instance.exports;
  if (x.__wasm_call_ctors) x.__wasm_call_ctors();
  const mem = (p, n) => new Uint8Array(x.memory.buffer, p, n);
  const lend = (bytes, f) => { const n = bytes.length, p = x.blood_alloc(n || 1, 16) >>> 0; mem(p, n).set(bytes); const r = f(p, n); x.blood_free(p, n || 1, 16); return r; };
  const text = new TextEncoder(), read = new TextDecoder();

  const h = x.bh_new(crypto.getRandomValues(new BigUint64Array(1))[0]);
  // The moon and the hour matter to the dungeon.
  const clock = () => { const t = new Date(); x.bh_clock(h, t.getFullYear(), t.getMonth() + 1, t.getDate(), t.getHours()); };
  clock();
  let zoom = 0;
  const kept = new Map(await files.all());
  try {
    for (const k of Object.keys(localStorage).filter(k => k.startsWith(LATE))) {
      const name = k.slice(LATE.length), v = localStorage.getItem(k);
      if (v) { const b = Uint8Array.from(atob(v), c => c.charCodeAt(0)); kept.set(name, b); put(name, b).catch(lost); } else { kept.delete(name); drop(name).catch(lost); }
    }
  } catch (_) {}
  for (const [k, v] of kept) {
    if (k === 'zoom') { zoom = v[0] - 100; continue; }
    lend(text.encode(k), (kp, kn) => lend(v, (p, n) => x.bh_give(h, kp, kn, p, n)));
  }
  x.bh_start(h);

  // ---- drawing ----
  const FACE = 'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", monospace';
  const touch = matchMedia('(pointer: coarse)').matches;
  let W = 0, H = 0, cw = 0, ch = 0, base = 0, size = 0, buf = 0, bufLen = 0, last = new Uint32Array(0), cursor = -1;
  const css = c => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  function fit() {
    const box = $('wrap').getBoundingClientRect(), st = getComputedStyle($('wrap'));
    const bw = box.width - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight), bh = box.height - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom);
    const dpr = window.devicePixelRatio || 1;
    let px = touch && bw < 700 ? 15 : Math.max(12, Math.min(22, Math.floor(bw / 67), Math.floor(bh / 34)));
    px = Math.max(8, Math.min(48, px + zoom));
    size = Math.round(px * dpr);
    pen.font = `${size}px ${FACE}`;
    cw = Math.max(4, Math.round(pen.measureText('M').width));
    ch = Math.max(8, Math.round(size * 1.24));
    W = Math.max(20, Math.min(250, Math.floor(bw * dpr / cw)));
    H = Math.max(10, Math.min(100, Math.floor(bh * dpr / ch)));
    canvas.width = W * cw; canvas.height = H * ch;
    canvas.style.width = W * cw / dpr + 'px'; canvas.style.height = H * ch / dpr + 'px';
    base = Math.round(ch * 0.5 + size * 0.34);
    last = new Uint32Array(W * H * 3).fill(0xffffffff);
    if (buf) x.blood_free(buf, bufLen, 16);
    bufLen = W * H * 12; buf = x.blood_alloc(bufLen, 16) >>> 0;
    x.bh_size(h, W, H, touch ? 1 : 0);
  }
  // Lines and blocks are drawn as shapes, so that they join up in any font.
  const ARMS = { 0x2500: 0b0011, 0x2502: 0b1100, 0x250c: 0b0101, 0x2510: 0b0110, 0x2514: 0b1001, 0x2518: 0b1010, 0x251c: 0b1101, 0x2524: 0b1110, 0x252c: 0b0111, 0x2534: 0b1011, 0x253c: 0b1111 };
  function shape(c, X, Y) {
    const a = ARMS[c], t = Math.max(1, Math.round(size / 11)), mx = X + ((cw - t) >> 1), my = Y + ((ch - t) >> 1);
    if (a) {
      if (a & 8) pen.fillRect(mx, Y, t, my - Y + t);
      if (a & 4) pen.fillRect(mx, my, t, Y + ch - my);
      if (a & 2) pen.fillRect(X, my, mx - X + t, t);
      if (a & 1) pen.fillRect(mx, my, X + cw - mx, t);
      return true;
    }
    if (c === 0x2588) { pen.fillRect(X, Y, cw, ch); return true; }
    if (c === 0x2586) { const d = Math.round(ch / 5); pen.fillRect(X, Y + d, cw, ch - 2 * d); return true; }
    if (c === 0x2581) { const d = Math.max(2, Math.round(ch / 8)); pen.fillRect(X, Y + ch - d, cw, d); return true; }
    if (c === 0x258c) { pen.fillRect(X, Y, cw >> 1, ch); return true; }
    if (c === 0x258f) { pen.fillRect(X, Y + 2, Math.max(2, t), ch - 4); return true; }
    if (c === 0x2592) { const d = Math.max(2, Math.round(cw / 4)); for (let j = 0, r = 0; j < ch; j += d, r++) for (let i = r % 2 ? d : 0; i < cw; i += 2 * d) pen.fillRect(X + i, Y + j, Math.min(d, cw - i), Math.min(d, ch - j)); return true; }
    if (c === 0xb7) { const d = Math.max(2, Math.round(size / 8)); pen.fillRect(X + ((cw - d) >> 1), Y + ((ch - d) >> 1), d, d); return true; }
    return false;
  }
  function draw() {
    const cur = x.bh_draw(h, buf, W * H * 3);
    const now = new Uint32Array(x.memory.buffer, buf, W * H * 3);
    let font = '';
    for (let i = 0; i < W * H; i++) {
      const c = now[i * 3], f = now[i * 3 + 1], b = now[i * 3 + 2];
      if (c === last[i * 3] && f === last[i * 3 + 1] && b === last[i * 3 + 2] && i !== cursor && i !== cur) continue;
      const X = (i % W) * cw, Y = Math.floor(i / W) * ch;
      pen.fillStyle = css(b); pen.fillRect(X, Y, cw, ch);
      if (c > 32) {
        pen.fillStyle = css(f);
        if (!shape(c, X, Y)) {
          const want = (f & 0x1000000 ? '700 ' : '') + `${size}px ${FACE}`;
          if (want !== font) { pen.font = font = want; pen.textAlign = 'center'; }
          pen.save(); pen.beginPath(); pen.rect(X, Y, cw, ch); pen.clip();
          pen.fillText(String.fromCodePoint(c), X + cw / 2, Y + base); pen.restore();
        }
        if (f & 0x2000000) pen.fillRect(X, Y + ch - Math.max(2, Math.round(size / 9)), cw, Math.max(1, Math.round(size / 14)));
      }
    }
    if (cur >= 0) { pen.strokeStyle = '#e8605b'; pen.lineWidth = Math.max(1, Math.round(size / 12)); pen.strokeRect((cur % W) * cw + 1, Math.floor(cur / W) * ch + 1, cw - 2, ch - 2); }
    cursor = cur;
    last.set(now);
  }

  // ---- after anything happens ----
  let idle = 0, spoken = '';
  function effects() {
    for (let n; (n = x.bh_waiting(h)) > 0;) {
      const p = x.blood_alloc(n, 16) >>> 0; x.bh_effect(h, p, n);
      const v = mem(p, n).slice(); x.blood_free(p, n, 16);
      const kind = v[0], name = read.decode(v.subarray(2, 2 + v[1])), rest = v.slice(2 + v[1]);
      if (kind === 1) put(name, rest).then(() => { if (trouble.textContent.startsWith('The game could')) complain(''); }, lost);
      else if (kind === 2) drop(name).catch(lost);
      else if (kind === 4) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rest], { type: 'application/octet-stream' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
      else if (kind === 5) pick();
      else if (kind === 6 || kind === 7) { zoom = Math.max(-10, Math.min(24, zoom + (kind === 6 ? 1 : -1))); put('zoom', new Uint8Array([zoom + 100])).catch(lost); fit(); }
    }
  }
  function settle() {
    effects(); draw();
    const p = x.blood_alloc(4096, 16) >>> 0, n = x.bh_spoken(h, p, 4096), t = read.decode(mem(p, Math.max(n, 0))); x.blood_free(p, 4096, 16);
    if (t !== spoken) { spoken = t; say.textContent = t; }
    if (touch) { if (x.bh_typing(h) === 1) { if (document.activeElement !== typer) { typer.value = ' '; typer.focus(); } } else if (document.activeElement === typer) typer.blur(); }
    clearTimeout(idle); idle = setTimeout(() => { x.bh_keep(h); effects(); }, 1200);
  }
  const guard = f => (...a) => { try { return f(...a); } catch (e) { console.error(e); complain('Something went wrong inside the game (' + e.message + '). Reload the page to go on from the last save.'); } };
  const act = guard(f => { f(); settle(); });
  function pick() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = '.sav,application/octet-stream';
    f.onchange = async () => { if (f.files[0]) { const v = new Uint8Array(await f.files[0].arrayBuffer()); act(() => lend(v, (p, n) => x.bh_bring(h, p, n))); } };
    f.click();
  }

  // ---- keys ----
  const NAMED = { Backspace: 8, Tab: 9, Enter: 13, Escape: 27, Delete: 127, ArrowLeft: 0xF001, ArrowRight: 0xF002, ArrowUp: 0xF003, ArrowDown: 0xF004, Home: 0xF005, End: 0xF006, PageUp: 0xF007, PageDown: 0xF008 };
  addEventListener('keydown', e => {
    if (e.isComposing || e.metaKey || e.target === typer && e.key.length === 1 || e.key === 'Unidentified') return;
    const mods = (e.shiftKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) | (e.altKey ? 4 : 0);
    let c = 0;
    if (/^Numpad\d$/.test(e.code)) c = 0xF010 + +e.code[6];
    else if (e.key in NAMED) c = NAMED[e.key];
    else if ((e.altKey || e.ctrlKey) && /^Key[A-Z]$/.test(e.code) && !(e.ctrlKey && e.altKey)) { c = e.code.charCodeAt(3) + (e.altKey && e.shiftKey ? 0 : 32); }
    else if (e.key.length === 1) c = e.key.codePointAt(0);
    if (!c) return;
    // The browser keeps its own reload, copy, address bar and zoom.
    if (e.ctrlKey && !e.altKey && ('rlcnjhukq'.includes(e.key.toLowerCase()) && e.key.length === 1 || '+-=0123456789'.includes(e.key) || e.shiftKey && c < 0xF000 || c === 9)) return;
    if (e.altKey && (c === 0xF001 || c === 0xF002 || c === 9)) return;
    e.preventDefault();
    act(() => x.bh_key(h, c, c >= 0xF000 || e.ctrlKey || e.altKey ? mods : 0));
  });
  // A phone's keyboard only tells what changed.
  typer.addEventListener('input', () => {
    const v = typer.value; typer.value = ' ';
    act(() => { if (v === '') x.bh_key(h, 8, 0); else for (const q of v.slice(1)) x.bh_key(h, q.codePointAt(0), 0); });
  });

  // ---- the mouse and fingers ----
  const cell = e => { const r = canvas.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)]; };
  // A tap also counts as a mouse press, which would take the keyboard away from the text box.
  canvas.addEventListener('mousedown', e => { e.preventDefault(); if (!touch || x.bh_typing(h) !== 1) canvas.focus(); });
  let from = null, held = 0, at = '';
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    from = { x: e.clientX, y: e.clientY, done: false };
    const [a, b] = cell(e);
    held = setTimeout(() => { if (from) { from.done = true; if (navigator.vibrate) navigator.vibrate(15); act(() => x.bh_click(h, a, b, 1)); } }, 450);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { const [a, b] = cell(e), k = a + ',' + b; if (k !== at) { at = k; guard(() => { x.bh_point(h, a, b); draw(); })(); } return; }
    if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 12) clearTimeout(held);
  });
  canvas.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse' || !from) return;
    clearTimeout(held); const f = from; from = null; if (f.done) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y, d = Math.hypot(dx, dy);
    if (d < 14) { const [a, b] = cell(e); act(() => x.bh_click(h, a, b, 0)); }
    else if (d > 28) { const o = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)); const V = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]][(o + 8) % 8]; act(() => x.bh_swipe(h, V[0], V[1])); }
  });
  canvas.addEventListener('pointercancel', () => { clearTimeout(held); from = null; });
  canvas.addEventListener('click', e => { if (e.pointerType === 'mouse' || e.pointerType === undefined) { const [a, b] = cell(e); act(() => x.bh_click(h, a, b, 0)); } });
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType !== 'touch' && !touch) { const [a, b] = cell(e); act(() => x.bh_click(h, a, b, 1)); } });
  let turned = 0;
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey) return; turned += e.deltaY / (e.deltaMode ? 1 : 40); const n = Math.trunc(turned); if (n) { turned -= n; act(() => x.bh_wheel(h, n)); } }, { passive: false });

  // ---- keeping up with the window ----
  const keep = guard(() => { x.bh_keep(h); effects(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); else guard(clock)(); });
  addEventListener('pagehide', keep);
  let sizing = 0;
  addEventListener('resize', () => { clearTimeout(sizing); sizing = setTimeout(guard(() => { fit(); draw(); }), 60); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (navigator.locks) {
    const note = 'BloodHack is open in another tab as well. Play in one of them only, or one will write over the saves of the other.';
    const t = setTimeout(() => complain(note), 1500);
    navigator.locks.request('bloodhack', () => { clearTimeout(t); if (trouble.textContent === note) complain(''); return new Promise(() => {}); }).catch(() => clearTimeout(t));
  }
  fit(); settle(); canvas.focus();
  window.bloodhack = { key: (c, m = 0) => act(() => x.bh_key(h, c, m)), click: (a, b, r = 0) => act(() => x.bh_click(h, a, b, r)), size: () => [W, H], text: () => { const v = new Uint32Array(x.memory.buffer, buf, W * H * 3); let s = ''; for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) s += String.fromCodePoint(v[(j * W + i) * 3]); s += '\n'; } return s; } };
})().catch(e => { document.getElementById('trouble').textContent = 'BloodHack could not start: ' + e.message + '. It needs a browser from 2023 or later.'; });
