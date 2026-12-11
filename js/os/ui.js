// Shared Windows-style controls: right-click menus, menu bars, message boxes, Save/Open and Print dialogs.
import { bus, fs, devices } from './core.js';
import { openDialog } from './wm.js';
import { h, esc, onDouble, fmtDate } from '../util.js';
import { ICONS, iconFor } from '../icons.js';

/* ---------------- Context menus ---------------- */
let openMenu = null;
export function closeMenus() {
  if (openMenu) { const m = openMenu; openMenu = null; m.close(); }
}
document.addEventListener('pointerdown', e => {
  if (openMenu && !e.target.closest('.ctxmenu') && !e.target.closest('.menubar-item.open')) closeMenus();
}, true);

export function showMenu(x, y, items, { kind = 'context', onClose, minWidth } = {}) {
  closeMenus();
  const root = document.getElementById('menus');
  const stack = [];
  const build = (list, px, py, level) => {
    const m = h(`<div class="ctxmenu" data-kind="${kind}" style="min-width:${minWidth || 220}px"></div>`);
    list.filter(Boolean).forEach(it => {
      if (it === '-') { m.appendChild(h('<div class="msep"></div>')); return; }
      const el = h(`<div class="mitem ${it.disabled ? 'disabled' : ''}" data-mid="${esc(it.id || it.label)}">
        <span class="mic">${it.checked ? '✓' : it.icon ? (ICONS[it.icon] || it.icon) : ''}</span>
        <span class="mlabel">${esc(it.label)}</span>
        <span class="mkey">${esc(it.shortcut || '')}</span>
        <span class="marrow">${it.sub ? '›' : ''}</span></div>`);
      el.addEventListener('pointerenter', () => {
        while (stack.length > level + 1) stack.pop().remove();
        if (it.sub && !it.disabled) {
          const r = el.getBoundingClientRect();
          const sm = build(it.sub, r.right - 2, r.top - 4, level + 1);
          stack.push(sm);
          bus.emit('menu:sub', { id: it.id || it.label, kind });
        }
      });
      el.addEventListener('click', e => {
        e.stopPropagation();
        if (it.disabled) return;
        if (it.sub) { el.dispatchEvent(new Event('pointerenter')); return; }
        closeMenus();
        bus.emit('menu:pick', { id: it.id || it.label, kind });
        it.action?.();
      });
      m.appendChild(el);
    });
    root.appendChild(m);
    const r = m.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    m.style.left = Math.max(0, px + r.width > vw ? (level ? px - r.width * 2 + 4 : vw - r.width - 2) : px) + 'px';
    m.style.top = Math.max(0, py + r.height > vh ? vh - r.height - 2 : py) + 'px';
    return m;
  };
  stack.push(build(items, x, y, 0));
  openMenu = { close: () => { stack.forEach(s => s.remove()); onClose?.(); bus.emit('menu:close', { kind }); } };
  bus.emit('menu:open', { kind });
}

// A row of menus like "File  Edit  Format  View  Help".
export function menubar(el, menus) {
  el.classList.add('menubar');
  menus.forEach(menu => {
    const b = h(`<div class="menubar-item" data-menu="${esc(menu.label)}">${esc(menu.label)}</div>`);
    const openIt = () => {
      el.querySelectorAll('.menubar-item').forEach(x => x.classList.remove('open'));
      b.classList.add('open');
      const r = b.getBoundingClientRect();
      showMenu(r.left, r.bottom, typeof menu.items === 'function' ? menu.items() : menu.items, {
        kind: 'menubar:' + menu.label, onClose: () => b.classList.remove('open'),
      });
      bus.emit('menubar:open', { menu: menu.label });
    };
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (b.classList.contains('open')) closeMenus(); else openIt(); });
    b.addEventListener('pointerenter', () => { if (el.querySelector('.menubar-item.open') && !b.classList.contains('open')) openIt(); });
    el.appendChild(b);
  });
}

/* ---------------- Message box ---------------- */
const MB_ICONS = {
  warn: '<svg viewBox="0 0 32 32"><path d="M16 3l14 26H2z" fill="#ffc83d" stroke="#c79400"/><path d="M16 12v8" stroke="#222" stroke-width="2.5"/><circle cx="16" cy="24" r="1.6" fill="#222"/></svg>',
  info: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#1f6fd1"/><path d="M16 14v9" stroke="#fff" stroke-width="3"/><circle cx="16" cy="9.5" r="2" fill="#fff"/></svg>',
  error: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#e81123"/><path d="M11 11l10 10M21 11L11 21" stroke="#fff" stroke-width="3"/></svg>',
  question: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#1f6fd1"/><text x="16" y="22" font-size="17" font-family="Arial" font-weight="700" text-anchor="middle" fill="#fff">?</text></svg>',
};
export function msgBox(owner, { title = 'Windows', text, icon = 'info', buttons = ['OK'], cls = '' }) {
  return new Promise(resolve => {
    const d = openDialog(owner, { title, width: 480, height: 200, cls: 'msgbox ' + cls });
    d.body.innerHTML = `<div class="mb-main"><div class="mb-icon">${MB_ICONS[icon] || ''}</div><div class="mb-text">${esc(text).replace(/\n/g, '<br>')}</div></div>
      <div class="mb-btns">${buttons.map((b, i) => `<button class="btn ${i === 0 ? 'default' : ''}" data-b="${esc(b)}">${esc(b)}</button>`).join('')}</div>`;
    let done = false;
    const finish = v => { if (done) return; done = true; d.close(true); bus.emit('msgbox:answer', { title, answer: v }); resolve(v); };
    d.body.querySelectorAll('button').forEach(b => (b.onclick = () => finish(b.dataset.b)));
    d.beforeClose = async () => { if (!done) { done = true; bus.emit('msgbox:answer', { title, answer: buttons.includes('Cancel') ? 'Cancel' : buttons[buttons.length - 1] }); resolve(buttons.includes('Cancel') ? 'Cancel' : buttons[buttons.length - 1]); } return true; };
    d.onKeyDown = e => {
      if (e.key === 'Enter') { finish(buttons[0]); return true; }
      if (e.key === 'Escape') { finish(buttons.includes('Cancel') ? 'Cancel' : buttons[buttons.length - 1]); return true; }
      return false;
    };
    // Size to content
    requestAnimationFrame(() => {
      const need = d.body.scrollHeight + 40;
      if (need > d.h) { d.h = need; d.place(); }
    });
    bus.emit('msgbox:open', { title, text });
    setTimeout(() => d.body.querySelector('button')?.focus(), 30);
  });
}

/* ---------------- Inline rename (Explorer, desktop) ---------------- */
export function inlineRename(labelEl, initial, onDone, selectAll = false) {
  const ta = h(`<textarea class="rename-box" spellcheck="false" autocorrect="off" autocapitalize="off"></textarea>`);
  ta.value = initial;
  labelEl.style.visibility = 'hidden';
  labelEl.parentElement.appendChild(ta);
  ta.focus();
  ta.setSelectionRange(0, selectAll ? initial.length : initial.length);
  let finished = false;
  const done = ok => {
    if (finished) return;
    finished = true;
    const v = ta.value.replace(/\n/g, '');
    ta.remove();
    labelEl.style.visibility = '';
    onDone(ok ? v : null);
  };
  ta.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); done(true); }
    if (e.key === 'Escape') { e.preventDefault(); done(false); }
  });
  ta.addEventListener('blur', () => done(true));
  ta.addEventListener('pointerdown', e => e.stopPropagation());
  bus.emit('rename:start', { initial });
  return ta;
}

/* ---------------- Save As / Open dialog ---------------- */
function navTree() {
  return [
    { label: 'Quick access', head: true },
    ...['Desktop', 'Downloads', 'Documents', 'Pictures'].map(s => ({ label: s, id: fs.special[s].id, icon: fs.special[s].icon, indent: 1 })),
    { label: 'This PC', head: true, id: 'thispc', icon: 'thispc' },
    ...['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Videos'].map(s => ({ label: s, id: fs.special[s].id, icon: fs.special[s].icon, indent: 1 })),
    { label: 'Local Disk (C:)', id: fs.root.id, icon: 'drive', indent: 1 },
  ];
}

export function fileDialog(owner, { mode = 'save', title, defaultName = '', types = [], start }) {
  return new Promise(resolve => {
    const d = openDialog(owner, { title: title || (mode === 'save' ? 'Save As' : mode === 'folder' ? 'Select Folder' : 'Open'), width: 800, height: 560, cls: 'filedlg' + (mode === 'folder' ? ' folder-mode' : ''), resizable: true });
    if (mode === 'folder') types = [{ label: 'Folders', ext: '__none__' }];
    let cur = fs.byPath(start) || fs.special.Documents;
    const hist = [];
    let typeIdx = 0;
    d.body.innerHTML = `
      <div class="fd-top">
        <button class="navb fd-back" title="Back">←</button><button class="navb fd-up" title="Up">↑</button>
        <div class="addr fd-addr"></div>
        <div class="fd-search"><input placeholder="Search" disabled></div>
      </div>
      <div class="fd-bar"><button class="fd-newfolder">New folder</button></div>
      <div class="fd-main">
        <div class="navpane fd-nav"></div>
        <div class="fd-list filelist details"></div>
      </div>
      <div class="fd-bottom">
        <label>${mode === 'folder' ? 'Folder:' : 'File name:'}</label><input class="fd-name" spellcheck="false" autocorrect="off" autocapitalize="off" ${mode === 'folder' ? 'readonly' : ''}>
        <label>${mode === 'save' ? 'Save as type:' : mode === 'folder' ? '' : 'File type:'}</label><select class="fd-type" ${mode === 'folder' ? 'style="visibility:hidden"' : ''}>${types.map((t, i) => `<option value="${i}">${esc(t.label)}</option>`).join('')}</select>
        <div class="fd-btns"><button class="btn default fd-ok">${mode === 'save' ? 'Save' : mode === 'folder' ? 'Select Folder' : 'Open'}</button><button class="btn fd-cancel">Cancel</button></div>
      </div>`;
    const $ = s => d.body.querySelector(s);
    const nameIn = $('.fd-name');
    nameIn.value = defaultName;
    const nav = $('.fd-nav');
    nav.innerHTML = navTree().map(n => n.head && !n.id ? `<div class="nav-head">${n.label}</div>`
      : `<div class="nav-item ${n.indent ? 'ind' : ''}" data-id="${n.id}" data-label="${esc(n.label)}">${ICONS[n.icon] || ''}<span>${esc(n.label)}</span></div>`).join('');

    const list = $('.fd-list');
    const render = () => {
      const crumbs = cur === 'thispc' ? [{ label: 'This PC', id: 'thispc' }] : fs.crumbs(cur);
      $('.fd-addr').innerHTML = crumbs.map(c => `<span class="crumb" data-id="${c.id}">${esc(c.label)}</span>`).join('<span class="csep">›</span>');
      nav.querySelectorAll('.nav-item').forEach(x => x.classList.toggle('sel', cur !== 'thispc' && x.dataset.id === cur.id));
      const ext = types[typeIdx]?.ext;
      let items;
      if (cur === 'thispc') items = [...Object.values(fs.special), fs.root];
      else items = fs.children(cur).filter(n => n.type === 'folder' || !ext || ext === '*' || (Array.isArray(ext) ? ext.includes(n.ext) : n.ext === ext));
      list.innerHTML = `<div class="fl-head"><span>Name</span><span>Date modified</span><span>Type</span></div>` +
        (items.length ? items.map(n => `<div class="fl-item" data-id="${n.id}">${iconFor(n)}<span class="fl-name">${esc(n.name)}</span><span>${n.type === 'file' ? fmtDate(n.modified) : ''}</span><span>${esc(fs.typeName(n))}</span></div>`).join('')
          : '<div class="fl-empty">No items match your search.</div>');
      if (mode === 'folder') nameIn.value = cur === 'thispc' ? '' : cur.name;
      bus.emit('filedlg:nav', { mode, folder: cur === 'thispc' ? 'thispc' : cur.id });
    };
    const go = n => { hist.push(cur); cur = n; render(); };
    nav.addEventListener('click', e => {
      const it = e.target.closest('.nav-item');
      if (!it) return;
      go(it.dataset.id === 'thispc' ? 'thispc' : fs.get(it.dataset.id));
    });
    $('.fd-addr').addEventListener('click', e => {
      const c = e.target.closest('.crumb');
      if (c) go(c.dataset.id === 'thispc' ? 'thispc' : fs.get(c.dataset.id));
    });
    $('.fd-back').onclick = () => { if (hist.length) { cur = hist.pop(); render(); } };
    $('.fd-up').onclick = () => {
      if (cur === 'thispc') return;
      const p = fs.get(cur.parent);
      go(Object.values(fs.special).includes(cur) || !p ? 'thispc' : p);
    };
    list.addEventListener('click', e => {
      const it = e.target.closest('.fl-item');
      list.querySelectorAll('.fl-item').forEach(x => x.classList.toggle('sel', x === it));
      if (!it) return;
      const n = fs.get(it.dataset.id);
      if (n.type === 'file' || mode === 'folder') nameIn.value = n.name;
    });
    onDouble(list, '.fl-item', it => {
      const n = fs.get(it.dataset.id);
      if (n.type === 'folder') go(n);
      else { nameIn.value = n.name; ok(); }
    });
    $('.fd-type').onchange = e => { typeIdx = +e.target.value; render(); };
    $('.fd-newfolder').onclick = () => {
      if (cur === 'thispc') return;
      const f = fs.mkdir(cur);
      render();
      const row = list.querySelector(`[data-id="${f.id}"]`);
      row.classList.add('sel');
      inlineRename(row.querySelector('.fl-name'), f.name, v => { if (v != null) { const err = fs.rename(f, v); if (err) msgBox(d, { title: 'Rename', text: err, icon: 'error' }); } render(); }, true);
    };
    if (mode === 'open') $('.fd-newfolder').style.visibility = 'hidden';
    let done = false;
    const finish = v => { if (done) return; done = true; d.close(true); resolve(v); };
    const ok = async () => {
      let name = nameIn.value.trim();
      const selRow0 = list.querySelector('.fl-item.sel');
      if (mode === 'folder' && cur === 'thispc' && selRow0) { const f = fs.get(selRow0.dataset.id); bus.emit('filedlg:done', { mode, folder: f.id }); finish({ folder: f }); return; }
      if (cur === 'thispc') { msgBox(d, { title: d.title, text: 'Please choose a folder first.', icon: 'info' }); return; }
      const t = types[typeIdx] || {};
      const ext = Array.isArray(t.ext) ? t.ext[0] : t.ext;
      if (mode === 'folder') {
        const selRow = list.querySelector('.fl-item.sel');
        const pick = selRow && fs.get(selRow.dataset.id)?.type === 'folder' ? fs.get(selRow.dataset.id) : cur;
        bus.emit('filedlg:done', { mode, folder: pick.id });
        finish({ folder: pick });
        return;
      }
      if (mode === 'open') {
        const f = fs.children(cur).find(n => n.type === 'file' && (fs.fullName(n).toLowerCase() === name.toLowerCase() || n.name.toLowerCase() === name.toLowerCase()));
        if (!f) { msgBox(d, { title: 'Open', text: `${name || 'That file'}\nFile not found.\nCheck the file name and try again.`, icon: 'warn' }); return; }
        bus.emit('filedlg:done', { mode, folder: cur.id, node: f.id });
        finish({ node: f });
        return;
      }
      if (ext && name.toLowerCase().endsWith('.' + ext)) name = name.slice(0, -(ext.length + 1));
      const err = fs.validName(name);
      if (err) { msgBox(d, { title: 'Save As', text: err, icon: 'error' }); return; }
      const existing = fs.children(cur).find(n => n.type === 'file' && n.name.toLowerCase() === name.toLowerCase() && n.ext === ext);
      if (existing) {
        const a = await msgBox(d, { title: 'Confirm Save As', text: `${fs.fullName(existing)} already exists.\nDo you want to replace it?`, icon: 'warn', buttons: ['Yes', 'No'] });
        if (a !== 'Yes') return;
      }
      bus.emit('filedlg:done', { mode, folder: cur.id, name, ext });
      finish({ folder: cur, name, ext, existing });
    };
    $('.fd-ok').onclick = ok;
    $('.fd-cancel').onclick = () => { bus.emit('filedlg:cancel', { mode }); finish(null); };
    d.beforeClose = async () => { if (!done) { done = true; bus.emit('filedlg:cancel', { mode }); resolve(null); } return true; };
    d.onKeyDown = e => {
      if (e.key === 'Enter' && document.activeElement !== $('.fd-type')) { ok(); return true; }
      if (e.key === 'Escape') { finish(null); return true; }
      return false;
    };
    nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ok(); } });
    render();
    bus.emit('filedlg:open', { mode });
    setTimeout(() => { nameIn.focus(); nameIn.select(); }, 40);
  });
}

/* ---------------- Classic Print dialog (Notepad, Photos) ---------------- */
export function printDialog(owner, { title = 'Print' } = {}) {
  return new Promise(resolve => {
    const d = openDialog(owner, { title, width: 560, height: 440, cls: 'printdlg' });
    let sel = devices.defaultPrinter;
    d.body.innerHTML = `
      <div class="pd-tabs"><span class="sel">General</span></div>
      <fieldset><legend>Select Printer</legend><div class="pd-printers"></div>
        <div class="pd-status"></div></fieldset>
      <div class="pd-row">
        <fieldset><legend>Page Range</legend><label><input type="radio" checked name="pr"> All</label><label><input type="radio" name="pr" disabled> Pages: <input size="6" disabled></label></fieldset>
        <fieldset><legend>Copies</legend><label>Number of copies: <input type="number" class="pd-copies" min="1" max="20" value="1"></label></fieldset>
      </div>
      <div class="mb-btns"><button class="btn default pd-print">Print</button><button class="btn pd-cancel">Cancel</button></div>`;
    const list = d.body.querySelector('.pd-printers');
    const render = () => {
      list.innerHTML = devices.printers.map(p => `<div class="pd-printer ${p.id === sel ? 'sel' : ''}" data-id="${p.id}">${ICONS[p.icon]}<span>${esc(p.name)}</span>${p.id === devices.defaultPrinter ? '<i class="pd-def">✓</i>' : ''}</div>`).join('');
      const p = devices.printer(sel);
      d.body.querySelector('.pd-status').innerHTML = `Status: ${p.status}<br>Location: ${p.pdf ? 'Saves as a PDF file' : 'Home'}`;
    };
    list.addEventListener('click', e => {
      const it = e.target.closest('.pd-printer');
      if (it) { sel = it.dataset.id; render(); bus.emit('print:select', { printer: sel }); }
    });
    let done = false;
    const finish = v => { if (done) return; done = true; d.close(true); resolve(v); };
    d.body.querySelector('.pd-print').onclick = () => finish({ printerId: sel, copies: Math.max(1, +d.body.querySelector('.pd-copies').value || 1) });
    d.body.querySelector('.pd-cancel').onclick = () => finish(null);
    d.beforeClose = async () => { if (!done) { done = true; resolve(null); } return true; };
    d.onKeyDown = e => {
      if (e.key === 'Escape') { finish(null); return true; }
      if (e.key === 'Enter' && document.activeElement?.tagName !== 'INPUT') { d.body.querySelector('.pd-print').click(); return true; }
      return false;
    };
    render();
    bus.emit('printdlg:open', {});
  });
}

// Spinner + message used while "printing" or "scanning".
export function busy(owner, text, ms = 1600) {
  return new Promise(resolve => {
    const d = openDialog(owner, { title: 'Printing', width: 380, height: 150 });
    d.body.innerHTML = `<div class="busy"><div class="spin"></div><div>${esc(text)}</div></div>`;
    setTimeout(() => { d.close(true); resolve(); }, ms);
  });
}
