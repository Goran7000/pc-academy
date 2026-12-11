// File Explorer: browse folders, This PC, Recycle Bin; create, rename, copy, move, delete, search.
import { bus, fs, clipboard } from '../os/core.js';
import { registerApp, windows } from '../os/wm.js';
import { showMenu, inlineRename, msgBox } from '../os/ui.js';
import { startFileDrag } from '../os/dnd.js';
import { openNode, copyNodes, pasteInto, canPaste, deleteNodes, newSubmenu } from '../os/files.js';
import { emptyBinConfirm } from '../os/shell.js';
import { h, esc, onDouble, fmtDate, fmtSize, dragTrack } from '../util.js';
import { ICONS, iconFor } from '../icons.js';

const NAV = () => [
  { head: 'Quick access', icon: 'star' },
  ...['Desktop', 'Downloads', 'Documents', 'Pictures'].map(s => ({ id: fs.special[s].id, label: s, icon: fs.special[s].icon, ind: 1, pin: true })),
  { id: 'thispc', label: 'This PC', icon: 'thispc', top: true },
  ...['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Videos'].map(s => ({ id: fs.special[s].id, label: s, icon: fs.special[s].icon, ind: 1 })),
  { id: fs.root.id, label: 'Local Disk (C:)', icon: 'drive', ind: 1 },
  { id: 'bin', label: 'Recycle Bin', icon: 'recycle', top: true },
];

export function explorerWindows() { return windows.filter(w => w.app === 'explorer' && !w.closed); }
export function explorerShowing(folderId) { return explorerWindows().find(w => w.state.cur === folderId); }

registerApp('explorer', {
  title: 'File Explorer', icon: 'explorer', width: 900, height: 580, keywords: 'files folders explorer',
  create(win, opts) {
    const st = win.state = { cur: opts.folder || 'thispc', back: [], fwd: [], sel: new Set(), view: null, search: '', anchor: null };
    win.el.dataset.app = 'explorer';
    win.body.innerHTML = `
      <div class="ex-ribbon">
        <div class="rb-tabs"><span class="rb-file">File</span><span class="rb-tab sel" data-tab="home">Home</span><span class="rb-tab" data-tab="view">View</span></div>
        <div class="rb-body"></div>
      </div>
      <div class="ex-nav">
        <button class="navb ex-back" title="Back (Alt + Left Arrow)">←</button><button class="navb ex-fwd" title="Forward (Alt + Right Arrow)">→</button>
        <button class="navb ex-up" title="Up (Alt + Up Arrow)">↑</button>
        <div class="addr ex-addr"></div>
        <label class="ex-search">${ICONS.search}<input placeholder="Search" spellcheck="false" autocorrect="off" autocapitalize="off"></label>
      </div>
      <div class="ex-main">
        <div class="navpane ex-pane"></div>
        <div class="ex-content" tabindex="-1"><div class="filelist"></div><div class="band"></div></div>
      </div>
      <div class="ex-status"></div>`;
    const $ = s => win.body.querySelector(s);
    let tab = 'home';

    const curNode = () => (typeof st.cur === 'string' && (st.cur === 'thispc' || st.cur === 'bin') ? null : fs.get(st.cur));
    const nodesSel = () => [...st.sel].map(id => fs.get(id)).filter(Boolean);
    const inBin = () => st.cur === 'bin';

    function go(id, push = true) {
      if (id !== 'thispc' && id !== 'bin' && !fs.get(id)) id = 'thispc';
      if (push && id !== st.cur) { st.back.push(st.cur); st.fwd = []; }
      st.cur = id;
      st.sel.clear();
      st.search = '';
      $('.ex-search input').value = '';
      st.view = null;
      render();
      bus.emit('explorer:nav', { folder: id, win: win.id });
    }
    win.go = go;
    win.reopen = null;

    function title() {
      if (st.search) return `Search Results in ${titleOf(st.cur)}`;
      return titleOf(st.cur);
    }
    function titleOf(id) { return id === 'thispc' ? 'This PC' : id === 'bin' ? 'Recycle Bin' : fs.get(id)?.name || 'This PC'; }
    function viewMode() {
      if (st.view) return st.view;
      const n = curNode();
      if (n && (n === fs.special.Pictures || fs.isInside(n, fs.special.Pictures))) return 'large';
      return st.cur === 'thispc' ? 'large' : 'details';
    }

    function items() {
      if (st.cur === 'thispc') return null;
      if (st.cur === 'bin') return fs.binNodes().map(b => b.node);
      const n = curNode();
      if (st.search) {
        const q = st.search.toLowerCase();
        return fs.all().filter(x => x !== n && fs.isInside(x, n) && x.name.toLowerCase().includes(q));
      }
      return fs.children(n);
    }

    function renderRibbon() {
      const sel = nodesSel();
      const b = (id, label, icon, dis = false, big = false) => `<button class="rb-btn ${big ? 'big' : ''}" data-cmd="${id}" ${dis ? 'disabled' : ''}>${icon}<span>${label}</span></button>`;
      $('.rb-tabs').querySelectorAll('.rb-tab').forEach(t => t.classList.toggle('sel', t.dataset.tab === tab));
      if (tab === 'home') {
        if (inBin()) {
          $('.rb-body').innerHTML = `<div class="rb-group">${b('emptybin', 'Empty Recycle Bin', ICONS.recycle, !fs.bin.length, true)}<label>Manage</label></div>
            <div class="rb-group">${b('restoreall', 'Restore all items', '↩', !fs.bin.length, true)}${b('restore', 'Restore the selected items', '↶', !sel.length, true)}<label>Restore</label></div>`;
        } else {
          const ro = st.cur === 'thispc';
          $('.rb-body').innerHTML = `
            <div class="rb-group">${b('copy', 'Copy', '⧉', !sel.length, true)}${b('paste', 'Paste', '📋', ro || !canPaste(), true)}${b('cut', 'Cut', '✂', !sel.length)}<label>Clipboard</label></div>
            <div class="rb-group">${b('delete', 'Delete', '✕', !sel.length || ro, true)}${b('rename', 'Rename', '✎', sel.length !== 1 || ro, true)}<label>Organize</label></div>
            <div class="rb-group">${b('newfolder', 'New folder', ICONS.folder, ro, true)}<label>New</label></div>
            <div class="rb-group">${b('open', 'Open', '↗', !sel.length, true)}<label>Open</label></div>
            <div class="rb-group">${b('selectall', 'Select all', '☑', ro)}${b('selectnone', 'Select none', '☐', !sel.length)}<label>Select</label></div>`;
        }
      } else {
        const v = viewMode();
        $('.rb-body').innerHTML = `<div class="rb-group">${b('view-large', 'Large icons', '▦', false, true).replace('rb-btn', 'rb-btn' + (v === 'large' ? ' on' : ''))}${b('view-details', 'Details', '☰', false, true).replace('rb-btn', 'rb-btn' + (v === 'details' ? ' on' : ''))}<label>Layout</label></div>
          <div class="rb-group">${b('sortname', 'Sort by name', '⇅', false, true)}${b('sortdate', 'Sort by date', '🕒', false, true)}<label>Current view</label></div>`;
      }
    }

    function renderPane() {
      $('.ex-pane').innerHTML = NAV().map(n => n.head ? `<div class="nav-head">★ ${n.head}</div>`
        : `<div class="nav-item ${n.ind ? 'ind' : ''} ${n.top ? 'top' : ''} ${n.id === st.cur ? 'sel' : ''}" data-id="${n.id}" data-label="${esc(n.label)}" ${n.id !== 'thispc' ? `data-drop="${n.id === 'bin' ? 'bin' : 'folder:' + n.id}"` : ''}>${ICONS[n.icon] || ''}<span>${esc(n.label)}</span></div>`).join('');
    }

    function renderAddr() {
      const crumbs = st.cur === 'thispc' ? [{ label: 'This PC', id: 'thispc' }] : st.cur === 'bin' ? [{ label: 'Recycle Bin', id: 'bin' }] : fs.crumbs(curNode());
      $('.ex-addr').innerHTML = `<span class="addr-icon">${st.cur === 'bin' ? ICONS.recycle : st.cur === 'thispc' ? ICONS.thispc : ICONS.folder}</span>` +
        crumbs.map(c => `<span class="crumb" data-id="${c.id}">${esc(c.label)}</span>`).join('<span class="csep">›</span>');
      $('.ex-back').disabled = !st.back.length;
      $('.ex-fwd').disabled = !st.fwd.length;
      $('.ex-up').disabled = st.cur === 'thispc';
    }

    function render() {
      win.setTitle(title());
      win.setIcon(st.cur === 'bin' ? 'recycle' : 'explorer');
      renderPane();
      renderAddr();
      renderRibbon();
      const list = $('.filelist');
      const content = $('.ex-content');
      content.dataset.drop = st.cur === 'bin' ? 'bin' : st.cur === 'thispc' ? '' : 'folder:' + st.cur;
      if (!content.dataset.drop) delete content.dataset.drop;
      if (st.cur === 'thispc') {
        list.className = 'filelist thispc';
        list.innerHTML = `<div class="grp-head">Folders (6)</div><div class="tiles6">${['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Videos'].map(s => {
          const n = fs.special[s];
          return `<div class="fl-item tile" data-id="${n.id}" data-drop="folder:${n.id}">${ICONS[n.icon]}<span class="fl-name">${s}</span></div>`;
        }).join('')}</div>
          <div class="grp-head">Devices and drives (1)</div>
          <div class="fl-item tile drive" data-id="${fs.root.id}">${ICONS.drive}<span class="fl-name">Local Disk (C:)<small><i class="bar"><b style="width:38%"></b></i>148 GB free of 237 GB</small></span></div>`;
        $('.ex-status').textContent = '7 items';
        return;
      }
      const its = items();
      const v = viewMode();
      list.className = 'filelist ' + v + (inBin() ? ' bin' : '');
      const binInfo = inBin() ? Object.fromEntries(fs.binNodes().map(b => [b.node.id, b])) : {};
      if (v === 'details') {
        list.innerHTML = `<div class="fl-head"><span>Name</span><span>${inBin() ? 'Original Location' : 'Date modified'}</span><span>Type</span><span>${inBin() ? 'Date Deleted' : 'Size'}</span></div>` +
          its.map(n => `<div class="fl-item ${st.sel.has(n.id) ? 'sel' : ''}" data-id="${n.id}" ${n.type === 'folder' && !inBin() ? `data-drop="folder:${n.id}"` : ''}>
            ${iconFor(n)}<span class="fl-name">${esc(n.name)}</span>
            <span>${inBin() ? esc(fs.path(binInfo[n.id].from)) : fmtDate(n.modified)}</span><span>${esc(fs.typeName(n))}</span>
            <span>${inBin() ? fmtDate(binInfo[n.id].at) : n.type === 'file' ? fmtSize(fs.size(n)) : ''}</span></div>`).join('');
      } else {
        list.innerHTML = its.map(n => `<div class="fl-item ${st.sel.has(n.id) ? 'sel' : ''}" data-id="${n.id}" ${n.type === 'folder' && !inBin() ? `data-drop="folder:${n.id}"` : ''}>
            <div class="fl-big">${iconFor(n)}</div><span class="fl-name">${esc(n.name)}</span></div>`).join('');
      }
      if (!its.length) list.innerHTML += `<div class="fl-empty">${st.search ? 'No items match your search.' : inBin() ? '' : 'This folder is empty.'}</div>`;
      const s = st.sel.size;
      $('.ex-status').textContent = `${its.length} item${its.length === 1 ? '' : 's'}${s ? `    ${s} item${s === 1 ? '' : 's'} selected` : ''}`;
    }
    win.render = render;

    function selectIds(ids, add = false) {
      if (!add) st.sel.clear();
      ids.forEach(id => st.sel.add(id));
      win.body.querySelectorAll('.filelist .fl-item').forEach(el => el.classList.toggle('sel', st.sel.has(el.dataset.id)));
      const s = st.sel.size, total = win.body.querySelectorAll('.filelist .fl-item').length;
      $('.ex-status').textContent = `${total} item${total === 1 ? '' : 's'}${s ? `    ${s} item${s === 1 ? '' : 's'} selected` : ''}`;
      renderRibbon();
      bus.emit('explorer:select', { ids: [...st.sel], win: win.id });
    }

    function startRename(id) {
      const el = win.body.querySelector(`.fl-item[data-id="${id}"] .fl-name`);
      const n = fs.get(id);
      if (!el || !n || inBin()) return;
      inlineRename(el, n.name, v => {
        if (v != null && v !== n.name) {
          const err = fs.rename(n, v);
          if (err) msgBox(win, { title: 'Rename', text: err, icon: 'error' });
        }
        render();
      }, true);
    }

    function newFolder() {
      const n = curNode();
      if (!n) return;
      const f = fs.mkdir(n);
      render();
      selectIds([f.id]);
      startRename(f.id);
    }

    function openSel() {
      const sel = nodesSel();
      if (inBin()) return;
      sel.forEach(n => (n.type === 'folder' && sel.length === 1 ? go(n.id) : openNode(n, 'explorer')));
    }

    function cmd(c) {
      const sel = nodesSel();
      bus.emit('explorer:cmd', { cmd: c, win: win.id });
      switch (c) {
        case 'copy': copyNodes(sel); break;
        case 'cut': copyNodes(sel, true); break;
        case 'paste': if (curNode()) pasteInto(curNode()); break;
        case 'delete': deleteNodes(sel); break;
        case 'rename': if (sel.length === 1) startRename(sel[0].id); break;
        case 'newfolder': newFolder(); break;
        case 'open': openSel(); break;
        case 'selectall': selectIds((items() || []).map(n => n.id)); break;
        case 'selectnone': selectIds([]); break;
        case 'emptybin': emptyBinConfirm(win); break;
        case 'restore': sel.forEach(n => fs.restore(n.id)); break;
        case 'restoreall': [...fs.bin].forEach(b => fs.restore(b.id)); break;
        case 'view-large': st.view = 'large'; render(); bus.emit('explorer:view', { view: 'large' }); break;
        case 'view-details': st.view = 'details'; render(); bus.emit('explorer:view', { view: 'details' }); break;
        case 'sortname': render(); break;
        case 'sortdate': {
          const n = curNode();
          if (n) n.children.sort((a, b) => fs.get(b).modified - fs.get(a).modified);
          render(); break;
        }
      }
    }

    // --- events ---
    $('.rb-tabs').addEventListener('click', e => {
      const t = e.target.closest('.rb-tab');
      if (t) { tab = t.dataset.tab; renderRibbon(); bus.emit('explorer:tab', { tab }); }
      if (e.target.closest('.rb-file')) showMenu(e.clientX, e.clientY + 10, [
        { id: 'newwin', label: 'Open new window', action: () => import('../os/wm.js').then(m => m.open('explorer', { folder: st.cur })) },
        { id: 'close', label: 'Close', action: () => win.close() },
      ], { kind: 'explorer-file' });
    });
    $('.rb-body').addEventListener('click', e => { const b = e.target.closest('.rb-btn'); if (b && !b.disabled) cmd(b.dataset.cmd); });
    $('.ex-back').onclick = () => { if (st.back.length) { st.fwd.push(st.cur); go(st.back.pop(), false); bus.emit('explorer:back', {}); } };
    $('.ex-fwd').onclick = () => { if (st.fwd.length) { st.back.push(st.cur); go(st.fwd.pop(), false); } };
    $('.ex-up').onclick = () => {
      if (st.cur === 'thispc') return;
      const n = curNode();
      const up = !n || Object.values(fs.special).includes(n) || n === fs.root ? 'thispc' : n.parent;
      go(up);
      bus.emit('explorer:up', {});
    };
    $('.ex-addr').addEventListener('click', e => {
      const c = e.target.closest('.crumb');
      if (c) { go(c.dataset.id); bus.emit('explorer:crumb', { id: c.dataset.id }); return; }
      // Click the empty part of the address bar to type a path.
      const n = curNode();
      const input = h(`<input class="addr-edit" spellcheck="false" autocorrect="off" autocapitalize="off">`);
      input.value = n ? fs.path(n) : titleOf(st.cur);
      $('.ex-addr').innerHTML = '';
      $('.ex-addr').appendChild(input);
      input.focus(); input.select();
      const finish = ok => {
        if (ok) {
          const v = input.value.trim();
          const lower = v.toLowerCase();
          const target = lower === 'this pc' ? 'thispc' : lower === 'recycle bin' ? 'bin' : fs.byPath(v) || fs.byPath(v.replace(/^c:\\users\\[^\\]+\\/i, ''));
          if (target && (typeof target === 'string' || target.type === 'folder')) { go(typeof target === 'string' ? target : target.id); return; }
          if (target) { openNode(target, 'address'); }
          else msgBox(win, { title: 'File Explorer', text: `Windows can't find '${v}'. Check the spelling and try again.`, icon: 'error' });
        }
        renderAddr();
      };
      input.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') finish(true); if (ev.key === 'Escape') finish(false); });
      input.addEventListener('blur', () => setTimeout(() => finish(false), 100));
    });
    const search = $('.ex-search input');
    search.addEventListener('input', () => { st.search = search.value.trim(); st.sel.clear(); render(); if (st.search) bus.emit('explorer:search', { q: st.search, win: win.id }); });
    search.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { search.value = ''; st.search = ''; render(); } });

    $('.ex-pane').addEventListener('click', e => {
      const it = e.target.closest('.nav-item');
      if (it) { go(it.dataset.id); bus.emit('explorer:pane', { id: it.dataset.id, label: it.dataset.label }); }
    });

    const content = $('.ex-content');
    content.addEventListener('pointerdown', e => {
      const it = e.target.closest('.fl-item');
      if (e.button === 2) { if (it && !st.sel.has(it.dataset.id)) selectIds([it.dataset.id]); return; }
      if (e.button !== 0) return;
      if (e.target.closest('.rename-box')) return;
      if (it) {
        const id = it.dataset.id;
        if (e.ctrlKey || e.metaKey) { st.sel.has(id) ? st.sel.delete(id) : st.sel.add(id); selectIds([], true); st.anchor = id; return; }
        if (e.shiftKey && st.anchor) {
          const ids = [...win.body.querySelectorAll('.filelist .fl-item')].map(x => x.dataset.id);
          const a = ids.indexOf(st.anchor), b = ids.indexOf(id);
          selectIds(ids.slice(Math.min(a, b), Math.max(a, b) + 1));
          return;
        }
        if (!st.sel.has(id)) selectIds([id]);
        st.anchor = id;
        if (st.cur !== 'thispc' && !inBin()) startFileDrag(e, [...st.sel], { srcParentId: st.cur });
        return;
      }
      selectIds([]);
      if (st.cur === 'thispc') return;
      // rubber band
      const band = content.querySelector('.band');
      const R = content.getBoundingClientRect();
      const x0 = e.clientX - R.left + content.scrollLeft, y0 = e.clientY - R.top + content.scrollTop;
      dragTrack(e, (dx, dy) => {
        Object.assign(band.style, { display: 'block', left: Math.min(x0, x0 + dx) + 'px', top: Math.min(y0, y0 + dy) + 'px', width: Math.abs(dx) + 'px', height: Math.abs(dy) + 'px' });
        const br = band.getBoundingClientRect();
        selectIds([...win.body.querySelectorAll('.filelist .fl-item')].filter(el => { const r = el.getBoundingClientRect(); return r.left < br.right && r.right > br.left && r.top < br.bottom && r.bottom > br.top; }).map(el => el.dataset.id));
      }, () => { band.style.display = 'none'; }, 4);
    });
    onDouble(content, '.fl-item', el => {
      const id = el.dataset.id;
      if (inBin()) return;
      const n = fs.get(id);
      if (n?.type === 'folder') go(id); else if (n) openNode(n, 'explorer');
    });
    content.addEventListener('contextmenu', e => {
      e.preventDefault();
      const it = e.target.closest('.fl-item');
      const sel = nodesSel();
      if (it && inBin()) {
        return showMenu(e.clientX, e.clientY, [
          { id: 'restore', label: 'Restore', action: () => sel.forEach(n => fs.restore(n.id)) },
          '-', { id: 'cut', label: 'Cut', disabled: true },
          { id: 'delete', label: 'Delete', action: async () => { const a = await msgBox(win, { title: 'Delete File', text: 'Are you sure you want to permanently delete this file?', icon: 'warn', buttons: ['Yes', 'No'] }); if (a === 'Yes') sel.forEach(n => fs.purge(n.id)); } },
          '-', { id: 'properties', label: 'Properties', disabled: true },
        ], { kind: 'bin-item' });
      }
      if (it && st.cur === 'thispc') return showMenu(e.clientX, e.clientY, [{ id: 'open', label: 'Open', action: () => go(it.dataset.id) }], { kind: 'explorer-item' });
      if (it) {
        const n = fs.get(it.dataset.id);
        return showMenu(e.clientX, e.clientY, [
          { id: 'open', label: 'Open', action: openSel },
          n.type === 'folder' ? { id: 'opennew', label: 'Open in new window', action: () => import('../os/wm.js').then(m => m.open('explorer', { folder: n.id })) } : null,
          n.ext === 'jpg' || n.ext === 'png' || n.ext === 'txt' || n.ext === 'docx' || n.ext === 'xlsx' ? { id: 'print', label: 'Print', action: () => openNode(n, 'print') } : null,
          '-',
          { id: 'cut', label: 'Cut', action: () => copyNodes(sel, true) },
          { id: 'copy', label: 'Copy', action: () => copyNodes(sel) },
          '-',
          { id: 'delete', label: 'Delete', action: () => deleteNodes(sel) },
          { id: 'rename', label: 'Rename', disabled: sel.length !== 1, action: () => startRename(n.id) },
          '-', { id: 'properties', label: 'Properties', disabled: true },
        ], { kind: 'explorer-item' });
      }
      if (st.cur === 'thispc') return;
      if (inBin()) return showMenu(e.clientX, e.clientY, [
        { id: 'refresh', label: 'Refresh', action: render },
        { id: 'empty', label: 'Empty Recycle Bin', disabled: !fs.bin.length, action: () => emptyBinConfirm(win) },
      ], { kind: 'bin' });
      showMenu(e.clientX, e.clientY, [
        { id: 'view', label: 'View', sub: [{ id: 'view-large', label: 'Large icons', checked: viewMode() === 'large', action: () => cmd('view-large') }, { id: 'view-details', label: 'Details', checked: viewMode() === 'details', action: () => cmd('view-details') }] },
        { id: 'sort', label: 'Sort by', sub: [{ id: 'sortname', label: 'Name', action: () => cmd('sortname') }, { id: 'sortdate', label: 'Date modified', action: () => cmd('sortdate') }] },
        { id: 'refresh', label: 'Refresh', action: render },
        '-',
        { id: 'paste', label: 'Paste', disabled: !canPaste(), action: () => cmd('paste') },
        '-',
        { id: 'new', label: 'New', sub: newSubmenu(curNode(), n => { render(); selectIds([n.id]); startRename(n.id); }) },
      ], { kind: 'explorer-bg' });
    });

    win.onKeyDown = e => {
      const k = e.key, ctrl = e.ctrlKey || e.metaKey;
      if (document.activeElement?.classList.contains('rename-box')) return false;
      if (document.activeElement === search || document.activeElement?.classList.contains('addr-edit')) return false;
      if (e.altKey && k === 'ArrowLeft') { $('.ex-back').click(); return true; }
      if (e.altKey && k === 'ArrowRight') { $('.ex-fwd').click(); return true; }
      if (e.altKey && k === 'ArrowUp') { $('.ex-up').click(); return true; }
      if (k === 'Backspace') { $('.ex-back').click(); return true; }
      if (k === 'F2') { cmd('rename'); return true; }
      if (k === 'Delete') { if (inBin()) return true; cmd('delete'); return true; }
      if (k === 'Enter') { openSel(); return true; }
      if (k === 'F5') { render(); return true; }
      if (ctrl && e.shiftKey && k.toLowerCase() === 'n') { newFolder(); return true; }
      if (ctrl && k.toLowerCase() === 'c') { cmd('copy'); return true; }
      if (ctrl && k.toLowerCase() === 'x') { cmd('cut'); return true; }
      if (ctrl && k.toLowerCase() === 'v') { cmd('paste'); return true; }
      if (ctrl && k.toLowerCase() === 'a') { cmd('selectall'); return true; }
      if (ctrl && k.toLowerCase() === 'w') { win.close(); return true; }
      if (ctrl && k.toLowerCase() === 'f') { search.focus(); return true; }
      if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'ArrowRight' || k === 'ArrowLeft') {
        const ids = [...win.body.querySelectorAll('.filelist .fl-item')].map(x => x.dataset.id);
        if (!ids.length) return true;
        const last = [...st.sel].pop();
        let i = ids.indexOf(last);
        const step = (k === 'ArrowDown' || k === 'ArrowRight') ? 1 : -1;
        i = i < 0 ? 0 : Math.max(0, Math.min(ids.length - 1, i + step));
        selectIds([ids[i]]);
        return true;
      }
      return false;
    };

    const off = bus.on('fs:change', () => { if (!win.closed) { for (const id of [...st.sel]) if (!fs.get(id) || (fs.get(id).parent === 'BIN') !== inBin()) st.sel.delete(id); render(); } });
    const off2 = bus.on('clip:files', () => !win.closed && renderRibbon());
    win.onClose = () => { off(); off2(); };
    if (opts.select && fs.get(opts.select)) st.sel.add(opts.select);
    render();
    bus.emit('explorer:nav', { folder: st.cur, win: win.id });
  },
});
