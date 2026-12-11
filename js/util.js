// Small helpers shared by every part of the game.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let _id = 0;
export const uid = (p = 'id') => `${p}${Date.now().toString(36)}${(++_id).toString(36)}`;

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Deterministic random numbers, so the same day always builds the same lesson.
export function rng(seed) {
  if (typeof seed === 'string') { let x = 7; for (const ch of seed) x = (Math.imul(x, 31) + ch.charCodeAt(0)) >>> 0; seed = x; }
  let a = (seed * 2654435761) >>> 0 || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: arr => arr[Math.floor(next() * arr.length)],
    chance: p => next() < p,
    shuffle: arr => {
      const a2 = [...arr];
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
    sample: (arr, n) => r.shuffle(arr).slice(0, n),
  };
  return r;
}

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

// Double-click detection that works the same with a mouse, a trackpad or a finger (iPad).
const DBL_MS = 500;
export function onDouble(container, selector, fn) {
  let last = null;
  container.addEventListener('click', e => {
    if (e.button !== 0) return;
    const el = selector ? e.target.closest(selector) : container;
    if (!el || !container.contains(el)) { last = null; return; }
    const now = performance.now();
    if (last && last.el === el && now - last.t < DBL_MS && Math.abs(e.clientX - last.x) < 10 && Math.abs(e.clientY - last.y) < 10) {
      last = null;
      fn(el, e);
    } else {
      last = { el, t: now, x: e.clientX, y: e.clientY };
    }
  });
}

// A finger held down for a moment acts like a right-click (for touch screens).
export function installLongPress() {
  let timer = null, sx = 0, sy = 0, target = null;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    sx = e.clientX; sy = e.clientY; target = e.target;
    clearTimeout(timer);
    timer = setTimeout(() => {
      target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: sx, clientY: sy, button: 2 }));
    }, 600);
  }, true);
  const cancel = e => {
    if (e.type === 'pointermove' && Math.hypot(e.clientX - sx, e.clientY - sy) < 10) return;
    clearTimeout(timer);
  };
  document.addEventListener('pointermove', cancel, true);
  document.addEventListener('pointerup', cancel, true);
  document.addEventListener('pointercancel', cancel, true);
}

// Drag helper using pointer events. onMove(dx, dy, e) / onEnd(e, moved)
export function dragTrack(e, onMove, onEnd, threshold = 0) {
  const sx = e.clientX, sy = e.clientY;
  let moved = false;
  const el = e.target;
  try { el.setPointerCapture?.(e.pointerId); } catch {}
  const mv = ev => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (!moved && Math.hypot(dx, dy) < threshold) return;
    moved = true;
    onMove(dx, dy, ev);
  };
  const up = ev => {
    window.removeEventListener('pointermove', mv);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
    onEnd?.(ev, moved);
  };
  window.addEventListener('pointermove', mv);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
}

export function fmtDate(t) {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

export function fmtSize(n) {
  return `${Math.max(1, Math.ceil(n / 1024)).toLocaleString()} KB`;
}
