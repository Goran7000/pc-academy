// Window manager: open, move, resize, minimise, maximise, snap and close windows.
import { bus } from './core.js';
import { h, esc, dragTrack, clamp, uid } from '../util.js';
import { ICONS } from '../icons.js';

const apps = {};
export function registerApp(id, def) { apps[id] = { id, ...def }; }
export function appDef(id) { return apps[id]; }
export function allApps() { return Object.values(apps); }

let layer = null;      // element holding windows
let zTop = 10;
let deskFocus = true;  // the desktop (not a window) has the keyboard
bus.on('desktop:focus', () => { deskFocus = true; });
export const windows = []; // open windows, in creation order
let snapEl = null;

export function initWM(el) {
  layer = el;
  snapEl = h('<div class="snap-preview"></div>');
  layer.appendChild(snapEl);
}

const area = () => layer.getBoundingClientRect();
export const activeWindow = () => windows.filter(w => !w.minimized && !w.closed).sort((a, b) => b.z - a.z)[0] || null;
export const findWindows = app => windows.filter(w => w.app === app && !w.closed);
export const isOpen = app => findWindows(app).length > 0;

export function open(appId, opts = {}) {
  const def = apps[appId];
  if (!def) throw new Error('Unknown app ' + appId);
  if (def.single && !opts.newWindow) {
    const ex = findWindows(appId)[0];
    if (ex) { ex.restore(); ex.focus(); def.reopen?.(ex, opts); return ex; }
  }
  const A = area();
  // Bigger text means bigger windows too (up to the screen size).
  const sc = Math.max(1, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1);
  const w = Math.min((def.width || 820) * sc, A.width - 40);
  const hgt = Math.min((def.height || 560) * sc, A.height - 30);
  const n = windows.filter(x => !x.closed).length;
  const win = new Win({
    app: appId, title: def.title, icon: def.icon,
    x: Math.max(10, (A.width - w) / 2 - 60 + (n % 6) * 30), y: Math.max(6, (A.height - hgt) / 2 - 40 + (n % 6) * 26),
    w, h: hgt, titleClass: def.titleClass || '', resizable: def.resizable !== false,
  });
  windows.push(win);
  def.create(win, opts);
  if (opts.maximized || def.maximized) win.maximize(true);
  win.focus();
  bus.emit('app:open', { app: appId, win: win.id, opts });
  bus.emit('wm:change');
  return win;
}

class Win {
  constructor({ app, title, icon, x, y, w, h: hh, titleClass, resizable }) {
    Object.assign(this, { id: uid('w'), app, title, icon, x, y, w, h: hh, minimized: false, maximized: false, closed: false, z: ++zTop, resizable });
    this.el = h(`<div class="win ${titleClass}" role="dialog">
      <div class="titlebar">
        <span class="ticon">${ICONS[icon] || ''}</span><span class="ttitle"></span>
        <div class="tbtns">
          <button class="tb tmin" title="Minimize" tabindex="-1"><svg viewBox="0 0 10 10"><path d="M0 5h10" stroke="currentColor"/></svg></button>
          <button class="tb tmax" title="Maximize" tabindex="-1"><svg viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="currentColor"/></svg></button>
          <button class="tb tclose" title="Close" tabindex="-1"><svg viewBox="0 0 10 10"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor"/></svg></button>
        </div>
      </div>
      <div class="wbody"></div>
      ${resizable ? ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map(d => `<div class="rz rz-${d}" data-d="${d}"></div>`).join('') : ''}
    </div>`);
    this.body = this.el.querySelector('.wbody');
    this.titleEl = this.el.querySelector('.ttitle');
    this.setTitle(title);
    layer.appendChild(this.el);
    this.place();
    this.wire();
  }

  setTitle(t) { this.title = t; this.titleEl.textContent = t; bus.emit('wm:change'); }
  setIcon(name) { this.icon = name; this.el.querySelector('.ticon').innerHTML = ICONS[name] || ''; bus.emit('wm:change'); }

  place() {
    const s = this.el.style;
    if (this.maximized) {
      s.left = '0px'; s.top = '0px'; s.width = '100%'; s.height = '100%';
    } else {
      s.left = this.x + 'px'; s.top = this.y + 'px'; s.width = this.w + 'px'; s.height = this.h + 'px';
    }
    s.zIndex = this.z;
    s.display = this.minimized ? 'none' : '';
    this.el.classList.toggle('maxed', this.maximized);
  }

  wire() {
    const tb = this.el.querySelector('.titlebar');
    this.el.addEventListener('pointerdown', () => this.focus(), true);
    this.el.querySelector('.tmin').onclick = e => { e.stopPropagation(); this.minimize(); };
    this.el.querySelector('.tmax').onclick = e => { e.stopPropagation(); this.toggleMax(); };
    this.el.querySelector('.tclose').onclick = e => { e.stopPropagation(); this.close(); };

    let lastClick = 0;
    tb.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('.tbtns') || e.target.closest('.no-drag')) return;
      const now = performance.now();
      if (now - lastClick < 450) { lastClick = 0; if (this.resizable) this.toggleMax(); return; }
      lastClick = now;
      const A = area();
      let sx = this.x, sy = this.y;
      const wasMax = this.maximized;
      let snap = null;
      dragTrack(e, (dx, dy, ev) => {
        if (this.maximized) {
          // Dragging a maximized window pops it back to normal size under the pointer.
          const ratio = (ev.clientX - A.left) / A.width;
          this.maximized = false;
          sx = ev.clientX - A.left - this.w * ratio - dx;
          sy = 0 - dy;
        }
        this.x = clamp(sx + dx, -this.w + 120, A.width - 120);
        this.y = clamp(sy + dy, 0, A.height - 40);
        this.place();
        const px = ev.clientX - A.left, py = ev.clientY - A.top;
        snap = !this.resizable ? null : px <= 4 ? 'left' : px >= A.width - 4 ? 'right' : py <= 2 ? 'max' : null;
        this.showSnap(snap);
      }, (ev, moved) => {
        this.showSnap(null);
        if (moved && snap) this.snap(snap);
        if (moved) bus.emit('win:moved', { app: this.app, win: this.id, wasMax });
      }, 3);
    });

    this.el.querySelectorAll('.rz').forEach(r => r.addEventListener('pointerdown', e => {
      if (e.button !== 0 || this.maximized) return;
      e.stopPropagation();
      const d = r.dataset.d;
      const o = { x: this.x, y: this.y, w: this.w, h: this.h };
      const minW = 320, minH = 200;
      dragTrack(e, (dx, dy) => {
        if (d.includes('e')) this.w = Math.max(minW, o.w + dx);
        if (d.includes('s')) this.h = Math.max(minH, o.h + dy);
        if (d.includes('w')) { const nw = Math.max(minW, o.w - dx); this.x = o.x + (o.w - nw); this.w = nw; }
        if (d.includes('n')) { const nh = Math.max(minH, o.h - dy); this.y = Math.max(0, o.y + (o.h - nh)); this.h = nh; }
        this.place();
        this.onResize?.();
      }, () => bus.emit('win:resized', { app: this.app, win: this.id, w: this.w, h: this.h }));
    }));
  }

  showSnap(where) {
    if (!where) { snapEl.style.display = 'none'; return; }
    const A = area();
    Object.assign(snapEl.style, { display: 'block', top: '0', height: '100%', left: where === 'right' ? '50%' : '0', width: where === 'max' ? '100%' : '50%' });
    snapEl.style.zIndex = zTop + 1;
  }

  snap(where) {
    const A = area();
    if (where === 'max') return this.maximize();
    this.maximized = false;
    this.x = where === 'left' ? 0 : A.width / 2; this.y = 0; this.w = A.width / 2; this.h = A.height;
    this.place();
    this.onResize?.();
    bus.emit('win:snap', { app: this.app, win: this.id, where });
  }

  focus() {
    if (this.closed) return;
    if (this.blockedBy && !this.blockedBy.closed) { this.blockedBy.focus(); return; }
    const was = activeWindow();
    this.z = ++zTop;
    this.place();
    windows.forEach(w => w.el.classList.toggle('active', w === this));
    if (was !== this || deskFocus) { deskFocus = false; bus.emit('win:focus', { app: this.app, win: this.id }); bus.emit('wm:change'); }
    this.onFocus?.();
    if (this.children) this.children.filter(c => !c.closed).forEach(c => { c.z = ++zTop; c.place(); });
  }

  minimize() {
    this.minimized = true;
    this.place();
    this.children?.forEach(c => { if (!c.closed) { c.minimized = true; c.place(); } });
    windows.forEach(w => w.el.classList.remove('active'));
    const next = activeWindow();
    if (next) next.focus();
    bus.emit('win:min', { app: this.app, win: this.id });
    bus.emit('wm:change');
  }

  restore() {
    if (this.minimized) {
      this.minimized = false;
      this.children?.forEach(c => { if (!c.closed) { c.minimized = false; c.place(); } });
      this.place();
      bus.emit('win:restore', { app: this.app, win: this.id });
    }
    this.focus();
    bus.emit('wm:change');
  }

  maximize(quiet) {
    this.maximized = true;
    this.place();
    this.onResize?.();
    this.el.querySelector('.tmax').title = 'Restore Down';
    this.el.querySelector('.tmax').innerHTML = '<svg viewBox="0 0 10 10"><rect x="2.5" y=".5" width="7" height="7" fill="none" stroke="currentColor"/><rect x=".5" y="2.5" width="7" height="7" fill="var(--tb-bg,#fff)" stroke="currentColor"/></svg>';
    if (!quiet) bus.emit('win:max', { app: this.app, win: this.id });
  }
  unmaximize() {
    this.maximized = false;
    this.place();
    this.onResize?.();
    this.el.querySelector('.tmax').title = 'Maximize';
    this.el.querySelector('.tmax').innerHTML = '<svg viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9" fill="none" stroke="currentColor"/></svg>';
    bus.emit('win:unmax', { app: this.app, win: this.id });
  }
  toggleMax() { if (!this.resizable) return; this.maximized ? this.unmaximize() : this.maximize(); }

  async close(force = false) {
    if (this.closed) return true;
    if (this.blockedBy && !this.blockedBy.closed) { this.blockedBy.focus(); return false; }
    if (!force && this.beforeClose) {
      const ok = await this.beforeClose();
      if (!ok) return false;
    }
    this.closed = true;
    this.children?.forEach(c => c.close(true));
    this.onClose?.();
    this.el.remove();
    const i = windows.indexOf(this);
    if (i >= 0) windows.splice(i, 1);
    if (this.owner) { this.owner.blockedBy = null; this.owner.el.classList.remove('blocked'); this.owner.focus(); }
    else activeWindow()?.focus();
    bus.emit('app:close', { app: this.app, win: this.id });
    bus.emit('wm:change');
    return true;
  }
}

// A dialog window that belongs to another window and blocks it until closed.
export function openDialog(owner, { title, icon = '', width = 460, height = 220, cls = '', resizable = false }) {
  const A = area();
  const ox = owner && !owner.maximized ? owner.x : 0, oy = owner && !owner.maximized ? owner.y : 0;
  const ow = owner ? (owner.maximized ? A.width : owner.w) : A.width, oh = owner ? (owner.maximized ? A.height : owner.h) : A.height;
  const w = Math.min(width, A.width - 20), hh = Math.min(height, A.height - 20);
  const d = new Win({
    app: owner ? owner.app + ':dialog' : 'dialog', title, icon,
    x: clamp(ox + (ow - w) / 2, 0, A.width - w), y: clamp(oy + (oh - hh) / 3, 0, A.height - hh), w, h: hh,
    titleClass: 'dialog ' + cls, resizable,
  });
  d.el.querySelector('.tmin').remove();
  if (!resizable) d.el.querySelector('.tmax').remove();
  d.isDialog = true;
  d.owner = owner || null;
  if (owner) {
    owner.blockedBy = d;
    owner.el.classList.add('blocked');
    (owner.children = owner.children || []).push(d);
  }
  windows.push(d);
  d.focus();
  bus.emit('wm:change');
  return d;
}

export function closeAll() {
  [...windows].forEach(w => w.close(true));
}

// Taskbar helpers
export function taskbarGroups() {
  const groups = {};
  windows.filter(w => !w.closed && !w.isDialog).forEach(w => (groups[w.app] = groups[w.app] || []).push(w));
  return groups;
}
export function showDesktop() {
  const vis = windows.filter(w => !w.closed && !w.minimized && !w.isDialog);
  if (vis.length) { vis.forEach(w => w.minimize()); bus.emit('desktop:show'); }
  else windows.filter(w => !w.closed && !w.isDialog).forEach(w => w.restore());
}

export function escapeHtml(s) { return esc(s); }
