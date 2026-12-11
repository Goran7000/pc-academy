// Notepad: plain text, File/Edit/Format/View/Help menus, save, open, print.
import { bus, fs } from '../os/core.js';
import { registerApp, open as openApp } from '../os/wm.js';
import { menubar, msgBox, printDialog } from '../os/ui.js';
import { handleEditKeys, textMenu, copy, paste, selectAll, undo } from '../os/edit.js';
import { docHelper, doPrint, textToHtml } from './docflow.js';

registerApp('notepad', {
  title: 'Notepad', icon: 'notepad', width: 760, height: 520, keywords: 'text notes notepad',
  create(win, opts) {
    win.el.dataset.app = 'notepad';
    win.body.innerHTML = `<div class="np-menu"></div>
      <textarea class="np-text" spellcheck="false" autocorrect="off" autocapitalize="off" wrap="soft"></textarea>
      <div class="np-status"><span class="np-pos">Ln 1, Col 1</span><span>100%</span><span>Windows (CRLF)</span><span>UTF-8</span></div>`;
    const ta = win.body.querySelector('.np-text');
    let wrap = true, zoom = 100;
    const doc = win.doc = docHelper(win, {
      app: 'notepad', appTitle: 'Notepad', ext: 'txt', typeLabel: 'Text Documents (*.txt)', untitled: 'Untitled', titleStyle: 'notepad', defaultSaveName: '*.txt',
      getContent: () => ta.value,
      setContent: c => { ta.value = typeof c === 'string' ? c : ''; },
    });
    win.textarea = ta;

    const print = async () => {
      const r = await printDialog(win);
      if (!r) return;
      await doPrint(win, { app: 'notepad', title: doc.name(), pageHtml: `<div class="pp-mono">${textToHtml(ta.value)}</div>`, printerId: r.printerId, copies: r.copies });
    };
    const fontDlg = () => {
      const sizes = [12, 14, 16, 18, 20, 24];
      msgBox(win, { title: 'Font', text: 'Choose a text size:', buttons: sizes.map(s => s + ' pt').concat('Cancel') }).then(a => {
        if (a && a !== 'Cancel') { ta.style.fontSize = parseInt(a) * (zoom / 100) * 1.33 + 'px'; ta.dataset.size = parseInt(a); bus.emit('notepad:font', { size: parseInt(a) }); }
      });
    };
    const applyZoom = () => {
      const base = (+ta.dataset.size || 11) * 1.33;
      ta.style.fontSize = base * zoom / 100 + 'px';
      win.body.querySelector('.np-status span:nth-child(2)').textContent = zoom + '%';
    };

    menubar(win.body.querySelector('.np-menu'), [
      { label: 'File', items: () => [
        { id: 'new', label: 'New', shortcut: 'Ctrl+N', action: async () => { if (await doc.confirmDiscard()) doc.newDoc(); } },
        { id: 'newwin', label: 'New Window', shortcut: 'Ctrl+Shift+N', action: () => openApp('notepad') },
        { id: 'open', label: 'Open...', shortcut: 'Ctrl+O', action: () => doc.openDialog() },
        { id: 'save', label: 'Save', shortcut: 'Ctrl+S', action: () => doc.save() },
        { id: 'saveas', label: 'Save As...', shortcut: 'Ctrl+Shift+S', action: () => doc.save(true) },
        '-',
        { id: 'pagesetup', label: 'Page Setup...', disabled: true },
        { id: 'print', label: 'Print...', shortcut: 'Ctrl+P', action: print },
        '-',
        { id: 'exit', label: 'Exit', action: () => win.close() },
      ] },
      { label: 'Edit', items: () => [
        { id: 'undo', label: 'Undo', shortcut: 'Ctrl+Z', action: () => undo(ta) },
        '-',
        { id: 'cut', label: 'Cut', shortcut: 'Ctrl+X', action: () => copy(ta, 'notepad', true) },
        { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C', action: () => copy(ta, 'notepad') },
        { id: 'paste', label: 'Paste', shortcut: 'Ctrl+V', action: () => paste(ta, 'notepad') },
        { id: 'delete', label: 'Delete', shortcut: 'Del', action: () => { ta.focus(); document.execCommand('delete'); } },
        '-',
        { id: 'selectall', label: 'Select All', shortcut: 'Ctrl+A', action: () => selectAll(ta) },
        { id: 'timedate', label: 'Time/Date', shortcut: 'F5', action: () => insertTime() },
      ] },
      { label: 'Format', items: () => [
        { id: 'wrap', label: 'Word Wrap', checked: wrap, action: () => { wrap = !wrap; ta.wrap = wrap ? 'soft' : 'off'; ta.classList.toggle('nowrap', !wrap); } },
        { id: 'font', label: 'Font...', action: fontDlg },
      ] },
      { label: 'View', items: () => [
        { id: 'zoom', label: 'Zoom', sub: [
          { id: 'zoomin', label: 'Zoom In', shortcut: 'Ctrl+Plus', action: () => { zoom = Math.min(500, zoom + 10); applyZoom(); } },
          { id: 'zoomout', label: 'Zoom Out', shortcut: 'Ctrl+Minus', action: () => { zoom = Math.max(10, zoom - 10); applyZoom(); } },
          { id: 'zoomreset', label: 'Restore Default Zoom', shortcut: 'Ctrl+0', action: () => { zoom = 100; applyZoom(); } },
        ] },
        { id: 'status', label: 'Status Bar', checked: true, disabled: true },
      ] },
      { label: 'Help', items: () => [{ id: 'about', label: 'About Notepad', action: () => msgBox(win, { title: 'About Notepad', text: 'Notepad\nA simple program for writing plain text.\n\n(Practice version in PC Academy)' }) }] },
    ]);

    function insertTime() {
      const d = new Date();
      ta.focus();
      document.execCommand('insertText', false, `${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} ${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`);
    }
    const updatePos = () => {
      const before = ta.value.slice(0, ta.selectionStart);
      const ln = before.split('\n').length, col = before.length - before.lastIndexOf('\n');
      win.body.querySelector('.np-pos').textContent = `Ln ${ln}, Col ${col}`;
    };
    ta.addEventListener('input', () => { doc.setDirty(true); updatePos(); bus.emit('notepad:input', { win: win.id, text: ta.value }); });
    ta.addEventListener('keyup', updatePos);
    ta.addEventListener('click', updatePos);
    ta.addEventListener('contextmenu', e => textMenu(e, ta, 'notepad'));
    ta.addEventListener('select', () => bus.emit('text:select', { app: 'notepad', text: ta.value.substring(ta.selectionStart, ta.selectionEnd) }));
    ta.addEventListener('mouseup', () => { if (ta.selectionEnd > ta.selectionStart) bus.emit('text:select', { app: 'notepad', text: ta.value.substring(ta.selectionStart, ta.selectionEnd) }); });

    win.onKeyDown = e => {
      const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (ctrl && k === 's') { e.shiftKey ? doc.save(true) : doc.save(); return true; }
      if (ctrl && k === 'o') { doc.openDialog(); return true; }
      if (ctrl && k === 'n' && !e.shiftKey) { doc.confirmDiscard().then(ok => ok && doc.newDoc()); return true; }
      if (ctrl && k === 'n' && e.shiftKey) { openApp('notepad'); return true; }
      if (ctrl && k === 'p') { print(); return true; }
      if (ctrl && (k === '=' || k === '+')) { zoom = Math.min(500, zoom + 10); applyZoom(); return true; }
      if (ctrl && k === '-') { zoom = Math.max(10, zoom - 10); applyZoom(); return true; }
      if (ctrl && k === '0') { zoom = 100; applyZoom(); return true; }
      if (e.key === 'F5') { insertTime(); return true; }
      if (document.activeElement !== ta && !ctrl && e.key.length === 1) ta.focus();
      if (handleEditKeys(e, ta, 'notepad')) return true;
      return false;
    };
    win.onFocus = () => setTimeout(() => { if (!win.blockedBy && document.activeElement?.closest('.win') !== win.el) ta.focus(); }, 0);

    if (opts.file) doc.open(fs.get(opts.file));
    else { if (opts.text) ta.value = opts.text; doc.updateTitle(); }
    if (opts.print) setTimeout(print, 300);
    setTimeout(() => ta.focus(), 50);
  },
});
