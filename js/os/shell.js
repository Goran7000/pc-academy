// The desktop, taskbar, Start menu, search, Alt+Tab and global Windows keyboard shortcuts.
import { bus, fs, clipboard, settings } from './core.js';
import { initWM, open, windows, activeWindow, taskbarGroups, showDesktop, allApps, appDef, isOpen } from './wm.js';
import { showMenu, closeMenus, inlineRename, msgBox } from './ui.js';
import { startFileDrag } from './dnd.js';
import { openNode, copyNodes, pasteInto, canPaste, deleteNodes, newSubmenu } from './files.js';
import { isEditable } from './edit.js';
import { h, esc, onDouble, dragTrack } from '../util.js';
import { ICONS, iconFor, art } from '../icons.js';

export const shell = {
  root: null, desktop: null, iconsEl: null, taskbar: null, start: null,
  selection: new Set(), pos: {}, desktopFocused: true, startOpen: false,
  locked: false,             // true while a mini-game covers the screen
  keyHook: null,             // lessons/games can look at keys first
  onDeskToggle: null,
  pinned: ['explorer', 'firefox', 'word', 'excel'],
};

const SYS = [
  { id: 'sys:thispc', name: 'This PC', icon: 'thispc' },
  { id: 'sys:bin', name: 'Recycle Bin', icon: 'recycle' },
];

export function bootShell(root) {
  shell.root = root;
  root.innerHTML = `
    <div id="desktop" data-drop="desktop"><div id="icons"></div><div class="band"></div></div>
    <div id="windows"></div>
    <div id="taskbar">
      <button class="tb-start" title="Start">${ICONS.start}</button>
      <label class="tb-search">${ICONS.search}<input placeholder="Type here to search" spellcheck="false" autocorrect="off" autocapitalize="off"></label>
      <div class="tb-apps"></div>
      <div class="tb-tray">
        <button class="tray-desk" title="Your desk: printer and scanner">${ICONS.desk}<span>Desk</span></button>
        <span class="tray-ic">${ICONS.wifi}</span><span class="tray-ic">${ICONS.volume}</span>
        <div class="tb-clock"><div class="t"></div><div class="d"></div></div>
        <div class="tb-showdesk" title="Show desktop"></div>
      </div>
    </div>
    <div id="startmenu" class="hidden"></div>
    <div id="alttab" class="hidden"></div>`;
  shell.desktop = root.querySelector('#desktop');
  shell.iconsEl = root.querySelector('#icons');
  shell.taskbar = root.querySelector('#taskbar');
  shell.start = root.querySelector('#startmenu');
  initWM(root.querySelector('#windows'));
  wireDesktop();
  wireTaskbar();
  setWallpaper(settings.wallpaper);
  bus.on('fs:change', () => renderIcons());
  bus.on('wm:change', () => renderTaskbar());
  bus.on('win:focus', () => { shell.desktopFocused = false; });
  setInterval(tickClock, 15000);
  tickClock();
  renderIcons();
  renderTaskbar();
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('keyup', onKeyUp, true);
}

export function setWallpaper(name) {
  settings.wallpaper = name;
  const d = shell.desktop;
  d.className = '';
  d.removeAttribute('style');
  if (name === 'blue' || name === 'dark') d.classList.add('wall-' + name);
  else if (name.startsWith('color:')) d.style.background = name.slice(6);
  else { d.style.background = '#000'; d.style.backgroundImage = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(art(name, 1600, 1200, true))}")`; d.style.backgroundSize = 'cover'; d.style.backgroundPosition = 'center'; }
  bus.emit('wallpaper', { name });
}

/* ---------------- Desktop icons ---------------- */
function desktopItems() {
  const files = fs.children(fs.special.Desktop).map(n => ({ id: n.id, name: n.name, node: n }));
  return [...SYS, ...files];
}

function grid() {
  let r = shell.desktop.getBoundingClientRect();
  if (!r.width || !r.height) r = { width: innerWidth, height: innerHeight - 50 }; // hidden while the academy screens show
  const cs = getComputedStyle(document.documentElement);
  const cw = parseFloat(cs.getPropertyValue('--icon-w')) || 92;
  const ch = parseFloat(cs.getPropertyValue('--icon-h')) || 104;
  return { cw, ch, rows: Math.max(1, Math.floor((r.height - 8) / ch)), cols: Math.max(1, Math.floor(r.width / cw)) };
}

function assignPositions(items) {
  const g = grid();
  const taken = new Set();
  items.forEach(it => { const p = shell.pos[it.id]; if (p && p.r < g.rows) taken.add(p.c + ',' + p.r); else delete shell.pos[it.id]; });
  items.forEach(it => {
    if (shell.pos[it.id]) return;
    for (let c = 0; c < g.cols; c++) for (let r = 0; r < g.rows; r++) {
      if (!taken.has(c + ',' + r)) { shell.pos[it.id] = { c, r }; taken.add(c + ',' + r); return; }
    }
    shell.pos[it.id] = { c: g.cols - 1, r: g.rows - 1 }; // desktop full: stack in the last spot
  });
  return g;
}

export function renderIcons() {
  if (!shell.iconsEl) return;
  const items = desktopItems();
  const g = assignPositions(items);
  for (const id of [...shell.selection]) if (!items.some(i => i.id === id)) shell.selection.delete(id);
  shell.iconsEl.innerHTML = items.map(it => {
    const p = shell.pos[it.id];
    const n = it.node;
    let icon = n ? iconFor(n) : ICONS[it.icon];
    if (it.id === 'sys:bin' && fs.bin.length) icon = ICONS.recycleFull;
    const drop = it.id === 'sys:bin' ? 'bin' : n?.type === 'folder' ? 'folder:' + n.id : '';
    return `<div class="dicon ${shell.selection.has(it.id) ? 'sel' : ''}" data-id="${it.id}" ${drop ? `data-drop="${drop}"` : ''} data-name="${esc(it.name)}"
       style="left:${p.c * g.cw + 4}px;top:${p.r * g.ch + 6}px">
       <div class="di-img">${icon}${n?.ext === 'lnk' ? '<span class="lnk-arrow">↗</span>' : ''}</div>
       <div class="di-label">${esc(it.name)}</div></div>`;
  }).join('');
}

const iconEl = id => shell.iconsEl.querySelector(`.dicon[data-id="${CSS.escape(id)}"]`);
function select(ids, add = false) {
  if (!add) shell.selection.clear();
  ids.forEach(id => shell.selection.add(id));
  shell.iconsEl.querySelectorAll('.dicon').forEach(el => el.classList.toggle('sel', shell.selection.has(el.dataset.id)));
}
const selectedNodes = () => [...shell.selection].map(id => fs.get(id)).filter(Boolean);

function openItem(id) {
  bus.emit('desktop:open', { id });
  if (id === 'sys:thispc') return open('explorer', { folder: 'thispc' });
  if (id === 'sys:bin') return open('explorer', { folder: 'bin' });
  openNode(fs.get(id), 'desktop');
}

function focusDesktop() {
  shell.desktopFocused = true;
  windows.forEach(w => w.el.classList.remove('active'));
  document.activeElement?.blur?.();
  bus.emit('desktop:focus');
}

function wireDesktop() {
  const d = shell.desktop;
  d.addEventListener('pointerdown', e => {
    closeStart();
    focusDesktop();
    const ic = e.target.closest('.dicon');
    if (e.button === 2) {
      if (ic && !shell.selection.has(ic.dataset.id)) select([ic.dataset.id]);
      return;
    }
    if (e.button !== 0) return;
    if (ic) {
      const id = ic.dataset.id;
      if (e.ctrlKey || e.metaKey) { shell.selection.has(id) ? shell.selection.delete(id) : shell.selection.add(id); select([], true); return; }
      if (!shell.selection.has(id)) select([id]);
      const ids = [...shell.selection];
      const fileIds = ids.filter(x => !x.startsWith('sys:'));
      // Drag icons: move into folders / bin, or reposition on the desktop
      if (fileIds.length) {
        startFileDrag(e, fileIds, {
          srcParentId: fs.special.Desktop.id,
          onDesktopMove: (x, y, sx, sy) => moveIcons(ids, x - sx, y - sy),
        });
      } else sysIconDrag(e, ids);
      bus.emit('desktop:select', { ids: [...shell.selection] });
      return;
    }
    // Rubber-band selection on empty desktop
    select([]);
    const band = d.querySelector('.band');
    const R = d.getBoundingClientRect();
    const x0 = e.clientX - R.left, y0 = e.clientY - R.top;
    dragTrack(e, (dx, dy) => {
      const x = Math.min(x0, x0 + dx), y = Math.min(y0, y0 + dy), w = Math.abs(dx), hh = Math.abs(dy);
      Object.assign(band.style, { display: 'block', left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
      const br = band.getBoundingClientRect();
      const ids = [...shell.iconsEl.querySelectorAll('.dicon')].filter(el => {
        const r = el.getBoundingClientRect();
        return r.left < br.right && r.right > br.left && r.top < br.bottom && r.bottom > br.top;
      }).map(el => el.dataset.id);
      select(ids);
    }, () => { band.style.display = 'none'; if (shell.selection.size) bus.emit('desktop:select', { ids: [...shell.selection] }); }, 4);
  });

  onDouble(d, '.dicon', el => openItem(el.dataset.id));

  d.addEventListener('contextmenu', e => {
    e.preventDefault();
    const ic = e.target.closest('.dicon');
    if (ic) return iconMenu(e, ic.dataset.id);
    desktopMenu(e);
  });
  new ResizeObserver(() => renderIcons()).observe(d);
}

function sysIconDrag(e, ids) {
  // System icons (This PC, Recycle Bin) can only be moved around the desktop.
  const sx = e.clientX, sy = e.clientY;
  dragTrack(e, () => {}, (ev, moved) => { if (moved) moveIcons(ids, ev.clientX - sx, ev.clientY - sy); }, 6);
}

function moveIcons(ids, dx, dy) {
  const g = grid();
  const lead = shell.pos[ids[0]];
  if (!lead) return;
  const dc = Math.round(dx / g.cw), dr = Math.round(dy / g.ch);
  if (!dc && !dr) return;
  const others = new Map(Object.entries(shell.pos).filter(([id]) => !ids.includes(id)).map(([id, p]) => [p.c + ',' + p.r, id]));
  ids.forEach(id => {
    const p = shell.pos[id];
    if (!p) return;
    const np = { c: Math.max(0, Math.min(g.cols - 1, p.c + dc)), r: Math.max(0, Math.min(g.rows - 1, p.r + dr)) };
    const clash = others.get(np.c + ',' + np.r);
    if (clash) shell.pos[clash] = { ...p };
    shell.pos[id] = np;
  });
  renderIcons();
  bus.emit('desktop:iconmove', { ids });
}

function startRename(id) {
  const n = fs.get(id);
  const el = iconEl(id);
  if (!n || !el) return;
  inlineRename(el.querySelector('.di-label'), n.name, v => {
    if (v == null || v === n.name) return renderIcons();
    const err = fs.rename(n, v);
    if (err) msgBox(null, { title: 'Rename', text: err, icon: 'error' });
    renderIcons();
  }, true);
}

function iconMenu(e, id) {
  if (id === 'sys:bin') {
    return showMenu(e.clientX, e.clientY, [
      { id: 'open', label: 'Open', action: () => openItem(id) },
      { id: 'empty', label: 'Empty Recycle Bin', disabled: !fs.bin.length, action: () => emptyBinConfirm() },
      '-', { id: 'properties', label: 'Properties', disabled: true },
    ], { kind: 'desktop-icon' });
  }
  if (id === 'sys:thispc') {
    return showMenu(e.clientX, e.clientY, [
      { id: 'open', label: 'Open', action: () => openItem(id) }, '-', { id: 'properties', label: 'Properties', disabled: true },
    ], { kind: 'desktop-icon' });
  }
  const nodes = selectedNodes();
  showMenu(e.clientX, e.clientY, [
    { id: 'open', label: 'Open', action: () => openItem(id) },
    '-',
    { id: 'cut', label: 'Cut', action: () => copyNodes(nodes, true) },
    { id: 'copy', label: 'Copy', action: () => copyNodes(nodes) },
    '-',
    { id: 'delete', label: 'Delete', action: () => deleteNodes(nodes) },
    { id: 'rename', label: 'Rename', action: () => startRename(id) },
    '-', { id: 'properties', label: 'Properties', disabled: true },
  ], { kind: 'desktop-icon' });
}

export async function emptyBinConfirm(owner = null) {
  if (!fs.bin.length) return;
  const n = fs.bin.length;
  const a = await msgBox(owner, { title: 'Delete Multiple Items', text: n === 1 ? `Are you sure you want to permanently delete this item?` : `Are you sure you want to permanently delete these ${n} items?`, icon: 'warn', buttons: ['Yes', 'No'] });
  if (a === 'Yes') fs.emptyBin();
}

function desktopMenu(e) {
  const desk = fs.special.Desktop;
  showMenu(e.clientX, e.clientY, [
    { id: 'view', label: 'View', sub: [{ label: 'Large icons', disabled: true }, { label: 'Medium icons', checked: true }, { label: 'Small icons', disabled: true }] },
    { id: 'sort', label: 'Sort by', sub: [{ id: 'sortname', label: 'Name', action: () => { shell.pos = {}; renderIcons(); } }] },
    { id: 'refresh', label: 'Refresh', action: () => { renderIcons(); bus.emit('desktop:refresh'); } },
    '-',
    { id: 'paste', label: 'Paste', disabled: !canPaste(), action: () => pasteInto(desk) },
    '-',
    { id: 'new', label: 'New', sub: newSubmenu(desk, n => { renderIcons(); select([n.id]); startRename(n.id); }) },
    '-',
    { id: 'display', label: 'Display settings', icon: 'settings', action: () => open('settings', { page: 'display' }) },
    { id: 'personalize', label: 'Personalize', icon: 'settings', action: () => open('settings', { page: 'personalize' }) },
  ], { kind: 'desktop' });
}

function desktopKeys(e) {
  const k = e.key;
  const nodes = selectedNodes();
  const ctrl = e.ctrlKey || e.metaKey;
  if (k === 'Delete' && nodes.length) { deleteNodes(nodes); return true; }
  if (k === 'F2' && nodes.length === 1) { startRename(nodes[0].id); return true; }
  if (k === 'Enter' && shell.selection.size) { [...shell.selection].forEach(openItem); return true; }
  if (k === 'F5') { renderIcons(); return true; }
  if (ctrl && k.toLowerCase() === 'a') { select(desktopItems().map(i => i.id)); return true; }
  if (ctrl && k.toLowerCase() === 'c' && nodes.length) { copyNodes(nodes); return true; }
  if (ctrl && k.toLowerCase() === 'x' && nodes.length) { copyNodes(nodes, true); return true; }
  if (ctrl && k.toLowerCase() === 'v') { pasteInto(fs.special.Desktop); return true; }
  if (ctrl && e.shiftKey && k.toLowerCase() === 'n') { const n = fs.mkdir(fs.special.Desktop); select([n.id]); startRename(n.id); return true; }
  return false;
}

/* ---------------- Taskbar ---------------- */
function wireTaskbar() {
  const tb = shell.taskbar;
  tb.querySelector('.tb-start').addEventListener('click', () => toggleStart());
  tb.querySelector('.tb-showdesk').addEventListener('click', () => showDesktop());
  tb.querySelector('.tray-desk').addEventListener('click', () => shell.onDeskToggle?.());
  const search = tb.querySelector('.tb-search input');
  search.addEventListener('focus', () => openStart(true));
  search.addEventListener('input', () => renderStart(search.value));
  search.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { shell.start.querySelector('.sr-item')?.click(); }
    if (e.key === 'Escape') closeStart();
  });
  tb.querySelector('.tb-apps').addEventListener('click', e => {
    const b = e.target.closest('.tb-app');
    if (!b) return;
    closeStart();
    const app = b.dataset.app;
    const ws = (taskbarGroups()[app] || []);
    bus.emit('taskbar:click', { app });
    if (!ws.length) { open(app); return; }
    if (ws.length === 1) {
      const w = ws[0];
      if (activeWindow() === w && !w.minimized) w.minimize(); else w.restore();
      return;
    }
    const r = b.getBoundingClientRect();
    showMenu(r.left, r.top - 10 - ws.length * 40, ws.map(w => ({ id: 'win', label: w.title, icon: w.icon, action: () => w.restore() })), { kind: 'taskbar-list' });
  });
  tb.querySelector('.tb-apps').addEventListener('contextmenu', e => {
    e.preventDefault();
    const b = e.target.closest('.tb-app');
    if (!b) return;
    const app = b.dataset.app, def = appDef(app);
    const ws = taskbarGroups()[app] || [];
    const pinned = shell.pinned.includes(app);
    const r = b.getBoundingClientRect();
    showMenu(r.left, r.top - 150, [
      { id: 'openapp', label: def.title, icon: def.icon, action: () => open(app) },
      { id: 'pin', label: pinned ? 'Unpin from taskbar' : 'Pin to taskbar', action: () => { shell.pinned = pinned ? shell.pinned.filter(a => a !== app) : [...shell.pinned, app]; renderTaskbar(); bus.emit('taskbar:pin', { app, pinned: !pinned }); } },
      ws.length ? { id: 'closewin', label: ws.length > 1 ? 'Close all windows' : 'Close window', action: () => ws.forEach(w => w.close()) } : null,
    ], { kind: 'taskbar' });
  });
}

export function renderTaskbar() {
  if (!shell.taskbar) return;
  const groups = taskbarGroups();
  const act = activeWindow();
  const apps = [...shell.pinned, ...Object.keys(groups).filter(a => !shell.pinned.includes(a))];
  shell.taskbar.querySelector('.tb-apps').innerHTML = apps.map(a => {
    const def = appDef(a);
    if (!def) return '';
    const ws = groups[a] || [];
    const isAct = act && act.app.split(':')[0] === a && !shell.desktopFocused;
    return `<button class="tb-app ${ws.length ? 'running' : ''} ${ws.length > 1 ? 'multi' : ''} ${isAct ? 'active' : ''}" data-app="${a}" title="${esc(ws[0]?.title || def.title)}">${ICONS[def.icon] || ''}</button>`;
  }).join('');
}

function tickClock() {
  const d = new Date();
  const c = shell.taskbar?.querySelector('.tb-clock');
  if (!c) return;
  c.querySelector('.t').textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  c.querySelector('.d').textContent = `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

/* ---------------- Start menu and search ---------------- */
const START_APPS = ['calculator', 'excel', 'explorer', 'firefox', 'notepad', 'photos', 'scan', 'settings', 'word'];
const TILES = ['word', 'excel', 'firefox', 'explorer', 'photos', 'notepad', 'scan', 'settings'];

export function toggleStart() { shell.startOpen ? closeStart() : openStart(); }
export function openStart(searching = false) {
  closeMenus();
  shell.startOpen = true;
  shell.start.classList.remove('hidden');
  shell.taskbar.querySelector('.tb-start').classList.add('on');
  renderStart(searching ? shell.taskbar.querySelector('.tb-search input').value : '');
  bus.emit('start:open');
}
export function closeStart() {
  if (!shell.startOpen) return;
  shell.startOpen = false;
  shell.start.classList.add('hidden');
  shell.taskbar.querySelector('.tb-start').classList.remove('on');
  const s = shell.taskbar.querySelector('.tb-search input');
  s.value = '';
  s.blur();
  bus.emit('start:close');
}

function renderStart(q = '') {
  const el = shell.start;
  q = q.trim().toLowerCase();
  if (q) {
    const apps = allApps().filter(a => START_APPS.includes(a.id) && (a.title.toLowerCase().includes(q) || (a.keywords || '').includes(q)));
    const files = fs.all().filter(n => n.type !== 'folder' || !n.protected).filter(n => n.parent !== null && n.name.toLowerCase().includes(q)).slice(0, 8);
    el.innerHTML = `<div class="start-search"><div class="ss-head">Best match</div>
      ${apps.map(a => `<div class="sr-item" data-app="${a.id}">${ICONS[a.icon]}<div><b>${esc(a.title)}</b><small>App</small></div></div>`).join('')}
      ${files.length ? '<div class="ss-head">Documents and folders</div>' : ''}
      ${files.map(n => `<div class="sr-item" data-node="${n.id}">${iconFor(n)}<div><b>${esc(n.name)}</b><small>${esc(fs.path(n))}</small></div></div>`).join('')}
      ${!apps.length && !files.length ? `<div class="ss-none">No results for "${esc(q)}"</div>` : ''}</div>`;
    bus.emit('start:search', { q });
  } else {
    const list = START_APPS.map(id => appDef(id)).filter(Boolean).sort((a, b) => a.title.localeCompare(b.title));
    let letter = '';
    el.innerHTML = `
      <div class="sm-rail">
        <button class="sm-r" title="${esc(fs.user)}">${ICONS.user}</button>
        <div class="sm-grow"></div>
        <button class="sm-r" data-open="Documents" title="Documents">${ICONS.folderDocs}</button>
        <button class="sm-r" data-open="Pictures" title="Pictures">${ICONS.folderPics}</button>
        <button class="sm-r" data-app="settings" title="Settings">${ICONS.settings}</button>
        <button class="sm-r sm-power" title="Power">${ICONS.power}</button>
      </div>
      <div class="sm-list">${list.map(a => {
        const L = a.title[0].toUpperCase();
        const head = L !== letter ? `<div class="sm-letter">${(letter = L)}</div>` : '';
        return `${head}<div class="sm-app" data-app="${a.id}">${ICONS[a.icon]}<span>${esc(a.title)}</span></div>`;
      }).join('')}</div>
      <div class="sm-tiles"><div class="sm-th">Productivity</div><div class="tiles">${TILES.map(id => appDef(id)).filter(Boolean).map(a => `<div class="tile t-${a.id}" data-app="${a.id}">${ICONS[a.icon]}<span>${esc(a.title)}</span></div>`).join('')}</div></div>`;
  }
  el.onclick = e => {
    const t = e.target.closest('[data-app],[data-node],[data-open],.sm-power');
    if (!t) return;
    if (t.classList.contains('sm-power')) {
      const r = t.getBoundingClientRect();
      showMenu(r.right, r.top - 90, [
        { id: 'sleep', label: 'Sleep', action: () => msgBox(null, { title: 'PC Academy', text: 'In PC Academy the computer stays on.\nUse "Leave for now" in the lesson panel when you want to stop.' }) },
        { id: 'shutdown', label: 'Shut down', action: () => msgBox(null, { title: 'PC Academy', text: 'In PC Academy the computer stays on.\nUse "Leave for now" in the lesson panel when you want to stop.' }) },
        { id: 'restart', label: 'Restart', disabled: true },
      ], { kind: 'power' });
      return;
    }
    closeStart();
    if (t.dataset.app) { bus.emit('start:launch', { app: t.dataset.app }); open(t.dataset.app); }
    else if (t.dataset.node) openNode(fs.get(t.dataset.node), 'search');
    else if (t.dataset.open) open('explorer', { folder: fs.special[t.dataset.open].id });
  };
}
document.addEventListener('pointerdown', e => {
  if (shell.startOpen && !e.target.closest('#startmenu') && !e.target.closest('.tb-start') && !e.target.closest('.tb-search')) closeStart();
}, true);

/* ---------------- Keyboard ---------------- */
let metaAlone = false;
let altTab = null;

function onKeyDown(e) {
  if (shell.locked || !shell.root || !document.body.classList.contains('in-os')) return;
  if (shell.keyHook && shell.keyHook(e)) { e.preventDefault(); return; }
  const k = e.key;
  if (k === 'Meta' || k === 'OS') { metaAlone = true; return; }
  metaAlone = false;

  // Alt+Tab
  if (e.altKey && k === 'Tab') {
    e.preventDefault();
    const list = windows.filter(w => !w.closed && !w.isDialog).sort((a, b) => b.z - a.z);
    if (!list.length) return;
    if (!altTab) altTab = { list, i: 0 };
    altTab.i = (altTab.i + (e.shiftKey ? -1 : 1) + list.length) % list.length;
    renderAltTab();
    return;
  }
  if (e.altKey && k === 'F4') {
    e.preventDefault();
    const w = activeWindow();
    if (w && !shell.desktopFocused) { bus.emit('key:altf4', { app: w.app }); w.close(); }
    return;
  }
  if ((e.ctrlKey && k === 'Escape')) { e.preventDefault(); toggleStart(); return; }
  if (e.metaKey && !e.ctrlKey) {
    const lk = k.toLowerCase();
    if (lk === 'd') { e.preventDefault(); showDesktop(); return; }
    if (lk === 'e') { e.preventDefault(); open('explorer', { folder: 'thispc' }); bus.emit('key:wine'); return; }
    const w = activeWindow();
    if (w && !shell.desktopFocused) {
      if (k === 'ArrowUp') { e.preventDefault(); w.maximize(); return; }
      if (k === 'ArrowDown') { e.preventDefault(); w.maximized ? w.unmaximize() : w.minimize(); return; }
      if (k === 'ArrowLeft') { e.preventDefault(); w.snap('left'); return; }
      if (k === 'ArrowRight') { e.preventDefault(); w.snap('right'); return; }
    }
  }
  if (shell.startOpen) {
    if (k === 'Escape') { e.preventDefault(); closeStart(); return; }
    const s = shell.taskbar.querySelector('.tb-search input');
    if (document.activeElement !== s && k.length === 1 && !e.ctrlKey && !e.metaKey) { s.focus(); return; }
    return;
  }
  if (k === 'Escape' && document.querySelector('.ctxmenu')) { e.preventDefault(); closeMenus(); return; }
  if (document.activeElement?.classList.contains('rename-box')) return;

  const w = activeWindow();
  if (w && !shell.desktopFocused) {
    if (w.onKeyDown && w.onKeyDown(e)) { e.preventDefault(); e.stopPropagation(); return; }
    // Tab moves focus inside Safari; keep it inside the window instead.
    if (k === 'Tab' && !isEditable(document.activeElement)) e.preventDefault();
    return;
  }
  if (!isEditable(document.activeElement) && desktopKeys(e)) { e.preventDefault(); return; }
}

function onKeyUp(e) {
  if (shell.locked || !document.body.classList.contains('in-os')) return;
  if ((e.key === 'Meta' || e.key === 'OS') && metaAlone) {
    metaAlone = false;
    toggleStart();
  }
  if (e.key === 'Alt' && altTab) {
    const w = altTab.list[altTab.i];
    altTab = null;
    shell.root.querySelector('#alttab').classList.add('hidden');
    if (w) { w.restore(); bus.emit('key:alttab', { app: w.app }); }
  }
}

function renderAltTab() {
  const el = shell.root.querySelector('#alttab');
  el.classList.remove('hidden');
  el.innerHTML = altTab.list.map((w, i) => `<div class="at-item ${i === altTab.i ? 'sel' : ''}">${ICONS[w.icon] || ''}<span>${esc(w.title)}</span></div>`).join('');
}

export function resetShell() {
  shell.selection.clear();
  shell.pos = {};
  shell.pinned = ['explorer', 'firefox', 'word', 'excel'];
  closeStart();
  renderIcons();
  renderTaskbar();
}
