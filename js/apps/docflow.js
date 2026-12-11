// Shared document handling for Notepad, Word and Excel: titles, Save / Save As, the
// "Do you want to save changes?" question, and printing to a printer or to a PDF file.
import { bus, fs, devices } from '../os/core.js';
import { fileDialog, msgBox, busy } from '../os/ui.js';

export function docHelper(win, cfg) {
  // cfg: { app, appTitle, ext, typeLabel, untitled, getContent, setContent, titleStyle: 'notepad'|'office' }
  const d = {
    file: null, dirty: false,
    name() { return d.file ? d.file.name : cfg.untitled; },
    updateTitle() {
      const n = d.name();
      win.setTitle(cfg.titleStyle === 'notepad' ? `${d.dirty ? '*' : ''}${n} - ${cfg.appTitle}` : `${n} - ${cfg.appTitle}`);
      win.onTitle?.();
    },
    setDirty(v = true) { if (d.dirty !== v) { d.dirty = v; d.updateTitle(); } },
    open(node) {
      d.file = node;
      cfg.setContent(node.content);
      d.dirty = false;
      d.updateTitle();
      bus.emit('doc:open', { app: cfg.app, node, win: win.id });
    },
    newDoc() {
      d.file = null;
      cfg.setContent(null);
      d.dirty = false;
      d.updateTitle();
    },
    async save(as = false) {
      if (d.file && !as && d.file.parent !== 'BIN' && fs.get(d.file.id)) {
        fs.write(d.file, cfg.getContent());
        d.setDirty(false);
        bus.emit('doc:save', { app: cfg.app, node: d.file, as: false, win: win.id });
        return true;
      }
      const start = d.file && fs.get(d.file.parent) ? fs.get(d.file.parent) : fs.special.Documents;
      const r = await fileDialog(win, { mode: 'save', title: 'Save As', defaultName: d.file ? d.file.name : cfg.suggestName?.() || cfg.defaultSaveName || cfg.untitled, types: [{ label: cfg.typeLabel, ext: cfg.ext }], start });
      if (!r) return false;
      let node = r.existing;
      if (node) fs.write(node, cfg.getContent());
      else node = fs.create(r.folder, { name: r.name, ext: cfg.ext, content: cfg.getContent() });
      d.file = node;
      d.dirty = false;
      d.updateTitle();
      bus.emit('doc:save', { app: cfg.app, node, as: true, folder: r.folder.id, win: win.id });
      return true;
    },
    async openDialog() {
      if (!(await d.confirmDiscard())) return;
      const r = await fileDialog(win, { mode: 'open', title: 'Open', types: [{ label: cfg.typeLabel, ext: cfg.ext }, { label: 'All Files (*.*)', ext: '*' }], start: d.file ? fs.get(d.file.parent) : fs.special.Documents });
      if (!r) return;
      if (r.node.ext !== cfg.ext) {
        const { openNode } = await import('../os/files.js');
        openNode(r.node, cfg.app);
        return;
      }
      d.open(r.node);
    },
    async confirmDiscard() {
      if (!d.dirty) return true;
      bus.emit('doc:askSave', { app: cfg.app, win: win.id });
      const a = await msgBox(win, {
        title: cfg.appTitle,
        text: cfg.titleStyle === 'notepad' ? `Do you want to save changes to ${d.file ? fs.path(d.file) : cfg.untitled}?` : `Want to save your changes to "${d.name()}"?`,
        icon: cfg.titleStyle === 'notepad' ? '' : 'warn', buttons: ['Save', "Don't Save", 'Cancel'],
      });
      if (a === 'Cancel') return false;
      if (a === 'Save') return d.save();
      bus.emit('doc:discard', { app: cfg.app, win: win.id });
      return true;
    },
  };
  win.beforeClose = () => d.confirmDiscard();
  return d;
}

// Print to a paper printer (pages appear on the desk) or to "Microsoft Print to PDF" (a .pdf file).
export async function doPrint(win, { app, title, pageHtml, printerId, copies = 1 }) {
  const p = devices.printer(printerId) || devices.printer(devices.defaultPrinter);
  if (p.pdf) {
    const r = await fileDialog(win, { mode: 'save', title: 'Save Print Output As', defaultName: title, types: [{ label: 'PDF Document (*.pdf)', ext: 'pdf' }], start: fs.special.Documents });
    if (!r) return false;
    const content = { title, pages: [pageHtml] };
    let node = r.existing;
    if (node) fs.write(node, content); else node = fs.create(r.folder, { name: r.name, ext: 'pdf', content });
    bus.emit('print', { app, printer: p.id, title, copies: 1, pdf: true, node, folder: r.folder.id, pageHtml });
    return true;
  }
  await busy(win, `Printing "${title}" on ${p.name}…`, 1300);
  bus.emit('print', { app, printer: p.id, title, copies, pdf: false, pageHtml });
  return true;
}

export function textToHtml(t) {
  return String(t || '').split('\n').map(l => `<div>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;') || '&nbsp;'}</div>`).join('');
}
