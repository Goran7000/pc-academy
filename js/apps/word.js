// Word: a look-alike word processor with a ribbon, fonts, colours, lists, alignment,
// pictures, tables, and the File menu (Save, Save As, Open, Print).
import { bus, fs, devices } from '../os/core.js';
import { registerApp } from '../os/wm.js';
import { showMenu, fileDialog, msgBox } from '../os/ui.js';
import { handleEditKeys, textMenu, copy, paste } from '../os/edit.js';
import { docHelper, doPrint } from './docflow.js';
import { esc, h } from '../util.js';
import { ICONS, artDataUrl } from '../icons.js';

const FONTS = ['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Verdana', 'Comic Sans MS', 'Courier New'];
const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];
const COLORS = ['#000000', '#7f7f7f', '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0'];
const HILITES = ['#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#ff0000', '#c0c0c0'];

let docCount = 0;
// Some browsers report font sizes inside a zoomed page already zoomed, others don't: measure it.
// The page's own font size is 11pt (14.67px).
const zoomFactor = page => (parseFloat(getComputedStyle(page).fontSize) || 14.667) / 14.667;
export function resetWord() { docCount = 0; }

registerApp('word', {
  title: 'Word', icon: 'word', width: 980, height: 640, titleClass: 'office word', keywords: 'word document letter',
  create(win, opts) {
    win.el.dataset.app = 'word';
    const untitled = `Document${++docCount}`;
    win.body.innerHTML = `
      <div class="of-ribbon">
        <div class="of-tabs"><span class="of-file">File</span><span class="of-tab sel" data-tab="home">Home</span><span class="of-tab" data-tab="insert">Insert</span><span class="of-tab" data-tab="view">View</span>
          <span class="of-qat"><button data-cmd="save" title="Save (Ctrl+S)">💾</button><button data-cmd="undo" title="Undo (Ctrl+Z)">↶</button><button data-cmd="redo" title="Redo (Ctrl+Y)">↷</button></span></div>
        <div class="of-body"></div>
      </div>
      <div class="wd-canvas"><div class="wd-page" contenteditable="true" spellcheck="true" data-rich="1" autocapitalize="off"></div></div>
      <div class="of-status"><span class="wd-pages">Page 1 of 1</span><span class="wd-words">0 words</span><span class="of-zoom"><button data-z="-">−</button><span class="wd-zoomv">100%</span><button data-z="+">+</button></span></div>
      <div class="backstage hidden"></div>`;
    const $ = s => win.body.querySelector(s);
    const page = $('.wd-page');
    let zoom = 100, tab = 'home';
    win.word = { page };

    const doc = win.doc = docHelper(win, {
      app: 'word', appTitle: 'Word', ext: 'docx', typeLabel: 'Word Document (*.docx)', untitled, titleStyle: 'office',
      getContent: () => ({ html: page.innerHTML }),
      setContent: c => { page.innerHTML = c?.html || '<p><br></p>'; updateStatus(); },
      suggestName: () => (page.innerText.trim().split('\n')[0] || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 40).trim() || untitled,
    });

    try { document.execCommand('styleWithCSS', false, true); } catch {}
    const exec = (c, v = null) => {
      page.focus();
      restoreSel();
      document.execCommand(c, false, v);
      doc.setDirty(true);
      updateState();
      bus.emit('word:format', { cmd: c, value: v, win: win.id });
    };
    // Keep the selection when a ribbon control takes focus.
    let savedRange = null;
    const saveSel = () => {
      const s = window.getSelection();
      if (s.rangeCount && page.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange();
    };
    const restoreSel = () => {
      if (!savedRange) return;
      const s = window.getSelection();
      if (s.rangeCount && page.contains(s.anchorNode)) return;
      s.removeAllRanges(); s.addRange(savedRange);
    };
    document.addEventListener('selectionchange', () => { if (!win.closed && page.contains(window.getSelection().anchorNode)) { saveSel(); updateState(); } });

    function setSize(pt) {
      exec('fontSize', 7);
      page.querySelectorAll('font[size="7"]').forEach(f => { const sp = document.createElement('span'); sp.style.fontSize = pt + 'pt'; sp.innerHTML = f.innerHTML; f.replaceWith(sp); });
      page.querySelectorAll('span[style*="xxx-large"], span[style*="-webkit-xxx-large"]').forEach(sp => { sp.style.fontSize = pt + 'pt'; });
      bus.emit('word:format', { cmd: 'fontSizePt', value: pt, win: win.id });
      updateState();
    }

    function ribbon() {
      win.body.querySelectorAll('.of-tab').forEach(t => t.classList.toggle('sel', t.dataset.tab === tab));
      const b = (cmd, label, icon, big = false, title = '') => `<button class="rb-btn ${big ? 'big' : ''}" data-cmd="${cmd}" title="${esc(title || label)}">${icon}${label ? `<span>${label}</span>` : ''}</button>`;
      let html = '';
      if (tab === 'home') {
        html = `
          <div class="rb-group">${b('paste', 'Paste', '📋', true, 'Paste (Ctrl+V)')}<div class="rb-col">${b('cut', 'Cut', '✂', false, 'Cut (Ctrl+X)')}${b('copy', 'Copy', '⧉', false, 'Copy (Ctrl+C)')}</div><label>Clipboard</label></div>
          <div class="rb-group font"><div class="rb-row"><select class="wd-font" title="Font">${FONTS.map(f => `<option style="font-family:'${f}'">${f}</option>`).join('')}</select>
              <select class="wd-size" title="Font Size">${SIZES.map(s => `<option>${s}</option>`).join('')}</select>
              ${b('grow', '', 'A⁺', false, 'Increase Font Size')}${b('shrink', '', 'A⁻', false, 'Decrease Font Size')}</div>
            <div class="rb-row">${b('bold', '', '<b>B</b>', false, 'Bold (Ctrl+B)')}${b('italic', '', '<i>I</i>', false, 'Italic (Ctrl+I)')}${b('underline', '', '<u>U</u>', false, 'Underline (Ctrl+U)')}
              ${b('hilite', '', '<span class="hl">ab</span>▾', false, 'Text Highlight Color')}${b('color', '', '<span class="fc">A</span>▾', false, 'Font Color')}</div><label>Font</label></div>
          <div class="rb-group"><div class="rb-row">${b('bullets', '', '•≡', false, 'Bullets')}${b('numbers', '', '1≡', false, 'Numbering')}</div>
            <div class="rb-row">${b('left', '', '⫷', false, 'Align Left (Ctrl+L)')}${b('center', '', '☰', false, 'Center (Ctrl+E)')}${b('right', '', '⫸', false, 'Align Right (Ctrl+R)')}${b('justify', '', '▤', false, 'Justify (Ctrl+J)')}</div><label>Paragraph</label></div>
          <div class="rb-group styles">${['Normal', 'Title', 'Heading 1', 'Heading 2'].map(s => `<button class="style-btn" data-style="${s}"><span class="st-${s.replace(' ', '')}">AaBbCc</span><small>${s}</small></button>`).join('')}<label>Styles</label></div>`;
      } else if (tab === 'insert') {
        html = `<div class="rb-group">${b('picture', 'Pictures', ICONS.photos, true, 'Insert a picture from this computer')}<label>Illustrations</label></div>
          <div class="rb-group">${b('table', 'Table', '▦', true, 'Insert a table')}<label>Tables</label></div>
          <div class="rb-group">${b('date', 'Date & Time', '📅', true, 'Insert today\'s date')}<label>Text</label></div>`;
      } else {
        html = `<div class="rb-group">${b('zoomin', 'Zoom In', '🔍+', true)}${b('zoomout', 'Zoom Out', '🔍−', true)}${b('zoom100', '100%', '1:1', true)}<label>Zoom</label></div>`;
      }
      $('.of-body').innerHTML = html;
      $('.of-body').querySelectorAll('select').forEach(s => s.addEventListener('pointerdown', saveSel));
      $('.wd-font')?.addEventListener('change', e => { exec('fontName', e.target.value); });
      $('.wd-size')?.addEventListener('change', e => { page.focus(); restoreSel(); setSize(+e.target.value); });
      updateState();
    }

    function updateState() {
      if (tab !== 'home') return;
      const st = c => { try { return document.queryCommandState(c); } catch { return false; } };
      const on = (cmd, v) => $(`.of-body [data-cmd="${cmd}"]`)?.classList.toggle('on', v);
      on('bold', st('bold')); on('italic', st('italic')); on('underline', st('underline'));
      on('bullets', st('insertUnorderedList')); on('numbers', st('insertOrderedList'));
      on('left', st('justifyLeft')); on('center', st('justifyCenter')); on('right', st('justifyRight')); on('justify', st('justifyFull'));
      const s = window.getSelection();
      let el = s.anchorNode && page.contains(s.anchorNode) ? s.anchorNode : null;
      if (el && el.nodeType === 3) el = el.parentElement;
      if (el) {
        const cs = getComputedStyle(el);
        const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        const fsel = $('.wd-font'); if (fsel && FONTS.includes(fam)) fsel.value = fam;
        const pt = Math.round(parseFloat(cs.fontSize) * 0.75 / zoomFactor(page));
        const ssel = $('.wd-size');
        if (ssel) { if (![...ssel.options].some(o => +o.value === pt)) ssel.insertAdjacentHTML('afterbegin', `<option>${pt}</option>`); ssel.value = String(pt); }
      }
    }

    function palette(btn, colors, cmd) {
      const r = btn.getBoundingClientRect();
      const pop = h(`<div class="palette">${colors.map(c => `<button style="background:${c}" data-c="${c}" title="${c}"></button>`).join('')}${cmd === 'hiliteColor' ? '<button class="none" data-c="transparent">No Color</button>' : ''}</div>`);
      pop.style.left = r.left + 'px'; pop.style.top = r.bottom + 'px';
      document.body.appendChild(pop);
      const close = e => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close, true); } };
      setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
      pop.addEventListener('click', e => { const c = e.target.dataset.c; if (!c) return; pop.remove(); document.removeEventListener('pointerdown', close, true); exec(cmd, c); bus.emit('word:color', { cmd, color: c }); });
      bus.emit('word:palette', { cmd });
    }

    async function insertPicture() {
      const r = await fileDialog(win, { mode: 'open', title: 'Insert Picture', types: [{ label: 'All Pictures (*.jpg;*.png)', ext: ['jpg', 'png'] }], start: fs.special.Pictures });
      if (!r) return;
      const n = r.node;
      page.focus(); restoreSel();
      document.execCommand('insertHTML', false, `<img src="${artDataUrl(n.content?.art || 'beach')}" data-art="${esc(n.content?.art || 'beach')}" data-name="${esc(n.name)}" style="width:320px;max-width:100%">`);
      doc.setDirty(true);
      bus.emit('word:picture', { node: n.id, win: win.id });
    }

    function insertTable(btn) {
      const r = btn.getBoundingClientRect();
      const pop = h(`<div class="tblpick"><div class="tp-grid">${Array.from({ length: 36 }, (_, i) => `<i data-r="${Math.floor(i / 6) + 1}" data-c="${(i % 6) + 1}"></i>`).join('')}</div><div class="tp-label">Insert Table</div></div>`);
      pop.style.left = r.left + 'px'; pop.style.top = r.bottom + 'px';
      document.body.appendChild(pop);
      pop.addEventListener('pointerover', e => {
        const c = e.target.dataset; if (!c.r) return;
        pop.querySelectorAll('i').forEach(x => x.classList.toggle('on', +x.dataset.r <= +c.r && +x.dataset.c <= +c.c));
        pop.querySelector('.tp-label').textContent = `${c.c}x${c.r} Table`;
      });
      const close = e => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', close, true); } };
      setTimeout(() => document.addEventListener('pointerdown', close, true), 0);
      pop.addEventListener('click', e => {
        const c = e.target.dataset; if (!c.r) return;
        pop.remove(); document.removeEventListener('pointerdown', close, true);
        const rows = Array.from({ length: +c.r }, () => `<tr>${Array.from({ length: +c.c }, () => '<td><br></td>').join('')}</tr>`).join('');
        page.focus(); restoreSel();
        document.execCommand('insertHTML', false, `<table class="wd-table"><tbody>${rows}</tbody></table><p><br></p>`);
        doc.setDirty(true);
        bus.emit('word:table', { rows: +c.r, cols: +c.c });
      });
    }

    function applyStyle(s) {
      const map = { Normal: 'P', Title: 'H1', 'Heading 1': 'H2', 'Heading 2': 'H3' };
      exec('formatBlock', map[s]);
      bus.emit('word:style', { style: s });
    }

    const zoomTo = z => {
      zoom = Math.max(50, Math.min(200, z));
      page.style.zoom = zoom / 100;
      $('.wd-zoomv').textContent = zoom + '%';
      bus.emit('word:zoom', { zoom });
    };

    function cmd(c, btn) {
      switch (c) {
        case 'save': doc.save(); break;
        case 'undo': exec('undo'); break;
        case 'redo': exec('redo'); break;
        case 'paste': page.focus(); restoreSel(); paste(page, 'word', { rich: true }); doc.setDirty(true); break;
        case 'cut': page.focus(); restoreSel(); copy(page, 'word', true); doc.setDirty(true); break;
        case 'copy': page.focus(); restoreSel(); copy(page, 'word'); break;
        case 'bold': case 'italic': case 'underline': exec(c); break;
        case 'grow': case 'shrink': {
          const cur = +$('.wd-size').value || 11;
          const i = SIZES.findIndex(s => s >= cur);
          const next = c === 'grow' ? SIZES[Math.min(SIZES.length - 1, (SIZES[i] === cur ? i + 1 : i))] : SIZES[Math.max(0, i - 1)];
          page.focus(); restoreSel(); setSize(next); break;
        }
        case 'color': palette(btn, COLORS, 'foreColor'); break;
        case 'hilite': palette(btn, HILITES, 'hiliteColor'); break;
        case 'bullets': exec('insertUnorderedList'); break;
        case 'numbers': exec('insertOrderedList'); break;
        case 'left': exec('justifyLeft'); break;
        case 'center': exec('justifyCenter'); break;
        case 'right': exec('justifyRight'); break;
        case 'justify': exec('justifyFull'); break;
        case 'picture': insertPicture(); break;
        case 'table': insertTable(btn); break;
        case 'date': { const d = new Date(); page.focus(); restoreSel(); document.execCommand('insertText', false, d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })); doc.setDirty(true); break; }
        case 'zoomin': zoomTo(zoom + 10); break;
        case 'zoomout': zoomTo(zoom - 10); break;
        case 'zoom100': zoomTo(100); break;
      }
    }

    win.body.querySelector('.of-ribbon').addEventListener('pointerdown', e => { if (e.target.closest('button')) { saveSel(); e.preventDefault(); } });
    win.body.querySelector('.of-ribbon').addEventListener('click', e => {
      const t = e.target.closest('.of-tab');
      if (t) { tab = t.dataset.tab; ribbon(); bus.emit('word:tab', { tab }); return; }
      if (e.target.closest('.of-file')) { backstage('info'); return; }
      const st = e.target.closest('.style-btn');
      if (st) { applyStyle(st.dataset.style); return; }
      const b = e.target.closest('[data-cmd]');
      if (b) cmd(b.dataset.cmd, b);
    });
    win.body.querySelector('.of-zoom').addEventListener('click', e => { const z = e.target.dataset.z; if (z) zoomTo(zoom + (z === '+' ? 10 : -10)); });

    /* ---- File menu (backstage) ---- */
    function backstage(pane) {
      const bs = $('.backstage');
      bs.classList.remove('hidden');
      bus.emit('word:backstage', { pane });
      const items = [['back', '← '], ['new', 'New'], ['open', 'Open'], ['info', 'Info'], ['save', 'Save'], ['saveas', 'Save As'], ['print', 'Print'], ['close', 'Close']];
      let sel = devices.defaultPrinter;
      let body = '';
      if (pane === 'print') {
        body = `<h1>Print</h1><div class="bs-print"><div class="bs-pcol">
            <div class="bs-copies"><button class="bs-printbtn" data-act="doprint">🖨<span>Print</span></button><label>Copies: <input type="number" class="bs-ncopies" value="1" min="1" max="20"></label></div>
            <h3>Printer</h3><div class="bs-printer" tabindex="0"></div>
            <h3>Settings</h3><div class="bs-set">Print All Pages<br><small>The whole thing</small></div><div class="bs-set">Portrait Orientation</div><div class="bs-set">Letter<br><small>8.5" x 11"</small></div></div>
            <div class="bs-preview"><div class="pp-page"><div class="pp-inner">${page.innerHTML}</div></div></div></div>`;
      } else if (pane === 'new') {
        body = `<h1>New</h1><div class="bs-tiles"><div class="bs-tile" data-act="blank"><div class="bs-blank"></div>Blank document</div></div>`;
      } else {
        body = `<h1>Info</h1><h2>${esc(doc.name())}</h2><p>${doc.file ? esc(fs.path(doc.file)) : 'This document has not been saved yet.'}</p><p class="muted">Words: ${countWords()}</p>`;
      }
      bs.innerHTML = `<div class="bs-side">${items.map(([id, l]) => `<div class="bs-item ${id === pane ? 'sel' : ''}" data-act="${id}">${l}</div>`).join('')}</div><div class="bs-main">${body}</div>`;
      const renderPrinter = () => {
        const p = devices.printer(sel);
        const pe = bs.querySelector('.bs-printer');
        if (pe) pe.innerHTML = `${ICONS[p.icon]}<div><b>${esc(p.name)}</b><small>${p.status}</small></div><span class="dd">▾</span>`;
      };
      renderPrinter();
      bs.onclick = async e => {
        const a = e.target.closest('[data-act]')?.dataset.act;
        if (e.target.closest('.bs-printer')) {
          const r = e.target.closest('.bs-printer').getBoundingClientRect();
          showMenu(r.left, r.bottom, devices.printers.map(p => ({ id: 'printer-' + p.id, label: p.name + (p.id === devices.defaultPrinter ? ' (default)' : ''), icon: p.icon, action: () => { sel = p.id; renderPrinter(); bus.emit('print:select', { printer: p.id, app: 'word' }); } })), { kind: 'printer-list', minWidth: r.width });
          return;
        }
        if (!a) return;
        if (a === 'back') { bs.classList.add('hidden'); page.focus(); return; }
        if (a === 'new' || a === 'info' || a === 'print') { backstage(a); return; }
        if (a === 'blank') { bs.classList.add('hidden'); (await import('../os/wm.js')).open('word'); return; }
        if (a === 'open') { bs.classList.add('hidden'); doc.openDialog(); return; }
        if (a === 'save') { bs.classList.add('hidden'); doc.save(); return; }
        if (a === 'saveas') { bs.classList.add('hidden'); doc.save(true); return; }
        if (a === 'close') { bs.classList.add('hidden'); win.close(); return; }
        if (a === 'doprint') {
          const copies = Math.max(1, +bs.querySelector('.bs-ncopies').value || 1);
          bs.classList.add('hidden');
          await doPrint(win, { app: 'word', title: doc.name(), pageHtml: page.innerHTML, printerId: sel, copies });
        }
      };
    }

    const countWords = () => (page.innerText.trim().match(/\S+/g) || []).length;
    function updateStatus() {
      const n = countWords();
      $('.wd-words').textContent = `${n} word${n === 1 ? '' : 's'}`;
      const pages = Math.max(1, Math.ceil(page.scrollHeight / 1056));
      $('.wd-pages').textContent = `Page 1 of ${pages}`;
    }

    page.addEventListener('input', () => { doc.setDirty(true); updateStatus(); bus.emit('word:input', { win: win.id }); });
    page.addEventListener('contextmenu', e => textMenu(e, page, 'word', { rich: true, extra: ['-', { id: 'font', label: 'Font...', action: () => { tab = 'home'; ribbon(); } }] }));
    page.addEventListener('mouseup', () => { const t = window.getSelection().toString(); if (t) bus.emit('text:select', { app: 'word', text: t }); });

    win.onKeyDown = e => {
      const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (!$('.backstage').classList.contains('hidden')) {
        if (e.key === 'Escape') { $('.backstage').classList.add('hidden'); return true; }
        return false;
      }
      if (ctrl && k === 's') { e.shiftKey ? doc.save(true) : doc.save(); return true; }
      if (ctrl && k === 'o') { doc.openDialog(); return true; }
      if (ctrl && k === 'p') { backstage('print'); return true; }
      if (ctrl && k === 'n') { import('../os/wm.js').then(m => m.open('word')); return true; }
      if (ctrl && k === 'b') { exec('bold'); return true; }
      if (ctrl && k === 'i') { exec('italic'); return true; }
      if (ctrl && k === 'u') { exec('underline'); return true; }
      if (ctrl && k === 'e') { exec('justifyCenter'); return true; }
      if (ctrl && k === 'l') { exec('justifyLeft'); return true; }
      if (ctrl && k === 'r') { exec('justifyRight'); return true; }
      if (ctrl && k === 'j') { exec('justifyFull'); return true; }
      if (ctrl && (k === ']' || (e.shiftKey && k === '>'))) { cmd('grow'); return true; }
      if (ctrl && (k === '[' || (e.shiftKey && k === '<'))) { cmd('shrink'); return true; }
      if (ctrl && k === 'w') { win.close(); return true; }
      if (handleEditKeys(e, page, 'word', { rich: true })) { if (k !== 'c') doc.setDirty(true); updateStatus(); return true; }
      if (document.activeElement !== page && !ctrl && e.key.length === 1 && !e.target.closest?.('select,input')) page.focus();
      return false;
    };
    win.onFocus = () => setTimeout(() => { if (!win.blockedBy && !win.el.contains(document.activeElement)) page.focus(); }, 0);

    ribbon();
    if (opts.file) doc.open(fs.get(opts.file));
    else { page.innerHTML = opts.html || '<p><br></p>'; doc.updateTitle(); updateStatus(); }
    if (opts.print) setTimeout(() => backstage('print'), 300);
    setTimeout(() => page.focus(), 60);
    // Bigger text size in Settings: start the page zoomed in too, as far as the window width allows.
    setTimeout(() => {
      const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scale')) || 1;
      const fit = ($('.wd-canvas').clientWidth - 30) / 816 * 100;
      const z = Math.floor(Math.min(sc * 100, fit) / 10) * 10;
      if (z > 100) zoomTo(z);
    }, 80);
  },
});

// Helpers for lessons: does the document show `text` with a given style?
export function wordStyleOf(page, text) {
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    if (n.textContent.toLowerCase().includes(text.toLowerCase())) {
      const el = n.parentElement;
      const cs = getComputedStyle(el);
      let block = el;
      while (block && block !== page && getComputedStyle(block).display === 'inline') block = block.parentElement;
      return {
        bold: +cs.fontWeight >= 600 || cs.fontWeight === 'bold',
        italic: cs.fontStyle === 'italic',
        underline: (() => { let e = el; while (e && e !== page) { if (getComputedStyle(e).textDecorationLine.includes('underline')) return true; e = e.parentElement; } return false; })(),
        sizePt: Math.round(parseFloat(cs.fontSize) * 0.75 / zoomFactor(page)),
        color: cs.color,
        font: cs.fontFamily,
        align: block ? getComputedStyle(block).textAlign : 'left',
        inList: !!el.closest('li'),
        bg: (() => { let e = el; while (e && e !== page) { const b = getComputedStyle(e).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; e = e.parentElement; } return null; })(),
      };
    }
  }
  return null;
}
