// Dragging files and folders with the mouse: between folders, onto the desktop, into the Recycle Bin.
import { bus, fs } from './core.js';
import { dragTrack, h, esc } from '../util.js';
import { iconFor } from '../icons.js';

export let dragging = null;

// Elements that accept drops carry data-drop="folder:<id>" or "bin" or "desktop".
function dropTargetAt(x, y) {
  const el = document.elementFromPoint(x, y);
  return el?.closest?.('[data-drop]') || null;
}

function describe(target, srcParentId, copy) {
  if (!target) return '';
  const t = target.dataset.drop;
  if (t === 'bin') return 'Move to Recycle Bin';
  const id = t === 'desktop' ? fs.special.Desktop.id : t.split(':')[1];
  const f = fs.get(id);
  if (!f) return '';
  if (id === srcParentId && t !== 'desktop') return '';
  return `${copy ? '+ Copy to' : '→ Move to'} ${f.name}`;
}

export function startFileDrag(e, ids, { srcParentId, onDesktopMove } = {}) {
  const nodes = ids.map(id => fs.get(id)).filter(Boolean);
  if (!nodes.length) return;
  let ghost = null, hover = null;
  const sx = e.clientX, sy = e.clientY;
  dragTrack(e, (dx, dy, ev) => {
    if (!ghost) {
      ghost = h(`<div class="drag-ghost">${iconFor(nodes[0])}${nodes.length > 1 ? `<b class="dg-count">${nodes.length}</b>` : ''}<span class="dg-label"></span></div>`);
      document.body.appendChild(ghost);
      dragging = { ids };
      bus.emit('dnd:start', { ids });
    }
    ghost.style.left = ev.clientX + 'px';
    ghost.style.top = ev.clientY + 'px';
    ghost.style.display = 'none';
    const t = dropTargetAt(ev.clientX, ev.clientY);
    ghost.style.display = '';
    if (hover !== t) {
      hover?.classList.remove('drop-hover');
      hover = t;
      const isSelf = t && t.dataset.drop.startsWith('folder:') && ids.includes(t.dataset.drop.split(':')[1]);
      if (t && !isSelf) t.classList.add('drop-hover');
      if (isSelf) hover = null;
    }
    ghost.querySelector('.dg-label').textContent = describe(hover, srcParentId, ev.ctrlKey);
  }, (ev, moved) => {
    ghost?.remove();
    hover?.classList.remove('drop-hover');
    dragging = null;
    if (!moved) return;
    const t = hover;
    if (!t) {
      if (onDesktopMove && srcParentId === fs.special.Desktop.id) onDesktopMove(ev.clientX, ev.clientY, sx, sy);
      bus.emit('dnd:cancel', { ids });
      return;
    }
    const kind = t.dataset.drop;
    if (kind === 'bin') {
      nodes.forEach(n => fs.remove(n));
      bus.emit('dnd:drop', { ids, target: 'bin' });
      return;
    }
    const destId = kind === 'desktop' ? fs.special.Desktop.id : kind.split(':')[1];
    const dest = fs.get(destId);
    if (!dest) return;
    if (destId === srcParentId) {
      if (kind === 'desktop' && onDesktopMove) onDesktopMove(ev.clientX, ev.clientY, sx, sy);
      return;
    }
    const copy = ev.ctrlKey;
    nodes.forEach(n => (copy ? fs.copy(n, dest) : fs.move(n, dest)));
    bus.emit('dnd:drop', { ids, target: destId, copy });
  }, 6);
}

export function labelFor(n) { return esc(fs.fullName(n)); }
