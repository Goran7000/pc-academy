// Firefox: tabs, address bar, back/forward/reload, bookmarks, downloads, "Save Image As…",
// a print preview with printer choice, a PDF viewer, and the pretend websites (sites.js).
import { bus, fs, clipboard, devices } from '../os/core.js';
import { registerApp, open as openApp, openDialog } from '../os/wm.js';
import { showMenu, msgBox, fileDialog } from '../os/ui.js';
import { handleEditKeys, textMenu, copy, isEditable } from '../os/edit.js';
import { openNode } from '../os/files.js';
import { doPrint } from './docflow.js';
import { ICONS, iconFor, artDataUrl } from '../icons.js';
import { esc, h, fmtSize, uid } from '../util.js';
import { route, newTabPage, SITES, downloadFor } from './sites.js';
import { mountClaude } from './claudesite.js';

export const downloads = []; // newest first: { nodeId, name, at }
const DEFAULT_BOOKMARKS = [
  { url: 'findit.com', title: 'Findit' }, { url: 'homecooking.com', title: 'Home Cooking' },
  { url: 'weathernow.ca', title: 'Weather Now' }, { url: 'claude.ai', title: 'Claude' },
];
export const bookmarks = DEFAULT_BOOKMARKS.map(b => ({ ...b }));
let lastSaveFolder = null;
export function resetFirefox() {
  downloads.length = 0;
  bookmarks.splice(0, bookmarks.length, ...DEFAULT_BOOKMARKS.map(b => ({ ...b })));
  lastSaveFolder = null;
}

// What the person typed → an address. Words with spaces become a Findit search.
export function normalize(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  if (/^about:/i.test(raw)) return raw.toLowerCase();
  if (/^(file|img):/i.test(raw)) return raw;
  const s = raw.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
  const hostPath = s.split('?')[0];
  if (/\s/.test(hostPath) || !/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(hostPath)) return 'findit.com/search?q=' + encodeURIComponent(raw);
  const slash = s.indexOf('/');
  return slash < 0 ? s.toLowerCase() : s.slice(0, slash).toLowerCase() + s.slice(slash);
}

export const fileUrl = node => 'file:///' + encodeURI((fs.path(fs.get(node.parent)) + '\\' + fs.fullName(node)).replace(/\\/g, '/'));
function fileFromUrl(url) {
  try { return fs.byPath(decodeURI(url.replace(/^file:\/\/\//i, '')).replace(/\//g, '\\')); } catch { return null; }
}

function favicon(site, url) {
  if (url?.startsWith('file:')) return `<span class="ff-fav">${ICONS.pdf}</span>`;
  const s = SITES[site];
  if (!s) return `<span class="ff-fav ff-fav-ff"></span>`;
  return `<span class="ff-fav letter" style="background:${s.fav[0]}">${s.fav[1]}</span>`;
}

function filePage(url) {
  const node = fileFromUrl(url);
  if (!node || node.type !== 'file') {
    return { site: 'file', title: 'File not found', cls: 'ff-error', html: `<div class="ff-errbox"><div class="ff-erricon">⚠</div><h1>File not found</h1><p>Firefox can't find the file at ${esc(decodeURI(url))}.</p><ul><li>Check the file name for capitalization or other typing errors.</li><li>Check to see if the file was moved, renamed or deleted.</li></ul></div>` };
  }
  const name = fs.fullName(node);
  if (node.ext === 'pdf') {
    const pages = node.content?.pages || ['<p></p>'];
    return {
      site: 'file', title: name, cls: 'ff-pdf', node,
      html: `<div class="pdfv-bar"><span class="pdfv-name">${esc(name)}</span><span>Page 1 of ${pages.length}</span><span class="pdfv-sp"></span>
          <button class="pdfv-b" data-cmd="print" title="Print (Ctrl+P)">🖨</button><button class="pdfv-b" data-cmd="savepdf" title="Save (Ctrl+S)">💾</button></div>
        <div class="pdfv-pages">${pages.map(p => `<div class="pdf-page">${p}</div>`).join('')}</div>`,
    };
  }
  if (node.content?.art) return imagePage(node.content.art, name);
  if (node.ext === 'txt') return { site: 'file', title: name, cls: 'ff-txt', html: `<pre class="ff-pre">${esc(node.content || '')}</pre>` };
  return { site: 'file', title: name, cls: 'ff-error', html: `<div class="ff-errbox"><h1>${esc(name)}</h1><p>Firefox can't show this kind of file. Open it with ${esc(fs.typeName(node).split(' ')[0])} instead.</p></div>` };
}
function imagePage(art, name) {
  return { site: 'img', title: `${name} (JPEG Image, 640 × 480 pixels)`, cls: 'ff-imgview', html: `<img class="web-img" src="${artDataUrl(art)}" data-art="${art}" data-name="${esc(name.replace(/\.\w+$/, ''))}" draggable="false">` };
}

registerApp('firefox', {
  title: 'Mozilla Firefox', icon: 'firefox', width: 1060, height: 680, titleClass: 'firefox', keywords: 'internet web browser firefox',
  single: true,
  reopen(win, opts) { if (opts.file || opts.url) win.ff.openUrl(opts.file ? fileUrl(fs.get(opts.file)) : normalize(opts.url), { print: opts.print }); },
  create(win, opts) {
    win.el.dataset.app = 'firefox';
    win.body.innerHTML = `
      <div class="ff-tabbar"><div class="ff-tabs"></div><button class="ff-newtab" title="Open a new tab (Ctrl+T)">+</button></div>
      <div class="ff-nav">
        <button class="ff-b ff-back" title="Go back one page (Alt+Left Arrow)">←</button>
        <button class="ff-b ff-fwd" title="Go forward one page (Alt+Right Arrow)">→</button>
        <button class="ff-b ff-reload" title="Reload current page (F5)">↻</button>
        <div class="ff-url"><span class="ff-lock"></span><input class="ff-addr" placeholder="Search with Findit or enter address" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off"><button class="ff-star" title="Bookmark this page (Ctrl+D)">☆</button></div>
        <button class="ff-b ff-dl" title="Downloads">⬇</button>
        <button class="ff-b ff-menu" title="Open application menu">≡</button>
      </div>
      <div class="ff-bookmarks"></div>
      <div class="ff-view"></div>`;
    const $ = s => win.body.querySelector(s);
    const view = $('.ff-view'), addr = $('.ff-addr'), tabsEl = $('.ff-tabs');
    const tabs = [];
    let active = null;
    let closedTabs = [];

    const ctx = { mountClaude: el => mountClaude(el, { win }) };

    /* ---------- tabs ---------- */
    function newTab(url = 'about:newtab', { focus = true, print = false } = {}) {
      const t = { id: uid('t'), hist: [], idx: -1, title: 'New Tab', site: '', url: '', zoom: 100, el: h('<div class="ff-page"></div>') };
      view.appendChild(t.el);
      tabs.push(t);
      load(t, url);
      if (focus) select(t); else renderTabs();
      bus.emit('ff:tab', { action: 'new', win: win.id, count: tabs.length });
      if (print) setTimeout(() => { if (active === t) print_(); }, 300);
      return t;
    }
    function select(t) {
      active = t;
      tabs.forEach(x => x.el.classList.toggle('show', x === t));
      renderTabs();
      updateBar();
      bus.emit('ff:tab', { action: 'select', win: win.id, url: t.url, site: t.site });
    }
    function closeTab(t) {
      const i = tabs.indexOf(t);
      if (i < 0) return;
      if (tabs.length === 1) { win.close(true); return; }
      tabs.splice(i, 1);
      t.el.remove();
      closedTabs.push(t.url);
      if (active === t) select(tabs[Math.min(i, tabs.length - 1)]); else renderTabs();
      bus.emit('ff:tab', { action: 'close', win: win.id, count: tabs.length });
    }
    function renderTabs() {
      tabsEl.innerHTML = tabs.map(t => `<div class="ff-tab ${t === active ? 'sel' : ''}" data-id="${t.id}" title="${esc(t.title)}">${favicon(t.site, t.url)}<span class="ff-ttl">${esc(t.title)}</span><span class="ff-tx" title="Close tab (Ctrl+W)">×</span></div>`).join('');
      win.setTitle(active && active.url !== 'about:newtab' ? `${active.title} — Mozilla Firefox` : 'Mozilla Firefox');
    }
    tabsEl.addEventListener('pointerdown', e => {
      const tb = e.target.closest('.ff-tab');
      if (!tb || e.target.closest('.ff-tx')) return;
      const t = tabs.find(x => x.id === tb.dataset.id);
      if (e.button === 1) { e.preventDefault(); closeTab(t); return; }
      if (e.button === 0 && t !== active) select(t);
    });
    tabsEl.addEventListener('click', e => {
      const x = e.target.closest('.ff-tx');
      if (x) closeTab(tabs.find(t => t.id === x.closest('.ff-tab').dataset.id));
    });
    tabsEl.addEventListener('contextmenu', e => {
      e.preventDefault();
      const tb = e.target.closest('.ff-tab');
      if (!tb) return;
      const t = tabs.find(x => x.id === tb.dataset.id);
      showMenu(e.clientX, e.clientY, [
        { id: 'newtab', label: 'New Tab', action: () => newTab() },
        { id: 'reload', label: 'Reload Tab', action: () => load(t, t.url, false) },
        { id: 'duplicate', label: 'Duplicate Tab', action: () => newTab(t.url) },
        '-',
        { id: 'close', label: 'Close Tab', shortcut: 'Ctrl+W', action: () => closeTab(t) },
      ], { kind: 'ff-tab' });
    });
    $('.ff-newtab').onclick = () => { newTab(); setTimeout(() => addr.focus(), 0); };

    /* ---------- loading pages ---------- */
    function load(t, url, push = true) {
      if (!url) return;
      if (push) { t.hist = t.hist.slice(0, t.idx + 1); t.hist.push(url); t.idx = t.hist.length - 1; }
      t.url = url;
      let r;
      if (url === 'about:newtab' || url === 'about:home' || url === 'about:blank') r = newTabPage(ctx);
      else if (url.startsWith('file:')) r = filePage(url);
      else if (url.startsWith('img:')) { const a = url.slice(4); r = imagePage(a, a); }
      else r = route(url, ctx);
      t.title = r.title;
      t.site = r.site;
      t.node = r.node || null;
      t.el.className = 'ff-page ' + (r.cls || '') + (t === active ? ' show' : '');
      t.el.innerHTML = r.html;
      t.el.scrollTop = 0;
      t.el.style.zoom = t.zoom === 100 ? '' : t.zoom / 100;
      r.mount?.(t.el);
      if (t === active || !active) { renderTabs(); updateBar(); }
      else renderTabs();
      bus.emit('ff:nav', { url, site: r.site, title: r.title, win: win.id, tab: t.id });
    }
    function go(input) {
      const url = normalize(input);
      if (!url) return;
      load(active, url);
      bus.emit('ff:go', { typed: input, url, win: win.id });
    }
    function updateBar() {
      if (!active) return;
      const u = active.url;
      if (document.activeElement !== addr) addr.value = u === 'about:newtab' ? '' : u.startsWith('img:') ? '' : u;
      $('.ff-lock').className = 'ff-lock ' + (u.startsWith('about:') ? '' : u.startsWith('file:') ? 'file' : 'secure');
      $('.ff-back').disabled = active.idx <= 0;
      $('.ff-fwd').disabled = active.idx >= active.hist.length - 1;
      const marked = bookmarks.some(b => b.url === u);
      $('.ff-star').textContent = marked ? '★' : '☆';
      $('.ff-star').classList.toggle('on', marked);
      renderBookmarks();
    }
    const back = () => { if (active.idx > 0) { active.idx--; load(active, active.hist[active.idx], false); bus.emit('ff:back', { win: win.id }); } };
    const fwd = () => { if (active.idx < active.hist.length - 1) { active.idx++; load(active, active.hist[active.idx], false); bus.emit('ff:forward', { win: win.id }); } };
    const reload = () => { load(active, active.url, false); bus.emit('ff:reload', { win: win.id }); };
    $('.ff-back').onclick = back;
    $('.ff-fwd').onclick = fwd;
    $('.ff-reload').onclick = reload;

    /* ---------- address bar ---------- */
    let addrFresh = false;
    addr.addEventListener('focus', () => { addrFresh = true; setTimeout(() => addr.select(), 0); bus.emit('ff:addrfocus', { win: win.id }); });
    addr.addEventListener('pointerup', e => { if (addrFresh) { e.preventDefault(); addr.select(); addrFresh = false; } });
    addr.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); const v = addr.value; addr.blur(); go(v); }
      if (e.key === 'Escape') { addr.value = active.url === 'about:newtab' ? '' : active.url; addr.select(); }
    });
    addr.addEventListener('blur', () => { addrFresh = false; });
    addr.addEventListener('contextmenu', e => { e.stopPropagation(); textMenu(e, addr, 'firefox', { extra: ['-', { id: 'pastego', label: 'Paste & Go', disabled: clipboard.data?.kind !== 'text', action: () => go(clipboard.text()) }] }); });

    /* ---------- bookmarks ---------- */
    function renderBookmarks() {
      $('.ff-bookmarks').innerHTML = bookmarks.map((b, i) => `<span class="ff-bm" data-i="${i}" title="${esc(b.url)}">${favicon(b.url.split('/')[0], b.url)}${esc(b.title)}</span>`).join('');
    }
    $('.ff-bookmarks').addEventListener('click', e => {
      const b = e.target.closest('.ff-bm');
      if (!b) return;
      const bm = bookmarks[+b.dataset.i];
      if (e.ctrlKey || e.metaKey) newTab(bm.url, { focus: false }); else load(active, bm.url);
      bus.emit('ff:bmopen', { url: bm.url });
    });
    $('.ff-bookmarks').addEventListener('contextmenu', e => {
      e.preventDefault();
      const b = e.target.closest('.ff-bm');
      if (!b) return;
      const i = +b.dataset.i;
      showMenu(e.clientX, e.clientY, [
        { id: 'open', label: 'Open', action: () => load(active, bookmarks[i].url) },
        { id: 'opentab', label: 'Open in New Tab', action: () => newTab(bookmarks[i].url) },
        '-',
        { id: 'delete', label: 'Delete', action: () => { const [x] = bookmarks.splice(i, 1); updateBar(); bus.emit('ff:unbookmark', { url: x.url }); } },
      ], { kind: 'ff-bookmark' });
    });
    function bookmark() {
      const u = active.url;
      if (u === 'about:newtab') return;
      const i = bookmarks.findIndex(b => b.url === u);
      if (i >= 0) { bookmarks.splice(i, 1); bus.emit('ff:unbookmark', { url: u }); }
      else { bookmarks.push({ url: u, title: active.title.split(' - ')[0].slice(0, 28) }); bus.emit('ff:bookmark', { url: u, site: active.site }); }
      updateBar();
    }
    $('.ff-star').onclick = bookmark;

    /* ---------- downloads ---------- */
    let panel = null;
    const closePanel = () => { panel?.remove(); panel = null; };
    function showDownloads() {
      closePanel();
      const r = $('.ff-dl').getBoundingClientRect(), wr = win.body.getBoundingClientRect();
      panel = h(`<div class="ff-dlpanel" style="top:${r.bottom - wr.top + 4}px;right:${wr.right - r.right}px">
        <div class="ff-dllist">${downloads.length ? downloads.map((d, i) => {
          const n = fs.get(d.nodeId), ok = n && n.parent !== 'BIN';
          return `<div class="ff-dlitem ${ok ? '' : 'gone'}" data-i="${i}">${ok ? iconFor(n) : ICONS.file}<div class="ff-dltext"><b>${esc(ok ? fs.fullName(n) : d.name)}</b><span>${ok ? `Completed — ${fmtSize(fs.size(n))}` : 'File moved or missing'}</span></div>${ok ? `<button class="ff-dlfolder" title="Show in Folder">📁</button>` : ''}</div>`;
        }).join('') : '<div class="ff-dlnone">No downloads for this session.</div>'}</div>
        <div class="ff-dlall">Show all downloads</div></div>`);
      win.body.appendChild(panel);
      panel.addEventListener('click', e => {
        const it = e.target.closest('.ff-dlitem');
        if (e.target.closest('.ff-dlall')) { closePanel(); openApp('explorer', { folder: fs.special.Downloads.id }); bus.emit('ff:dlshowall', {}); return; }
        if (!it || it.classList.contains('gone')) return;
        const n = fs.get(downloads[+it.dataset.i].nodeId);
        closePanel();
        if (e.target.closest('.ff-dlfolder')) { openApp('explorer', { folder: n.parent, select: n.id }); bus.emit('ff:dlfolder', { node: n.id }); }
        else { openNode(n, 'firefox'); bus.emit('ff:dlopen', { node: n.id }); }
      });
      panel.addEventListener('contextmenu', e => {
        e.preventDefault();
        const it = e.target.closest('.ff-dlitem');
        if (!it || it.classList.contains('gone')) return;
        const n = fs.get(downloads[+it.dataset.i].nodeId);
        showMenu(e.clientX, e.clientY, [
          { id: 'open', label: 'Open File', action: () => { closePanel(); openNode(n, 'firefox'); bus.emit('ff:dlopen', { node: n.id }); } },
          { id: 'folder', label: 'Show in Folder', action: () => { closePanel(); openApp('explorer', { folder: n.parent, select: n.id }); bus.emit('ff:dlfolder', { node: n.id }); } },
          '-',
          { id: 'remove', label: 'Remove From History', action: () => { downloads.splice(+it.dataset.i, 1); showDownloads(); } },
        ], { kind: 'ff-download' });
      });
      bus.emit('ff:downloads', { open: true });
    }
    $('.ff-dl').onclick = () => (panel ? closePanel() : showDownloads());
    win.body.addEventListener('pointerdown', e => { if (panel && !e.target.closest('.ff-dlpanel') && !e.target.closest('.ff-dl') && !e.target.closest('.ctxmenu')) closePanel(); }, true);

    function download(item) {
      if (!item) return;
      const n = fs.create(fs.special.Downloads, { name: item.name, ext: item.ext, content: item.content });
      downloads.unshift({ nodeId: n.id, name: fs.fullName(n), at: Date.now() });
      const b = $('.ff-dl');
      b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash', 'has');
      bus.emit('download', { node: n, ext: n.ext, url: active.url });
      showDownloads();
    }

    /* ---------- images ---------- */
    async function saveImageAs(artName, name) {
      bus.emit('ff:saveimage:start', { art: artName });
      const r = await fileDialog(win, { mode: 'save', title: 'Save Image', defaultName: name, types: [{ label: 'JPEG Image (*.jpg)', ext: 'jpg' }], start: lastSaveFolder && fs.get(lastSaveFolder.id) ? lastSaveFolder : fs.special.Downloads });
      if (!r) return;
      lastSaveFolder = r.folder;
      let n = r.existing;
      if (n) fs.write(n, { art: artName }); else n = fs.create(r.folder, { name: r.name, ext: 'jpg', content: { art: artName } });
      downloads.unshift({ nodeId: n.id, name: fs.fullName(n), at: Date.now() });
      $('.ff-dl').classList.add('has');
      bus.emit('ff:saveimage', { node: n, folder: r.folder.id, art: artName });
    }
    function imageMenu(e, im) {
      const a = im.dataset.art, name = im.dataset.name || a;
      showMenu(e.clientX, e.clientY, [
        { id: 'openimg', label: 'Open Image in New Tab', action: () => newTab('img:' + a) },
        { id: 'saveimg', label: 'Save Image As…', action: () => saveImageAs(a, name) },
        { id: 'copyimg', label: 'Copy Image', action: () => { clipboard.setText('', `<img src="${artDataUrl(a)}" data-art="${a}" style="max-width:100%">`, 'firefox'); clipboard.data.image = a; bus.emit('ff:copyimage', { art: a }); } },
        '-',
        { id: 'wallpaper', label: 'Set Image as Desktop Background…', action: async () => {
          const ans = await msgBox(win, { title: 'Set Desktop Background', text: `Use "${name}" as your desktop background?`, icon: 'question', buttons: ['Set Desktop Background', 'Cancel'] });
          if (ans === 'Set Desktop Background') { const m = await import('../os/shell.js'); m.setWallpaper(a); bus.emit('ff:wallpaper', { art: a }); }
        } },
      ], { kind: 'ff-image' });
      bus.emit('ff:imagemenu', { art: a });
    }

    /* ---------- printing ---------- */
    function printable() {
      if (active.node?.ext === 'pdf') return (active.node.content?.pages || []).map(p => `<div class="pp-page">${p}</div>`).join('');
      const c = active.el.cloneNode(true);
      c.querySelectorAll('button, form, textarea, input, select, .cl-side, .cl-bottom, .cl-actions, .pdfv-bar').forEach(x => x.remove());
      return c.innerHTML;
    }
    async function print_() {
      if (!active || active.url === 'about:newtab') return;
      const title = active.title;
      const pageHtml = printable();
      const r = await printPreview(win, title, pageHtml);
      if (r) await doPrint(win, { app: 'firefox', title: title.split(' - ')[0], pageHtml, printerId: r.printerId, copies: r.copies });
    }
    async function savePdfCopy() {
      const n = active.node;
      if (!n) return;
      const r = await fileDialog(win, { mode: 'save', title: 'Save As', defaultName: n.name, types: [{ label: 'PDF Document (*.pdf)', ext: 'pdf' }], start: fs.special.Documents });
      if (!r) return;
      let c = r.existing;
      if (c) fs.write(c, JSON.parse(JSON.stringify(n.content))); else c = fs.create(r.folder, { name: r.name, ext: 'pdf', content: JSON.parse(JSON.stringify(n.content)) });
      bus.emit('ff:savepdf', { node: c, folder: r.folder.id });
    }

    /* ---------- page interaction ---------- */
    view.addEventListener('click', e => {
      const a = e.target.closest('[data-href]');
      if (a && !e.target.closest('.cl-app')) {
        e.preventDefault();
        const url = normalize(a.dataset.href);
        if (e.ctrlKey || e.metaKey) { newTab(url, { focus: false }); bus.emit('ff:linktab', { url }); }
        else { load(active, url); bus.emit('ff:link', { url }); }
        return;
      }
      const dl = e.target.closest('[data-dl]');
      if (dl) { download(downloadFor(dl.dataset.dl)); return; }
      const cmd = e.target.closest('[data-cmd]');
      if (cmd?.dataset.cmd === 'print') { print_(); return; }
      if (cmd?.dataset.cmd === 'savepdf') { savePdfCopy(); }
    });
    view.addEventListener('auxclick', e => {
      const a = e.target.closest('[data-href]');
      if (a && e.button === 1) { e.preventDefault(); newTab(normalize(a.dataset.href), { focus: false }); }
    });
    view.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      if (f.dataset.form === 'book') {
        const vals = Object.fromEntries(new FormData(f));
        bus.emit('ff:form', { form: 'book', values: vals });
        load(active, 'cityforms.ca/thanks?' + new URLSearchParams(vals));
        return;
      }
      const v = f.querySelector('input')?.value.trim();
      if (!v) return;
      const action = f.dataset.action;
      bus.emit('ff:search', { q: v, site: action.split('/')[0] });
      if (action.startsWith('findit') && f.closest('.ff-home') && normalize(v) && !normalize(v).startsWith('findit.com/search')) load(active, normalize(v));
      else load(active, action + encodeURIComponent(v));
    });
    view.addEventListener('contextmenu', e => {
      e.preventDefault();
      const t = e.target;
      if (t.closest('textarea, input, select')) { if (!t.closest('.cl-app')) textMenu(e, t.closest('textarea, input'), 'firefox'); return; }
      const im = t.closest('img.web-img');
      if (im) { imageMenu(e, im); return; }
      const a = t.closest('[data-href]');
      const sel = window.getSelection();
      const hasSel = !sel.isCollapsed && view.contains(sel.anchorNode);
      const from = t.closest('.cl-app') ? 'claude' : 'firefox';
      if (a && !t.closest('.cl-app')) {
        const url = normalize(a.dataset.href);
        showMenu(e.clientX, e.clientY, [
          { id: 'opentab', label: 'Open Link in New Tab', action: () => { newTab(url, { focus: false }); bus.emit('ff:linktab', { url }); } },
          { id: 'openwin', label: 'Open Link in New Window', action: () => openApp('firefox', { url, newWindow: true }) },
          '-',
          { id: 'copylink', label: 'Copy Link', action: () => clipboard.setText('https://' + url, null, 'firefox') },
        ], { kind: 'ff-link' });
        return;
      }
      if (hasSel) {
        const txt = sel.toString().trim();
        showMenu(e.clientX, e.clientY, [
          { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C', action: () => copyPage(from) },
          { id: 'selectall', label: 'Select All', shortcut: 'Ctrl+A', action: () => selectPage() },
          '-',
          { id: 'search', label: `Search Findit for "${txt.length > 18 ? txt.slice(0, 18) + '…' : txt}"`, action: () => newTab('findit.com/search?q=' + encodeURIComponent(txt)) },
          { id: 'print', label: 'Print Selection…', action: print_ },
        ], { kind: 'ff-selection' });
        return;
      }
      showMenu(e.clientX, e.clientY, [
        { id: 'back', label: 'Back', shortcut: 'Alt+←', disabled: active.idx <= 0, action: back },
        { id: 'forward', label: 'Forward', shortcut: 'Alt+→', disabled: active.idx >= active.hist.length - 1, action: fwd },
        { id: 'reload', label: 'Reload', shortcut: 'F5', action: reload },
        { id: 'bookmark', label: 'Bookmark Page…', shortcut: 'Ctrl+D', action: bookmark },
        '-',
        { id: 'savepage', label: 'Save Page As…', disabled: true },
        { id: 'selectall', label: 'Select All', shortcut: 'Ctrl+A', action: selectPage },
        '-',
        { id: 'print', label: 'Print…', shortcut: 'Ctrl+P', action: print_ },
      ], { kind: 'ff-page' });
    });
    function copyPage(from) {
      if (copy(active.el, from)) bus.emit('ff:copytext', { text: clipboard.text(), site: active.site });
    }
    function selectPage() {
      const target = active.el.querySelector('.cl-thread') || active.el;
      window.getSelection().selectAllChildren(target);
      bus.emit('edit:selectall', { app: 'firefox' });
    }

    /* ---------- menu ---------- */
    const zoom = d => {
      active.zoom = d === 0 ? 100 : Math.max(30, Math.min(300, active.zoom + d));
      active.el.style.zoom = active.zoom === 100 ? '' : active.zoom / 100;
      bus.emit('ff:zoom', { zoom: active.zoom });
    };
    $('.ff-menu').onclick = () => {
      const r = $('.ff-menu').getBoundingClientRect();
      showMenu(r.right - 280, r.bottom + 2, [
        { id: 'newtab', label: 'New tab', shortcut: 'Ctrl+T', action: () => newTab() },
        { id: 'newwin', label: 'New window', shortcut: 'Ctrl+N', action: () => openApp('firefox', { newWindow: true }) },
        '-',
        { id: 'bookmarks', label: 'Bookmarks', sub: bookmarks.map(b => ({ id: 'bm:' + b.url, label: b.title, action: () => load(active, b.url) })).concat(bookmarks.length ? [] : [{ label: '(empty)', disabled: true }]) },
        { id: 'downloads', label: 'Downloads', shortcut: 'Ctrl+J', action: showDownloads },
        '-',
        { id: 'zoom', label: `Zoom (${active.zoom}%)`, sub: [
          { id: 'zoomin', label: 'Zoom In', shortcut: 'Ctrl++', action: () => zoom(10) },
          { id: 'zoomout', label: 'Zoom Out', shortcut: 'Ctrl+-', action: () => zoom(-10) },
          { id: 'zoomreset', label: 'Reset', shortcut: 'Ctrl+0', action: () => zoom(0) },
        ] },
        { id: 'print', label: 'Print…', shortcut: 'Ctrl+P', action: print_ },
        '-',
        { id: 'exit', label: 'Exit', shortcut: 'Ctrl+Shift+Q', action: () => win.close() },
      ], { kind: 'ff-menu', minWidth: 280 });
    };

    /* ---------- keyboard ---------- */
    win.onKeyDown = e => {
      const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      const ae = document.activeElement;
      const inEdit = isEditable(ae) && win.el.contains(ae);
      const from = ae?.closest?.('.cl-app') ? 'claude' : 'firefox';
      if (e.key === 'Escape' && panel) { closePanel(); return true; }
      if (ctrl && k === 't' && !e.shiftKey) { newTab(); setTimeout(() => addr.focus(), 0); return true; }
      if (ctrl && k === 't' && e.shiftKey) { const u = closedTabs.pop(); if (u) newTab(u); return true; }
      if (ctrl && (k === 'w' || k === 'f4')) { closeTab(active); return true; }
      if (ctrl && k === 'n') { openApp('firefox', { newWindow: true }); return true; }
      if ((ctrl && k === 'l') || e.key === 'F6' || (e.altKey && k === 'd')) { addr.focus(); return true; }
      if (e.key === 'F5' || (ctrl && k === 'r')) { reload(); return true; }
      if (e.altKey && e.key === 'ArrowLeft') { back(); return true; }
      if (e.altKey && e.key === 'ArrowRight') { fwd(); return true; }
      if (e.altKey && e.key === 'Home') { load(active, 'about:newtab'); return true; }
      if (ctrl && e.key === 'Tab') { const i = tabs.indexOf(active); select(tabs[(i + (e.shiftKey ? -1 : 1) + tabs.length) % tabs.length]); return true; }
      if (ctrl && /^[1-8]$/.test(e.key)) { const t = tabs[+e.key - 1]; if (t) select(t); return true; }
      if (ctrl && e.key === '9') { select(tabs[tabs.length - 1]); return true; }
      if (ctrl && k === 'p') { print_(); return true; }
      if (ctrl && k === 's' && active.node?.ext === 'pdf') { savePdfCopy(); return true; }
      if (ctrl && k === 's') return true; // Save Page As is not part of the practice
      if (ctrl && k === 'd') { bookmark(); return true; }
      if (ctrl && k === 'j') { showDownloads(); return true; }
      if (ctrl && (k === '=' || k === '+')) { zoom(10); return true; }
      if (ctrl && k === '-') { zoom(-10); return true; }
      if (ctrl && k === '0') { zoom(0); return true; }
      if (ctrl && e.shiftKey && k === 'q') { win.close(); return true; }
      if (inEdit) return handleEditKeys(e, ae, ae === addr ? 'firefox' : from);
      if (ctrl && k === 'c') { copyPage(window.getSelection().anchorNode?.parentElement?.closest('.cl-app') ? 'claude' : 'firefox'); return true; }
      if (ctrl && k === 'a') { selectPage(); return true; }
      if (ctrl && (k === 'v' || k === 'x' || k === 'z' || k === 'y')) return true;
      // Typing on the Claude page goes into the message box.
      if (!ctrl && !e.altKey && e.key.length === 1 && active.site === 'claude.ai') { active.el.querySelector('.cl-input')?.focus(); return false; }
      if (e.key === 'Tab') return false;
      return false;
    };

    win.beforeClose = async () => {
      if (tabs.length < 2) return true;
      const a = await msgBox(win, { title: 'Close tabs?', text: `Close ${tabs.length} tabs?`, icon: 'question', buttons: ['Close tabs', 'Cancel'] });
      return a === 'Close tabs';
    };
    win.onClose = () => closePanel();

    win.ff = {
      openUrl: (url, o = {}) => newTab(url || 'about:newtab', o),
      go, newTab, back, fwd, reload, print: print_, download, saveImageAs, bookmark, showDownloads,
      get active() { return active; }, get tabs() { return tabs; }, addr,
    };

    renderBookmarks();
    const startUrl = opts.file ? fileUrl(fs.get(opts.file)) : opts.url ? normalize(opts.url) : 'about:newtab';
    newTab(startUrl, { print: opts.print });
    if (!opts.file && !opts.url) setTimeout(() => addr.focus(), 60);
  },
});

// Firefox's print preview: a page preview on the left, Destination and Copies on the right.
export function printPreview(owner, title, pageHtml, { app = 'firefox' } = {}) {
  return new Promise(resolve => {
    const d = openDialog(owner, { title: 'Print', width: 900, height: 600, cls: 'ffprint' });
    let sel = devices.defaultPrinter;
    d.body.innerHTML = `<div class="ffp-preview"><div class="ffp-sheet"><div class="ffp-inner">${pageHtml}</div></div></div>
      <div class="ffp-side"><h2>Print</h2><div class="ffp-sheets">1 sheet of paper</div>
        <label>Destination</label><button class="ffp-dest"></button>
        <label>Copies</label><div class="ffp-copies"><button class="ffp-minus">−</button><input class="ffp-n" value="1" inputmode="numeric"><button class="ffp-plus">+</button></div>
        <label>Orientation</label><div class="ffp-or"><label><input type="radio" name="or" checked> Portrait</label><label><input type="radio" name="or"> Landscape</label></div>
        <div class="ffp-btns"><button class="btn default ffp-print">Print</button><button class="btn ffp-cancel">Cancel</button></div></div>`;
    const dest = d.body.querySelector('.ffp-dest'), nIn = d.body.querySelector('.ffp-n');
    const render = () => { const p = devices.printer(sel); dest.innerHTML = `${ICONS[p.icon] || ''}<span>${esc(p.name)}</span><i>▾</i>`; };
    dest.onclick = () => {
      const r = dest.getBoundingClientRect();
      showMenu(r.left, r.bottom, devices.printers.map(p => ({ id: p.id, label: p.name, icon: p.icon, checked: p.id === sel, action: () => { sel = p.id; render(); bus.emit('print:select', { printer: sel, app }); } })), { kind: 'printer-list', minWidth: r.width });
    };
    const setN = v => { nIn.value = Math.max(1, Math.min(20, v || 1)); };
    d.body.querySelector('.ffp-minus').onclick = () => setN(+nIn.value - 1);
    d.body.querySelector('.ffp-plus').onclick = () => setN(+nIn.value + 1);
    let done = false;
    const finish = v => { if (done) return; done = true; d.close(true); resolve(v); };
    d.body.querySelector('.ffp-print').onclick = () => finish({ printerId: sel, copies: Math.max(1, +nIn.value || 1) });
    d.body.querySelector('.ffp-cancel').onclick = () => finish(null);
    d.beforeClose = async () => { if (!done) { done = true; resolve(null); } return true; };
    d.onKeyDown = e => {
      if (e.key === 'Escape') { finish(null); return true; }
      if (e.key === 'Enter' && document.activeElement !== nIn) { d.body.querySelector('.ffp-print').click(); return true; }
      if (document.activeElement === nIn) return handleEditKeys(e, nIn, app);
      return false;
    };
    render();
    bus.emit('printdlg:open', { app, title });
  });
}
