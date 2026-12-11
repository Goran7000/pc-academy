// Excel: a working spreadsheet with formulas, AutoSum, formatting, copy/paste, fill handle,
// a simple column chart and the File menu (Save, Open, Print).
import { bus, fs, devices, clipboard } from '../os/core.js';
import { registerApp } from '../os/wm.js';
import { showMenu } from '../os/ui.js';
import { docHelper, doPrint } from './docflow.js';
import { esc, h, dragTrack } from '../util.js';
import { ICONS } from '../icons.js';

const COLS = 20, ROWS = 50;
export const colName = c => String.fromCharCode(65 + c);
export const addr = (c, r) => colName(c) + (r + 1);
export function parseAddr(a) {
  const m = /^\$?([A-Z])\$?(\d+)$/i.exec(a);
  return m ? { c: m[1].toUpperCase().charCodeAt(0) - 65, r: +m[2] - 1 } : null;
}

/* ---------------- Formula engine ---------------- */
function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    let m;
    const rest = s.slice(i);
    if ((m = /^\$?[A-Z]\$?\d+(:\$?[A-Z]\$?\d+)?/i.exec(rest))) { out.push({ t: m[1] ? 'range' : 'ref', v: m[0].toUpperCase().replace(/\$/g, '') }); i += m[0].length; continue; }
    if ((m = /^\d+(\.\d+)?%?/.exec(rest))) { const pct = m[0].endsWith('%'); out.push({ t: 'num', v: parseFloat(m[0]) / (pct ? 100 : 1) }); i += m[0].length; continue; }
    if ((m = /^[A-Z]+(?=\()/i.exec(rest))) { out.push({ t: 'fn', v: m[0].toUpperCase() }); i += m[0].length; continue; }
    if ((m = /^"([^"]*)"/.exec(rest))) { out.push({ t: 'str', v: m[1] }); i += m[0].length; continue; }
    if ((m = /^(<=|>=|<>|[-+*/^&=<>(),:])/.exec(rest))) { out.push({ t: 'op', v: m[0] }); i += m[0].length; continue; }
    if ((m = /^[A-Z_]+/i.exec(rest))) { out.push({ t: 'name', v: m[0].toUpperCase() }); i += m[0].length; continue; }
    throw { err: '#NAME?' };
  }
  return out;
}

const ERR = e => ({ err: e });
const isErr = v => v && typeof v === 'object' && v.err;
const num = v => {
  if (isErr(v)) throw v;
  if (typeof v === 'number') return v;
  if (v === '' || v == null) return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const n = parseFloat(String(v).replace(/[$,]/g, ''));
  if (isNaN(n)) throw ERR('#VALUE!');
  return n;
};

function evaluate(src, get) {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p], next = () => toks[p++];
  const expect = v => { const t = next(); if (!t || t.v !== v) throw ERR('#NAME?'); };
  const rangeVals = r => {
    const [a, b] = r.split(':').map(parseAddr);
    const out = [];
    for (let rr = Math.min(a.r, b.r); rr <= Math.max(a.r, b.r); rr++) for (let cc = Math.min(a.c, b.c); cc <= Math.max(a.c, b.c); cc++) out.push(get(addr(cc, rr)));
    return out;
  };
  const FN = {
    SUM: a => a.flat().filter(v => typeof v === 'number').reduce((s, v) => s + v, 0),
    AVERAGE: a => { const n = a.flat().filter(v => typeof v === 'number'); if (!n.length) throw ERR('#DIV/0!'); return n.reduce((s, v) => s + v, 0) / n.length; },
    MIN: a => { const n = a.flat().filter(v => typeof v === 'number'); return n.length ? Math.min(...n) : 0; },
    MAX: a => { const n = a.flat().filter(v => typeof v === 'number'); return n.length ? Math.max(...n) : 0; },
    COUNT: a => a.flat().filter(v => typeof v === 'number').length,
    COUNTA: a => a.flat().filter(v => v !== '' && v != null).length,
    PRODUCT: a => a.flat().filter(v => typeof v === 'number').reduce((s, v) => s * v, 1),
    ROUND: a => { const f = 10 ** num(a[1] ?? 0); return Math.round(num(a[0]) * f) / f; },
    ABS: a => Math.abs(num(a[0])),
    IF: a => (a[0] && a[0] !== 0 ? a[1] ?? true : a[2] ?? false),
  };
  function primary() {
    const t = next();
    if (!t) throw ERR('#NAME?');
    if (t.t === 'num') return t.v;
    if (t.t === 'str') return t.v;
    if (t.t === 'ref') { const v = get(t.v); if (isErr(v)) throw v; return v === '' ? 0 : v; }
    if (t.t === 'range') throw ERR('#VALUE!');
    if (t.t === 'name') { if (t.v === 'TRUE') return true; if (t.v === 'FALSE') return false; throw ERR('#NAME?'); }
    if (t.t === 'fn') {
      expect('(');
      const args = [];
      if (peek()?.v !== ')') {
        do {
          if (peek()?.t === 'range') { const vals = rangeVals(next().v); vals.forEach(v => { if (isErr(v)) throw v; }); args.push(vals); }
          else args.push(compare());
        } while (peek()?.v === ',' && next());
      }
      expect(')');
      const f = FN[t.v];
      if (!f) throw ERR('#NAME?');
      return f(args);
    }
    if (t.v === '(') { const v = compare(); expect(')'); return v; }
    if (t.v === '-') return -num(power());
    if (t.v === '+') return num(power());
    throw ERR('#NAME?');
  }
  function power() { let v = primary(); while (peek()?.v === '^') { next(); v = num(v) ** num(primary()); } return v; }
  function mul() {
    let v = power();
    while (peek() && (peek().v === '*' || peek().v === '/')) {
      const o = next().v, r = num(power());
      if (o === '/' && r === 0) throw ERR('#DIV/0!');
      v = o === '*' ? num(v) * r : num(v) / r;
    }
    return v;
  }
  function add() { let v = mul(); while (peek() && (peek().v === '+' || peek().v === '-')) { const o = next().v; const r = num(mul()); v = o === '+' ? num(v) + r : num(v) - r; } return v; }
  function concat() { let v = add(); while (peek()?.v === '&') { next(); v = String(v) + String(add()); } return v; }
  function compare() {
    let v = concat();
    while (peek() && ['=', '<', '>', '<=', '>=', '<>'].includes(peek().v)) {
      const o = next().v, r = concat();
      v = { '=': v == r, '<': v < r, '>': v > r, '<=': v <= r, '>=': v >= r, '<>': v != r }[o];
    }
    return v;
  }
  const v = compare();
  if (p < toks.length) throw ERR('#NAME?');
  return v;
}

// Move relative references when a formula is copied (A1 -> A2 when pasted one row down).
export function shiftFormula(raw, dc, dr) {
  if (!raw || raw[0] !== '=') return raw;
  return raw.replace(/("[^"]*")|(\$?)([A-Z])(\$?)(\d+)(?![A-Z(])/gi, (m, str, d1, col, d2, row) => {
    if (str) return str;
    let c = col.toUpperCase().charCodeAt(0) - 65, r = +row - 1;
    if (!d1) c += dc;
    if (!d2) r += dr;
    if (c < 0 || r < 0) return '#REF!';
    return `${d1}${colName(c)}${d2}${r + 1}`;
  });
}

export function formatValue(v, f = {}) {
  if (isErr(v)) return v.err;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v !== 'number') return v ?? '';
  if (f.num === 'currency') return (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (f.num === 'percent') return (v * 100).toLocaleString('en-US', { maximumFractionDigits: f.dec ?? 0 }) + '%';
  if (f.num === 'number') return v.toLocaleString('en-US', { minimumFractionDigits: f.dec ?? 2, maximumFractionDigits: f.dec ?? 2 });
  const s = Math.abs(v) >= 1e11 ? v.toExponential(4) : String(+v.toPrecision(11));
  return s;
}

export class Sheet {
  constructor(data) {
    this.cells = { ...(data?.cells || {}) };
    this.fmt = JSON.parse(JSON.stringify(data?.fmt || {}));
    this.colW = { ...(data?.colW || {}) };
    this.charts = JSON.parse(JSON.stringify(data?.charts || []));
  }
  raw(a) { return this.cells[a] ?? ''; }
  value(a, stack = new Set()) {
    const raw = this.raw(a);
    if (raw === '') return '';
    if (raw[0] === '=') {
      if (stack.has(a)) return ERR('#REF!');
      stack.add(a);
      try { const v = evaluate(raw.slice(1), x => this.value(x, stack)); stack.delete(a); return v; }
      catch (e) { stack.delete(a); return isErr(e) ? e : ERR('#NAME?'); }
    }
    const t = raw.trim();
    if (/^-?\$?[\d,]*\.?\d+%?$/.test(t) && /\d/.test(t)) {
      let n = parseFloat(t.replace(/[$,%]/g, ''));
      if (t.endsWith('%')) n /= 100;
      return n;
    }
    return raw;
  }
  display(a) { return formatValue(this.value(a), this.fmt[a]); }
  data() { return { cells: { ...this.cells }, fmt: JSON.parse(JSON.stringify(this.fmt)), colW: { ...this.colW }, charts: JSON.parse(JSON.stringify(this.charts)) }; }
  used() {
    let mc = 0, mr = 0;
    for (const a of Object.keys(this.cells)) if (this.cells[a] !== '') { const p = parseAddr(a); mc = Math.max(mc, p.c); mr = Math.max(mr, p.r); }
    return { cols: mc + 1, rows: mr + 1 };
  }
}

let bookCount = 0;
export function resetExcel() { bookCount = 0; }

registerApp('excel', {
  title: 'Excel', icon: 'excel', width: 1000, height: 640, titleClass: 'office excel', keywords: 'excel spreadsheet budget numbers',
  create(win, opts) {
    win.el.dataset.app = 'excel';
    const untitled = `Book${++bookCount}`;
    let sheet = new Sheet();
    let act = { c: 0, r: 0 }, anchor = { c: 0, r: 0 }, editing = null, tab = 'home';
    const undoStack = [], redoStack = [];

    win.body.innerHTML = `
      <div class="of-ribbon">
        <div class="of-tabs"><span class="of-file">File</span><span class="of-tab sel" data-tab="home">Home</span><span class="of-tab" data-tab="insert">Insert</span>
          <span class="of-qat"><button data-cmd="save" title="Save (Ctrl+S)">💾</button><button data-cmd="undo" title="Undo (Ctrl+Z)">↶</button><button data-cmd="redo" title="Redo (Ctrl+Y)">↷</button></span></div>
        <div class="of-body"></div>
      </div>
      <div class="xl-fbar"><div class="xl-name"></div><span class="xl-fx">fx</span><input class="xl-formula" spellcheck="false" autocorrect="off" autocapitalize="off"></div>
      <div class="xl-wrap"><table class="xl-grid"><thead><tr><th class="xl-corner"></th>${Array.from({ length: COLS }, (_, c) => `<th class="xl-ch" data-c="${c}">${colName(c)}<i class="xl-cw" data-c="${c}"></i></th>`).join('')}</tr></thead>
        <tbody>${Array.from({ length: ROWS }, (_, r) => `<tr><th class="xl-rh" data-r="${r}">${r + 1}</th>${Array.from({ length: COLS }, (_, c) => `<td data-c="${c}" data-r="${r}"></td>`).join('')}</tr>`).join('')}</tbody></table>
        <div class="xl-sel"><i class="xl-fill" title="Fill handle"></i></div><div class="xl-charts"></div></div>
      <div class="xl-tabs"><span class="xl-sheet sel">Sheet1</span><span class="xl-plus">⊕</span><span class="xl-agg"></span></div>
      <div class="backstage hidden"></div>`;
    const $ = s => win.body.querySelector(s);
    const grid = $('.xl-grid'), wrap = $('.xl-wrap'), fbar = $('.xl-formula'), selBox = $('.xl-sel');
    const td = (c, r) => grid.tBodies[0].rows[r]?.cells[c + 1];

    const doc = win.doc = docHelper(win, {
      app: 'excel', appTitle: 'Excel', ext: 'xlsx', typeLabel: 'Excel Workbook (*.xlsx)', untitled, titleStyle: 'office',
      getContent: () => sheet.data(),
      setContent: c => { sheet = new Sheet(c); applyColW(); renderAll(); },
    });
    win.excel = {
      get value() { return a => sheet.value(a.toUpperCase()); },
      raw: a => sheet.raw(a.toUpperCase()),
      fmt: a => sheet.fmt[a.toUpperCase()] || {},
      display: a => sheet.display(a.toUpperCase()),
      sheet: () => sheet,
      selection: () => selRange(),
      colWidth: c => sheet.colW[c] || 80,
    };

    const snapshot = () => { undoStack.push(JSON.stringify(sheet.data())); if (undoStack.length > 60) undoStack.shift(); redoStack.length = 0; };
    const changed = (what = 'edit') => { doc.setDirty(true); renderAll(); bus.emit('excel:change', { what, win: win.id }); };

    function selRange() {
      return { c1: Math.min(act.c, anchor.c), r1: Math.min(act.r, anchor.r), c2: Math.max(act.c, anchor.c), r2: Math.max(act.r, anchor.r) };
    }
    const eachSel = fn => { const s = selRange(); for (let r = s.r1; r <= s.r2; r++) for (let c = s.c1; c <= s.c2; c++) fn(addr(c, r), c, r); };
    const rangeLabel = s => s.c1 === s.c2 && s.r1 === s.r2 ? addr(s.c1, s.r1) : `${addr(s.c1, s.r1)}:${addr(s.c2, s.r2)}`;

    function renderCell(c, r) {
      const a = addr(c, r), cell = td(c, r);
      if (!cell) return;
      const v = sheet.value(a), f = sheet.fmt[a] || {};
      cell.textContent = formatValue(v, f);
      cell.className = (typeof v === 'number' ? 'num' : '') + (isErr(v) ? ' err' : '');
      cell.style.fontWeight = f.b ? '700' : '';
      cell.style.fontStyle = f.i ? 'italic' : '';
      cell.style.textDecoration = f.u ? 'underline' : '';
      cell.style.background = f.fill || '';
      cell.style.color = f.color || '';
      cell.style.textAlign = f.align || '';
    }
    function renderAll() {
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) renderCell(c, r);
      renderSel();
      renderCharts();
    }
    function applyColW() {
      grid.querySelectorAll('.xl-ch').forEach(th => { th.style.width = (sheet.colW[th.dataset.c] || 80) + 'px'; th.style.minWidth = th.style.width; th.style.maxWidth = th.style.width; });
    }
    function renderSel() {
      const s = selRange();
      const a = td(s.c1, s.r1), b = td(s.c2, s.r2);
      if (!a || !b) return;
      const wr = wrap.getBoundingClientRect();
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      Object.assign(selBox.style, { left: ra.left - wr.left + wrap.scrollLeft - 1 + 'px', top: ra.top - wr.top + wrap.scrollTop - 1 + 'px', width: rb.right - ra.left + 1 + 'px', height: rb.bottom - ra.top + 1 + 'px' });
      grid.querySelectorAll('.xl-ch,.xl-rh').forEach(x => x.classList.remove('hl'));
      for (let c = s.c1; c <= s.c2; c++) grid.querySelector(`.xl-ch[data-c="${c}"]`).classList.add('hl');
      for (let r = s.r1; r <= s.r2; r++) grid.querySelector(`.xl-rh[data-r="${r}"]`).classList.add('hl');
      grid.querySelectorAll('td.in-sel').forEach(x => x.classList.remove('in-sel'));
      if (s.c1 !== s.c2 || s.r1 !== s.r2) eachSel((x, c, r) => td(c, r).classList.add('in-sel'));
      td(act.c, act.r)?.classList.remove('in-sel');
      $('.xl-name').textContent = addr(act.c, act.r);
      if (!editing) fbar.value = sheet.raw(addr(act.c, act.r));
      // Status bar: Average / Count / Sum like real Excel
      const nums = [];
      let cnt = 0;
      eachSel(x => { const v = sheet.value(x); if (v !== '') cnt++; if (typeof v === 'number') nums.push(v); });
      $('.xl-agg').textContent = cnt > 1 && nums.length ? `Average: ${formatValue(nums.reduce((p, v) => p + v, 0) / nums.length)}    Count: ${cnt}    Sum: ${formatValue(nums.reduce((p, v) => p + v, 0))}` : cnt > 1 ? `Count: ${cnt}` : '';
      updateRibbonState();
    }

    function select(c, r, extend = false) {
      c = Math.max(0, Math.min(COLS - 1, c)); r = Math.max(0, Math.min(ROWS - 1, r));
      act = { c, r };
      if (!extend) anchor = { c, r };
      renderSel();
      const cell = td(c, r);
      // keep active cell visible
      const wr = wrap.getBoundingClientRect(), cr = cell.getBoundingClientRect();
      if (cr.bottom > wr.bottom - 4) wrap.scrollTop += cr.bottom - wr.bottom + 20;
      if (cr.top < wr.top + 26) wrap.scrollTop -= wr.top + 26 - cr.top;
      if (cr.right > wr.right - 4) wrap.scrollLeft += cr.right - wr.right + 20;
      if (cr.left < wr.left + 40) wrap.scrollLeft -= wr.left + 40 - cr.left;
      bus.emit('excel:select', { range: rangeLabel(selRange()), win: win.id });
    }

    /* ---- editing ---- */
    function startEdit(initial, mode = 'enter') {
      const cell = td(act.c, act.r);
      const inp = h(`<input class="xl-edit" spellcheck="false" autocorrect="off" autocapitalize="off">`);
      inp.value = initial ?? sheet.raw(addr(act.c, act.r));
      const wr = wrap.getBoundingClientRect(), cr = cell.getBoundingClientRect();
      Object.assign(inp.style, { left: cr.left - wr.left + wrap.scrollLeft + 'px', top: cr.top - wr.top + wrap.scrollTop + 'px', minWidth: cr.width + 'px', height: cr.height + 'px' });
      wrap.appendChild(inp);
      editing = { inp, mode, a: addr(act.c, act.r) };
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.addEventListener('input', () => { fbar.value = inp.value; });
      inp.addEventListener('blur', () => setTimeout(() => { if (editing?.inp === inp && document.activeElement !== fbar) commit(); }, 0));
      fbar.value = inp.value;
      bus.emit('excel:editstart', { a: editing.a });
    }
    function commit(move) {
      if (!editing) return;
      const { inp, a } = editing;
      const v = (document.activeElement === fbar ? fbar.value : inp.value);
      editing = null;
      inp.remove();
      if (v !== sheet.raw(a)) {
        snapshot();
        if (v === '') delete sheet.cells[a]; else sheet.cells[a] = v;
        // Typing a money amount sets currency format, like Excel.
        if (/^\$[\d,]*\.?\d+$/.test(v.trim())) sheet.fmt[a] = { ...(sheet.fmt[a] || {}), num: 'currency' };
        if (/^[\d.]+%$/.test(v.trim())) sheet.fmt[a] = { ...(sheet.fmt[a] || {}), num: 'percent' };
        changed('cell');
        bus.emit('excel:commit', { a, raw: v, win: win.id });
      }
      if (move) select(act.c + move[0], act.r + move[1]);
      else renderSel();
    }
    function cancel() { if (!editing) return; editing.inp.remove(); editing = null; renderSel(); }

    fbar.addEventListener('focus', () => { if (!editing) startEdit(undefined, 'edit'); setTimeout(() => fbar.focus(), 0); });
    fbar.addEventListener('input', () => { if (editing) editing.inp.value = fbar.value; });
    fbar.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); commit([0, 1]); }
      if (e.key === 'Escape') { e.preventDefault(); cancel(); }
      if (e.key === 'Tab') { e.preventDefault(); commit([1, 0]); }
    });

    /* ---- mouse ---- */
    wrap.addEventListener('pointerdown', e => {
      if (e.target.closest('.xl-edit') || e.target.closest('.xl-chart')) return;
      if (e.target.classList.contains('xl-fill')) return fillDrag(e);
      if (e.target.classList.contains('xl-cw')) return colResize(e);
      const ch = e.target.closest('.xl-ch'), rh = e.target.closest('.xl-rh'), cell = e.target.closest('td');
      if (editing) commit();
      if (ch) { const c = +ch.dataset.c; anchor = { c, r: ROWS - 1 }; act = { c, r: 0 }; renderSel(); bus.emit('excel:select', { range: `${colName(c)}:${colName(c)}`, win: win.id }); return; }
      if (rh) { const r = +rh.dataset.r; anchor = { c: COLS - 1, r }; act = { c: 0, r }; renderSel(); bus.emit('excel:select', { range: `${r + 1}:${r + 1}`, win: win.id }); return; }
      if (!cell) return;
      if (e.button === 2) {
        const c = +cell.dataset.c, r = +cell.dataset.r, s = selRange();
        if (!(c >= s.c1 && c <= s.c2 && r >= s.r1 && r <= s.r2)) select(c, r);
        return;
      }
      select(+cell.dataset.c, +cell.dataset.r, e.shiftKey);
      win.body.focus?.();
      dragTrack(e, (dx, dy, ev) => {
        const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('td');
        if (el && grid.contains(el)) { act = { c: +el.dataset.c, r: +el.dataset.r }; renderSel(); }
      }, (ev, moved) => { if (moved) bus.emit('excel:select', { range: rangeLabel(selRange()), win: win.id }); });
    });
    let lastTap = 0, lastCell = null;
    wrap.addEventListener('click', e => {
      const cell = e.target.closest('td');
      if (!cell || e.button !== 0) return;
      const now = performance.now();
      if (now - lastTap < 450 && cell === lastCell && !e.shiftKey && !editing) { startEdit(undefined, 'edit'); lastTap = 0; return; }
      lastTap = now; lastCell = cell;
    });
    wrap.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (editing) return;
      showMenu(e.clientX, e.clientY, [
        { id: 'cut', label: 'Cut', shortcut: 'Ctrl+X', action: () => copySel(true) },
        { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C', action: () => copySel() },
        { id: 'paste', label: 'Paste', shortcut: 'Ctrl+V', disabled: !clipboard.data || clipboard.data.kind !== 'text', action: () => pasteSel() },
        '-',
        { id: 'clear', label: 'Clear Contents', action: () => clearSel() },
        '-',
        { id: 'format', label: 'Format Cells...', sub: [
          { label: 'Currency ($)', action: () => setFmt({ num: 'currency' }) },
          { label: 'Percentage (%)', action: () => setFmt({ num: 'percent' }) },
          { label: 'General', action: () => setFmt({ num: undefined }) },
        ] },
      ], { kind: 'excel-cell' });
    });
    wrap.addEventListener('scroll', () => { renderSel(); });

    function colResize(e) {
      e.stopPropagation();
      const c = e.target.dataset.c;
      const start = sheet.colW[c] || 80;
      dragTrack(e, dx => { sheet.colW[c] = Math.max(30, start + dx); applyColW(); renderSel(); renderCharts(); }, (ev, moved) => {
        if (moved) { doc.setDirty(true); bus.emit('excel:colwidth', { col: colName(+c), width: sheet.colW[c] }); }
      });
    }

    function fillDrag(e) {
      e.stopPropagation();
      const s = selRange();
      let target = null;
      dragTrack(e, (dx, dy, ev) => {
        const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('td');
        if (!el) return;
        const c = +el.dataset.c, r = +el.dataset.r;
        target = Math.abs(r - s.r2) >= Math.abs(c - s.c2) ? { dir: 'down', to: Math.max(r, s.r2) } : { dir: 'right', to: Math.max(c, s.c2) };
        const tmp = { ...act }, tmpA = { ...anchor };
        anchor = { c: s.c1, r: s.r1 };
        act = target.dir === 'down' ? { c: s.c2, r: target.to } : { c: target.to, r: s.r2 };
        renderSel();
        act = tmp; anchor = tmpA;
      }, () => {
        if (!target) { renderSel(); return; }
        snapshot();
        if (target.dir === 'down') {
          for (let c = s.c1; c <= s.c2; c++) {
            const src = []; for (let r = s.r1; r <= s.r2; r++) src.push(sheet.raw(addr(c, r)));
            const step = seriesStep(src);
            for (let r = s.r2 + 1, k = 0; r <= target.to; r++, k++) sheet.cells[addr(c, r)] = fillValue(src, k, step, 0, r - s.r1 - (k % src.length) - (Math.floor(k / src.length)) * 0 , c, r, s, 'down');
          }
          anchor = { c: s.c1, r: s.r1 }; act = { c: s.c2, r: target.to };
        } else {
          for (let r = s.r1; r <= s.r2; r++) {
            const src = []; for (let c = s.c1; c <= s.c2; c++) src.push(sheet.raw(addr(c, r)));
            const step = seriesStep(src);
            for (let c = s.c2 + 1, k = 0; c <= target.to; c++, k++) sheet.cells[addr(c, r)] = fillValue(src, k, step, 0, 0, c, r, s, 'right');
          }
          anchor = { c: s.c1, r: s.r1 }; act = { c: target.to, r: s.r2 };
        }
        // copy formats
        changed('fill');
        bus.emit('excel:fill', { dir: target.dir, to: target.to, win: win.id });
      });
    }
    function seriesStep(src) {
      if (src.length >= 2 && src.every(x => x !== '' && !isNaN(+x))) return +src[1] - +src[0];
      return null;
    }
    function fillValue(src, k, step, _a, _b, c, r, s, dir) {
      const n = src.length;
      if (step != null) return String(+src[n - 1] + step * (k + 1));
      const i = k % n;
      const raw = src[i];
      const off = dir === 'down' ? (r - (s.r1 + i)) : (c - (s.c1 + i));
      if (raw && raw[0] === '=') return dir === 'down' ? shiftFormula(raw, 0, off) : shiftFormula(raw, off, 0);
      const m = /^(.*?)(\d+)$/.exec(raw || '');
      if (m && n === 1 && isNaN(+raw)) return m[1] + (+m[2] + k + 1);
      return raw;
    }

    /* ---- clipboard ---- */
    let copySrc = null;
    function copySel(cut = false) {
      const s = selRange();
      const rows = [];
      const cells = [];
      for (let r = s.r1; r <= s.r2; r++) {
        const row = [], rawRow = [];
        for (let c = s.c1; c <= s.c2; c++) { row.push(sheet.display(addr(c, r))); rawRow.push({ raw: sheet.raw(addr(c, r)), fmt: sheet.fmt[addr(c, r)] }); }
        rows.push(row.join('\t')); cells.push(rawRow);
      }
      const html = `<table class="wd-table">${cells.map((row, i) => `<tr>${rows[i].split('\t').map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`;
      clipboard.setText(rows.join('\n'), html, 'excel', { cells, origin: { c: s.c1, r: s.r1 }, cut, win: win.id });
      copySrc = { ...s, cut };
      selBox.classList.add('ants');
      if (cut) bus.emit('clip:cut', { from: 'excel' });
    }
    function pasteSel() {
      const d = clipboard.data;
      if (!d || d.kind !== 'text') return;
      snapshot();
      const base = { c: Math.min(act.c, anchor.c), r: Math.min(act.r, anchor.r) };
      if (d.cells?.cells) {
        const { cells, origin, cut } = d.cells;
        cells.forEach((row, i) => row.forEach((cl, j) => {
          const a = addr(base.c + j, base.r + i);
          if (base.c + j >= COLS || base.r + i >= ROWS) return;
          const raw = cut ? cl.raw : shiftFormula(cl.raw, base.c - origin.c, base.r - origin.r);
          if (raw === '') delete sheet.cells[a]; else sheet.cells[a] = raw;
          if (cl.fmt) sheet.fmt[a] = { ...cl.fmt }; else delete sheet.fmt[a];
        }));
        if (cut && d.cells.win === win.id) {
          cells.forEach((row, i) => row.forEach((cl, j) => {
            const src = addr(origin.c + j, origin.r + i);
            const inDest = origin.c + j >= base.c && origin.c + j < base.c + row.length && origin.r + i >= base.r && origin.r + i < base.r + cells.length;
            if (!inDest) { delete sheet.cells[src]; delete sheet.fmt[src]; }
          }));
          clipboard.clear();
        }
        anchor = base; act = { c: Math.min(COLS - 1, base.c + cells[0].length - 1), r: Math.min(ROWS - 1, base.r + cells.length - 1) };
      } else {
        // Plain text from Notepad, Word, Claude or the web: lines become rows, tabs become columns.
        const lines = d.text.replace(/\r/g, '').replace(/\n+$/, '').split('\n');
        lines.forEach((line, i) => line.split('\t').forEach((v, j) => {
          if (base.c + j >= COLS || base.r + i >= ROWS) return;
          const a = addr(base.c + j, base.r + i);
          const t = v.trim();
          if (t === '') delete sheet.cells[a]; else sheet.cells[a] = t;
          if (/^\$[\d,]*\.?\d+$/.test(t)) sheet.fmt[a] = { ...(sheet.fmt[a] || {}), num: 'currency' };
        }));
        anchor = base;
        act = { c: Math.min(COLS - 1, base.c + Math.max(...lines.map(l => l.split('\t').length)) - 1), r: Math.min(ROWS - 1, base.r + lines.length - 1) };
      }
      selBox.classList.remove('ants');
      changed('paste');
      bus.emit('clip:paste', { to: 'excel', text: d.text, src: d.from });
    }
    function clearSel() {
      snapshot();
      eachSel(a => { delete sheet.cells[a]; });
      changed('clear');
      bus.emit('excel:clear', {});
    }
    function setFmt(patch) {
      snapshot();
      eachSel(a => {
        const f = { ...(sheet.fmt[a] || {}), ...patch };
        Object.keys(f).forEach(k => f[k] === undefined && delete f[k]);
        sheet.fmt[a] = f;
      });
      changed('format');
      bus.emit('excel:format', { patch, range: rangeLabel(selRange()), win: win.id });
    }
    const toggleFmt = k => { const cur = sheet.fmt[addr(act.c, act.r)]?.[k]; setFmt({ [k]: cur ? undefined : true }); };

    function autoSum() {
      if (editing) commit();
      const s = selRange();
      // Look upward from the active cell for a block of numbers, else to the left.
      const c = s.c1, r = s.r2 + (s.r1 !== s.r2 ? 1 : 0);
      let target = { c, r };
      if (s.r1 !== s.r2) target = { c: s.c1, r: s.r2 + 1 };
      let top = target.r - 1;
      while (top >= 0 && typeof sheet.value(addr(target.c, top)) !== 'number') top--;
      let start = top;
      while (start - 1 >= 0 && typeof sheet.value(addr(target.c, start - 1)) === 'number') start--;
      let formula;
      if (top >= 0) formula = `=SUM(${addr(target.c, start)}:${addr(target.c, top)})`;
      else {
        let left = target.c - 1;
        while (left >= 0 && typeof sheet.value(addr(left, target.r)) !== 'number') left--;
        let st = left; while (st - 1 >= 0 && typeof sheet.value(addr(st - 1, target.r)) === 'number') st--;
        formula = left >= 0 ? `=SUM(${addr(st, target.r)}:${addr(left, target.r)})` : '=SUM()';
      }
      select(target.c, target.r);
      startEdit(formula, 'edit');
      bus.emit('excel:autosum', { formula, a: addr(target.c, target.r) });
    }

    function insertChart() {
      const s = selRange();
      if (s.c1 === s.c2 && s.r1 === s.r2) return;
      const labels = [], values = [];
      for (let r = s.r1; r <= s.r2; r++) {
        const lab = s.c2 > s.c1 ? sheet.display(addr(s.c1, r)) : String(r + 1);
        const v = sheet.value(addr(s.c2, r));
        if (typeof v === 'number') { labels.push(lab); values.push(v); }
      }
      if (!values.length) return;
      snapshot();
      const title = s.r1 > 0 ? sheet.display(addr(s.c2, s.r1 - 1)) || 'Chart Title' : 'Chart Title';
      sheet.charts.push({ range: rangeLabel(s), x: 520, y: 30, title });
      changed('chart');
      bus.emit('excel:chart', { range: rangeLabel(s) });
    }
    function chartData(ch) {
      const [a, b] = ch.range.split(':').map(parseAddr);
      const labels = [], values = [];
      for (let r = a.r; r <= b.r; r++) {
        const v = sheet.value(addr(b.c, r));
        if (typeof v === 'number') { labels.push(b.c > a.c ? sheet.display(addr(a.c, r)) : String(r + 1)); values.push(v); }
      }
      return { labels, values };
    }
    function renderCharts() {
      const box = $('.xl-charts');
      box.innerHTML = sheet.charts.map((ch, i) => {
        const { labels, values } = chartData(ch);
        const max = Math.max(1, ...values);
        const W = 360, H = 230, L = 40, B = 40, bw = (W - L - 10) / Math.max(1, values.length);
        const bars = values.map((v, k) => `<rect x="${L + k * bw + bw * .18}" y="${H - B - (v / max) * (H - B - 34)}" width="${bw * .64}" height="${(v / max) * (H - B - 34)}" fill="#4472c4" rx="2"><title>${esc(labels[k])}: ${v}</title></rect>
          <text x="${L + k * bw + bw / 2}" y="${H - B + 14}" font-size="10" text-anchor="middle" fill="#444">${esc(String(labels[k]).slice(0, 10))}</text>`).join('');
        return `<div class="xl-chart" data-i="${i}" style="left:${ch.x}px;top:${ch.y}px"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
          <text x="${W / 2}" y="20" font-size="14" text-anchor="middle" fill="#333">${esc(ch.title)}</text>
          <line x1="${L}" x2="${W - 8}" y1="${H - B}" y2="${H - B}" stroke="#bbb"/>${[0.5, 1].map(f => `<line x1="${L}" x2="${W - 8}" y1="${H - B - f * (H - B - 34)}" y2="${H - B - f * (H - B - 34)}" stroke="#eee"/><text x="${L - 4}" y="${H - B - f * (H - B - 34) + 4}" font-size="9" text-anchor="end" fill="#666">${formatValue(+(max * f).toPrecision(3))}</text>`).join('')}${bars}</svg></div>`;
      }).join('');
      box.querySelectorAll('.xl-chart').forEach(el => el.addEventListener('pointerdown', e => {
        e.stopPropagation();
        const ch = sheet.charts[+el.dataset.i];
        const sx = ch.x, sy = ch.y;
        dragTrack(e, (dx, dy) => { ch.x = Math.max(0, sx + dx); ch.y = Math.max(0, sy + dy); el.style.left = ch.x + 'px'; el.style.top = ch.y + 'px'; }, (ev, moved) => { if (moved) doc.setDirty(true); });
      }));
    }

    /* ---- ribbon ---- */
    function ribbon() {
      win.body.querySelectorAll('.of-tab').forEach(t => t.classList.toggle('sel', t.dataset.tab === tab));
      const b = (cmd, label, icon, big = false, title = '') => `<button class="rb-btn ${big ? 'big' : ''}" data-cmd="${cmd}" title="${esc(title || label)}">${icon}${label ? `<span>${label}</span>` : ''}</button>`;
      if (tab === 'home') {
        $('.of-body').innerHTML = `
          <div class="rb-group">${b('paste', 'Paste', '📋', true, 'Paste (Ctrl+V)')}<div class="rb-col">${b('cut', 'Cut', '✂')}${b('copy', 'Copy', '⧉')}</div><label>Clipboard</label></div>
          <div class="rb-group"><div class="rb-row">${b('bold', '', '<b>B</b>', false, 'Bold (Ctrl+B)')}${b('italic', '', '<i>I</i>', false, 'Italic (Ctrl+I)')}${b('underline', '', '<u>U</u>', false, 'Underline (Ctrl+U)')}</div>
            <div class="rb-row">${b('fill', '', '<span class="fillc">🪣</span>▾', false, 'Fill Color')}${b('fcolor', '', '<span class="fc">A</span>▾', false, 'Font Color')}</div><label>Font</label></div>
          <div class="rb-group"><div class="rb-row">${b('aleft', '', '⫷', false, 'Align Left')}${b('acenter', '', '☰', false, 'Center')}${b('aright', '', '⫸', false, 'Align Right')}</div><label>Alignment</label></div>
          <div class="rb-group"><div class="rb-row"><select class="xl-numfmt" title="Number Format"><option value="">General</option><option value="number">Number</option><option value="currency">Currency</option><option value="percent">Percentage</option></select></div>
            <div class="rb-row">${b('currency', '', '$', false, 'Accounting Number Format')}${b('percent', '', '%', false, 'Percent Style')}</div><label>Number</label></div>
          <div class="rb-group">${b('autosum', 'AutoSum', 'Σ', true, 'AutoSum (Alt+=)')}${b('clear', 'Clear', '⌫', true, 'Clear contents')}<label>Editing</label></div>`;
        $('.xl-numfmt').addEventListener('change', e => setFmt({ num: e.target.value || undefined }));
      } else {
        $('.of-body').innerHTML = `<div class="rb-group">${b('chart', 'Column Chart', '📊', true, 'Select the labels and numbers first')}<label>Charts</label></div>`;
      }
      updateRibbonState();
    }
    function updateRibbonState() {
      const f = sheet.fmt[addr(act.c, act.r)] || {};
      const on = (c, v) => $(`.of-body [data-cmd="${c}"]`)?.classList.toggle('on', !!v);
      on('bold', f.b); on('italic', f.i); on('underline', f.u);
      const nf = $('.xl-numfmt'); if (nf) nf.value = f.num || '';
    }
    function palette(btn, key) {
      const colors = key === 'fill' ? ['#ffff00', '#ffc000', '#92d050', '#00b0f0', '#f4b084', '#d9d9d9', '#ff9999', '#c6e0b4'] : ['#000000', '#c00000', '#ff0000', '#00b050', '#0070c0', '#7030a0'];
      const r = btn.getBoundingClientRect();
      const pop = h(`<div class="palette">${colors.map(c => `<button style="background:${c}" data-c="${c}"></button>`).join('')}<button class="none" data-c="">No ${key === 'fill' ? 'Fill' : 'Color'}</button></div>`);
      pop.style.left = r.left + 'px'; pop.style.top = r.bottom + 'px';
      document.body.appendChild(pop);
      const close = e => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close, true); } };
      setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
      pop.addEventListener('click', e => { if (!('c' in e.target.dataset)) return; pop.remove(); document.removeEventListener('pointerdown', close, true); setFmt({ [key === 'fill' ? 'fill' : 'color']: e.target.dataset.c || undefined }); });
    }
    function cmd(c, btn) {
      if (editing && c !== 'autosum') commit();
      switch (c) {
        case 'save': doc.save(); break;
        case 'undo': undo(); break;
        case 'redo': redo(); break;
        case 'paste': pasteSel(); break;
        case 'cut': copySel(true); break;
        case 'copy': copySel(); break;
        case 'bold': toggleFmt('b'); break;
        case 'italic': toggleFmt('i'); break;
        case 'underline': toggleFmt('u'); break;
        case 'fill': palette(btn, 'fill'); break;
        case 'fcolor': palette(btn, 'color'); break;
        case 'aleft': setFmt({ align: 'left' }); break;
        case 'acenter': setFmt({ align: 'center' }); break;
        case 'aright': setFmt({ align: 'right' }); break;
        case 'currency': setFmt({ num: 'currency' }); break;
        case 'percent': setFmt({ num: 'percent' }); break;
        case 'autosum': autoSum(); break;
        case 'clear': clearSel(); break;
        case 'chart': insertChart(); break;
      }
    }
    function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify(sheet.data())); sheet = new Sheet(JSON.parse(undoStack.pop())); applyColW(); changed('undo'); bus.emit('edit:undo', { app: 'excel' }); }
    function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify(sheet.data())); sheet = new Sheet(JSON.parse(redoStack.pop())); applyColW(); changed('redo'); }

    win.body.querySelector('.of-ribbon').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    win.body.querySelector('.of-ribbon').addEventListener('click', e => {
      const t = e.target.closest('.of-tab');
      if (t) { tab = t.dataset.tab; ribbon(); bus.emit('excel:tab', { tab }); return; }
      if (e.target.closest('.of-file')) { backstage('info'); return; }
      const b = e.target.closest('[data-cmd]');
      if (b) cmd(b.dataset.cmd, b);
    });

    /* ---- backstage ---- */
    function backstage(pane) {
      const bs = $('.backstage');
      bs.classList.remove('hidden');
      bus.emit('excel:backstage', { pane });
      let sel = devices.defaultPrinter;
      const items = [['back', '← '], ['new', 'New'], ['open', 'Open'], ['info', 'Info'], ['save', 'Save'], ['saveas', 'Save As'], ['print', 'Print'], ['close', 'Close']];
      let body;
      if (pane === 'print') body = `<h1>Print</h1><div class="bs-print"><div class="bs-pcol">
          <div class="bs-copies"><button class="bs-printbtn" data-act="doprint">🖨<span>Print</span></button><label>Copies: <input type="number" class="bs-ncopies" value="1" min="1" max="20"></label></div>
          <h3>Printer</h3><div class="bs-printer" tabindex="0"></div><h3>Settings</h3><div class="bs-set">Print Active Sheets</div><div class="bs-set">Portrait Orientation</div></div>
          <div class="bs-preview"><div class="pp-page"><div class="pp-inner">${printHtml()}</div></div></div></div>`;
      else if (pane === 'new') body = `<h1>New</h1><div class="bs-tiles"><div class="bs-tile" data-act="blank"><div class="bs-blank grid"></div>Blank workbook</div></div>`;
      else body = `<h1>Info</h1><h2>${esc(doc.name())}</h2><p>${doc.file ? esc(fs.path(doc.file)) : 'This workbook has not been saved yet.'}</p>`;
      bs.innerHTML = `<div class="bs-side">${items.map(([id, l]) => `<div class="bs-item ${id === pane ? 'sel' : ''}" data-act="${id}">${l}</div>`).join('')}</div><div class="bs-main">${body}</div>`;
      const renderPrinter = () => { const p = devices.printer(sel); const pe = bs.querySelector('.bs-printer'); if (pe) pe.innerHTML = `${ICONS[p.icon]}<div><b>${esc(p.name)}</b><small>${p.status}</small></div><span class="dd">▾</span>`; };
      renderPrinter();
      bs.onclick = async e => {
        if (e.target.closest('.bs-printer')) {
          const r = e.target.closest('.bs-printer').getBoundingClientRect();
          showMenu(r.left, r.bottom, devices.printers.map(p => ({ id: 'printer-' + p.id, label: p.name + (p.id === devices.defaultPrinter ? ' (default)' : ''), icon: p.icon, action: () => { sel = p.id; renderPrinter(); bus.emit('print:select', { printer: p.id, app: 'excel' }); } })), { kind: 'printer-list', minWidth: r.width });
          return;
        }
        const a = e.target.closest('[data-act]')?.dataset.act;
        if (!a) return;
        if (a === 'back') { bs.classList.add('hidden'); return; }
        if (a === 'new' || a === 'info' || a === 'print') { backstage(a); return; }
        if (a === 'blank') { bs.classList.add('hidden'); (await import('../os/wm.js')).open('excel'); return; }
        if (a === 'open') { bs.classList.add('hidden'); doc.openDialog(); return; }
        if (a === 'save') { bs.classList.add('hidden'); doc.save(); return; }
        if (a === 'saveas') { bs.classList.add('hidden'); doc.save(true); return; }
        if (a === 'close') { bs.classList.add('hidden'); win.close(); return; }
        if (a === 'doprint') {
          const copies = Math.max(1, +bs.querySelector('.bs-ncopies').value || 1);
          bs.classList.add('hidden');
          await doPrint(win, { app: 'excel', title: doc.name(), pageHtml: printHtml(), printerId: sel, copies });
        }
      };
    }
    function printHtml() {
      const u = sheet.used();
      let t = '<table class="pp-sheet">';
      for (let r = 0; r < u.rows; r++) {
        t += '<tr>';
        for (let c = 0; c < u.cols; c++) {
          const a = addr(c, r), f = sheet.fmt[a] || {}, v = sheet.value(a);
          t += `<td style="${f.b ? 'font-weight:700;' : ''}${f.fill ? `background:${f.fill};` : ''}${typeof v === 'number' ? 'text-align:right' : ''}">${esc(sheet.display(a))}</td>`;
        }
        t += '</tr>';
      }
      return t + '</table>';
    }

    /* ---- keyboard ---- */
    win.onKeyDown = e => {
      const ctrl = e.ctrlKey || e.metaKey, k = e.key;
      if (!$('.backstage').classList.contains('hidden')) { if (k === 'Escape') { $('.backstage').classList.add('hidden'); return true; } return false; }
      if (document.activeElement === fbar) return false;
      if (editing) {
        if (k === 'Enter') { commit([0, e.shiftKey ? -1 : 1]); return true; }
        if (k === 'Tab') { commit([e.shiftKey ? -1 : 1, 0]); return true; }
        if (k === 'Escape') { cancel(); return true; }
        if (editing.mode === 'enter' && k.startsWith('Arrow')) {
          commit({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k]); return true;
        }
        if (ctrl && ['c', 'x', 'v', 'a', 'z'].includes(k.toLowerCase())) {
          const inp = editing.inp;
          if (k.toLowerCase() === 'v' && clipboard.data?.kind === 'text') { inp.setRangeText(clipboard.data.text.split('\n')[0], inp.selectionStart, inp.selectionEnd, 'end'); fbar.value = inp.value; return true; }
          if (k.toLowerCase() === 'c' || k.toLowerCase() === 'x') { const t = inp.value.substring(inp.selectionStart, inp.selectionEnd); if (t) clipboard.setText(t, '', 'excel'); if (k.toLowerCase() === 'x') { inp.setRangeText('', inp.selectionStart, inp.selectionEnd, 'end'); } return true; }
          if (k.toLowerCase() === 'a') { inp.select(); return true; }
        }
        return false;
      }
      const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
      if (mv) { if (e.shiftKey) select(act.c + mv[0], act.r + mv[1], true); else select(act.c + mv[0], act.r + mv[1]); return true; }
      if (k === 'Enter') { select(act.c, act.r + (e.shiftKey ? -1 : 1)); return true; }
      if (k === 'Tab') { select(act.c + (e.shiftKey ? -1 : 1), act.r); return true; }
      if (k === 'F2') { startEdit(undefined, 'edit'); return true; }
      if (k === 'Delete') { clearSel(); return true; }
      if (k === 'Backspace') { clearSel(); startEdit('', 'enter'); return true; }
      if (k === 'Escape') { selBox.classList.remove('ants'); copySrc = null; return true; }
      if (ctrl && k === 'Home') { select(0, 0); return true; }
      if (e.altKey && (k === '=' || k === '+')) { autoSum(); return true; }
      if (ctrl) {
        const lk = k.toLowerCase();
        if (lk === 'c') { copySel(); return true; }
        if (lk === 'x') { copySel(true); return true; }
        if (lk === 'v') { pasteSel(); return true; }
        if (lk === 'z') { undo(); return true; }
        if (lk === 'y') { redo(); return true; }
        if (lk === 'b') { toggleFmt('b'); return true; }
        if (lk === 'i') { toggleFmt('i'); return true; }
        if (lk === 'u') { toggleFmt('u'); return true; }
        if (lk === 's') { e.shiftKey ? doc.save(true) : doc.save(); return true; }
        if (lk === 'o') { doc.openDialog(); return true; }
        if (lk === 'p') { backstage('print'); return true; }
        if (lk === 'n') { import('../os/wm.js').then(m => m.open('excel')); return true; }
        if (lk === 'a') { anchor = { c: 0, r: 0 }; act = { c: COLS - 1, r: ROWS - 1 }; renderSel(); return true; }
        if (lk === 'w') { win.close(); return true; }
        return false;
      }
      if (k.length === 1 && !e.altKey) { startEdit(k === ' ' ? ' ' : '', 'enter'); editing.inp.value = k; fbar.value = k; return true; }
      return false;
    };
    win.onResize = () => renderSel();

    ribbon();
    applyColW();
    if (opts.file) doc.open(fs.get(opts.file));
    else { if (opts.data) sheet = new Sheet(opts.data); doc.updateTitle(); renderAll(); }
    if (opts.print) setTimeout(() => backstage('print'), 300);
    requestAnimationFrame(() => renderSel());
  },
});
