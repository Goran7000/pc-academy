// The pretend computer's "insides": event bus, file system, clipboard, printers and scanners.
import { uid } from '../util.js';

/* ---------------- Event bus: every action is announced here so lessons can watch ---------------- */
const handlers = {};
export const bus = {
  on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); return () => bus.off(type, fn); },
  off(type, fn) { handlers[type] = (handlers[type] || []).filter(f => f !== fn); },
  emit(type, data = {}) {
    const e = { type, ...data, t: performance.now() };
    for (const fn of [...(handlers[type] || []), ...(handlers['*'] || [])]) {
      try { fn(e); } catch (err) { console.error(err); }
    }
  },
};

/* ---------------- File system ---------------- */
export const SPECIAL = ['Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Videos'];
const SPECIAL_ICON = { Desktop: 'folderDesktop', Documents: 'folderDocs', Downloads: 'folderDown', Music: 'folderMusic', Pictures: 'folderPics', Videos: 'folderVideo' };
const BAD_CHARS = /[\\/:*?"<>|]/;
export const TYPE_NAMES = {
  folder: 'File folder', txt: 'Text Document', docx: 'Microsoft Word Document', xlsx: 'Microsoft Excel Worksheet',
  pdf: 'PDF Document', jpg: 'JPG File', png: 'PNG File', lnk: 'Shortcut',
};

class FileSystem {
  constructor() { this.reset('User'); }

  reset(userName) {
    this.nodes = {};
    this.bin = []; // { id, from, at }
    this.user = userName;
    const mk = (name, parent, extra = {}) => {
      const n = { id: uid('n'), name, type: 'folder', parent: parent ? parent.id : null, children: [], created: Date.now(), modified: Date.now(), ...extra };
      this.nodes[n.id] = n;
      if (parent) parent.children.push(n.id);
      return n;
    };
    this.root = mk('Local Disk (C:)', null, { icon: 'drive', protected: true });
    const users = mk('Users', this.root, { protected: true });
    mk('Program Files', this.root, { protected: true });
    mk('Windows', this.root, { protected: true });
    const home = mk(userName, users, { protected: true });
    this.home = home;
    this.special = {};
    for (const s of SPECIAL) this.special[s] = mk(s, home, { protected: true, icon: SPECIAL_ICON[s] });
    bus.emit('fs:change', {});
  }

  get(id) { return this.nodes[id] || null; }
  fullName(n) { return n.type === 'file' && n.ext ? `${n.name}.${n.ext}` : n.name; }
  typeName(n) { return n.type === 'folder' ? TYPE_NAMES.folder : TYPE_NAMES[n.ext] || `${(n.ext || '').toUpperCase()} File`; }

  children(n) {
    if (!n) return [];
    return n.children.map(id => this.nodes[id]).filter(Boolean)
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, undefined, { numeric: true }) : a.type === 'folder' ? -1 : 1));
  }

  // "Documents\\Recipes" or "C:\\Users\\Vera\\Documents"
  byPath(path) {
    if (!path) return null;
    if (typeof path === 'object') return path;
    const parts = path.split(/[\\/]/).filter(Boolean);
    let cur;
    if (/^c:$/i.test(parts[0])) { cur = this.root; parts.shift(); }
    else if (this.special[parts[0]]) { cur = this.special[parts.shift()]; }
    else return null;
    for (const p of parts) {
      cur = this.children(cur).find(c => c.name.toLowerCase() === p.toLowerCase() || this.fullName(c).toLowerCase() === p.toLowerCase());
      if (!cur) return null;
    }
    return cur;
  }

  ancestors(n) {
    const out = [];
    let c = n;
    while (c) { out.unshift(c); c = c.parent ? this.nodes[c.parent] : null; }
    return out;
  }
  isInside(n, folder) { return this.ancestors(n).some(a => a.id === folder.id); }
  specialOf(n) { return this.ancestors(n).find(a => Object.values(this.special).includes(a)); }

  // Path as Windows writes it, e.g. C:\Users\Vera\Documents\Recipes
  path(n) { return this.ancestors(n).map((a, i) => (i === 0 ? 'C:' : a.name)).join('\\') + (n === this.root ? '\\' : ''); }

  // Crumbs for the address bar: This PC > Documents > Recipes
  crumbs(n) {
    const sp = this.specialOf(n);
    const anc = this.ancestors(n);
    if (sp) return [{ label: 'This PC', id: 'thispc' }, ...anc.slice(anc.indexOf(sp)).map(a => ({ label: a.name, id: a.id }))];
    return [{ label: 'This PC', id: 'thispc' }, ...anc.map(a => ({ label: a.name, id: a.id }))];
  }

  uniqueName(parent, base, ext = '', copyStyle = false) {
    const taken = new Set(this.children(parent).map(c => this.fullName(c).toLowerCase()));
    const full = nm => (ext ? `${nm}.${ext}` : nm).toLowerCase();
    if (!taken.has(full(base))) return base;
    if (copyStyle) {
      if (!taken.has(full(`${base} - Copy`))) return `${base} - Copy`;
      for (let i = 2; ; i++) if (!taken.has(full(`${base} - Copy (${i})`))) return `${base} - Copy (${i})`;
    }
    for (let i = 2; ; i++) if (!taken.has(full(`${base} (${i})`))) return `${base} (${i})`;
  }

  create(parent, { name, type = 'file', ext = '', content = null, ...rest }, quiet = false) {
    parent = this.byPath(parent) || parent;
    if (!parent) throw new Error('No such folder');
    const n = {
      id: uid('n'), name: this.uniqueName(parent, name || (type === 'folder' ? 'New folder' : 'New Text Document'), ext),
      type, ext, content, parent: parent.id, children: type === 'folder' ? [] : undefined,
      created: Date.now(), modified: Date.now(), ...rest,
    };
    this.nodes[n.id] = n;
    parent.children.push(n.id);
    if (!quiet) bus.emit('fs:create', { node: n, parent });
    bus.emit('fs:change', {});
    return n;
  }
  mkdir(parent, name = 'New folder', quiet = false) { return this.create(parent, { name, type: 'folder' }, quiet); }

  // Makes sure a folder path exists (used by lesson setup). Returns the folder.
  ensureFolder(path) {
    const parts = path.split(/[\\/]/).filter(Boolean);
    let cur = this.special[parts[0]] || this.root;
    for (const p of parts.slice(1)) {
      cur = this.children(cur).find(c => c.type === 'folder' && c.name.toLowerCase() === p.toLowerCase()) || this.mkdir(cur, p, true);
    }
    return cur;
  }
  ensureFile(folderPath, name, ext, content, extra = {}) {
    const folder = this.ensureFolder(folderPath);
    const existing = this.children(folder).find(c => c.type === 'file' && c.name.toLowerCase() === name.toLowerCase() && c.ext === ext);
    if (existing) { existing.content = content; Object.assign(existing, extra); return existing; }
    return this.create(folder, { name, ext, content, ...extra }, true);
  }

  validName(name) {
    if (!name || !name.trim()) return 'You must type a file name.';
    if (BAD_CHARS.test(name)) return 'A file name can\'t contain any of the following characters:  \\ / : * ? " < > |';
    return null;
  }

  rename(n, newName) {
    if (n.protected) return 'This folder is part of Windows and can\'t be renamed here.';
    newName = newName.trim();
    let ext = n.ext;
    // If the person typed an extension, keep the name part only.
    if (n.type === 'file' && ext && newName.toLowerCase().endsWith('.' + ext)) newName = newName.slice(0, -(ext.length + 1));
    const err = this.validName(newName);
    if (err) return err;
    if (newName === n.name) return null;
    const parent = this.nodes[n.parent];
    if (this.children(parent).some(c => c !== n && this.fullName(c).toLowerCase() === (ext ? `${newName}.${ext}` : newName).toLowerCase())) {
      return `There is already a ${n.type === 'folder' ? 'folder' : 'file'} with the same name in this location.`;
    }
    const old = n.name;
    n.name = newName;
    n.modified = Date.now();
    bus.emit('fs:rename', { node: n, old });
    bus.emit('fs:change', {});
    return null;
  }

  detach(n) {
    const p = this.nodes[n.parent];
    if (p) p.children = p.children.filter(id => id !== n.id);
  }

  move(n, dest) {
    dest = this.byPath(dest) || dest;
    if (n.protected) return 'This folder is part of Windows and can\'t be moved here.';
    if (n.parent === dest.id) return null;
    if (n.type === 'folder' && this.isInside(dest, n)) return 'The destination folder is inside the folder you are moving.';
    const from = this.nodes[n.parent];
    this.detach(n);
    n.name = this.uniqueName(dest, n.name, n.ext);
    n.parent = dest.id;
    dest.children.push(n.id);
    bus.emit('fs:move', { node: n, from, to: dest });
    bus.emit('fs:change', {});
    return null;
  }

  clone(n, parentId) {
    const c = { ...n, id: uid('n'), parent: parentId, created: Date.now(), content: n.content && typeof n.content === 'object' ? JSON.parse(JSON.stringify(n.content)) : n.content };
    delete c.protected;
    this.nodes[c.id] = c;
    if (n.type === 'folder') c.children = n.children.map(id => this.clone(this.nodes[id], c.id).id);
    return c;
  }

  copy(n, dest) {
    dest = this.byPath(dest) || dest;
    if (n.type === 'folder' && this.isInside(dest, n)) return { error: 'The destination folder is inside the folder you are copying.' };
    const c = this.clone(n, dest.id);
    c.name = this.uniqueName(dest, n.name, n.ext, n.parent === dest.id);
    dest.children.push(c.id);
    bus.emit('fs:copy', { node: c, src: n, to: dest });
    bus.emit('fs:change', {});
    return { node: c };
  }

  remove(n) {
    if (n.protected) return 'This folder is part of Windows and can\'t be deleted here.';
    const from = this.nodes[n.parent];
    this.detach(n);
    n.parent = 'BIN';
    this.bin.push({ id: n.id, from: from.id, at: Date.now() });
    bus.emit('fs:delete', { node: n, from });
    bus.emit('fs:change', {});
    return null;
  }

  restore(id) {
    const item = this.bin.find(b => b.id === id);
    if (!item) return;
    const n = this.nodes[id];
    const dest = this.nodes[item.from] && this.nodes[item.from].parent !== 'BIN' ? this.nodes[item.from] : this.special.Desktop;
    this.bin = this.bin.filter(b => b !== item);
    n.name = this.uniqueName(dest, n.name, n.ext);
    n.parent = dest.id;
    dest.children.push(n.id);
    bus.emit('fs:restore', { node: n, to: dest });
    bus.emit('fs:change', {});
  }

  purge(id) {
    const n = this.nodes[id];
    this.bin = this.bin.filter(b => b.id !== id);
    const kill = x => { if (x.children) x.children.forEach(c => kill(this.nodes[c])); delete this.nodes[x.id]; };
    if (n) kill(n);
    bus.emit('fs:purge', { node: n });
    bus.emit('fs:change', {});
  }
  emptyBin() {
    const count = this.bin.length;
    [...this.bin].forEach(b => this.purge(b.id));
    bus.emit('fs:emptybin', { count });
  }
  binNodes() { return this.bin.map(b => ({ node: this.nodes[b.id], from: this.nodes[b.from], at: b.at })).filter(x => x.node); }

  write(n, content) {
    n.content = content;
    n.modified = Date.now();
    bus.emit('fs:write', { node: n });
    bus.emit('fs:change', {});
  }

  size(n) {
    if (n.type === 'folder') return 0;
    const c = n.content;
    if (n.ext === 'jpg' || n.ext === 'png') return 180000 + (n.name.length * 5371) % 900000;
    if (n.ext === 'pdf') return 90000 + (n.name.length * 7919) % 300000;
    const s = typeof c === 'string' ? c.length : JSON.stringify(c || '').length;
    return n.ext === 'txt' ? s : 12000 + s;
  }

  all() { return Object.values(this.nodes).filter(n => n.parent !== 'BIN'); }
  find(pred) { return this.all().filter(pred); }
  findFile(name, ext) {
    return this.all().find(n => n.type === 'file' && n.name.toLowerCase() === name.toLowerCase() && (!ext || n.ext === ext));
  }
  findFolder(name) { return this.all().find(n => n.type === 'folder' && n.name.toLowerCase() === name.toLowerCase()); }
}
export const fs = new FileSystem();

/* ---------------- Clipboard ---------------- */
export const clipboard = {
  data: null, // { kind: 'files', ids, cut } | { kind: 'text', text, html, cells }
  setFiles(ids, cut) { this.data = { kind: 'files', ids, cut }; bus.emit('clip:files', { ids, cut }); },
  setText(text, html, from, cells) {
    this.data = { kind: 'text', text, html: html || null, cells: cells || null, from };
    try { navigator.clipboard?.writeText?.(text).catch(() => {}); } catch {}
    bus.emit('clip:copy', { text, from });
  },
  text() { return this.data?.kind === 'text' ? this.data.text : ''; },
  clear() { this.data = null; },
};

/* ---------------- Devices and settings ---------------- */
export const devices = {
  printers: [
    { id: 'kitchen', name: 'Kitchen Printer (Color)', icon: 'printer', status: 'Ready', color: true, scanner: true },
    { id: 'office', name: 'Office Laser Printer', icon: 'printer', status: 'Ready', color: false },
    { id: 'pdf', name: 'Microsoft Print to PDF', icon: 'pdfPrinter', status: 'Ready', pdf: true },
  ],
  extraPrinter: { id: 'upstairs', name: 'Upstairs Printer', icon: 'printer', status: 'Ready', color: true },
  defaultPrinter: 'office',
  letWindowsManage: false,
  scanners: [
    { id: 'kitchen', name: 'Kitchen Printer Scanner' },
    { id: 'photo', name: 'Photo Scanner' },
  ],
  printer(id) { return this.printers.find(p => p.id === id); },
  reset() {
    this.printers = this.printers.filter(p => p.id !== 'upstairs');
    this.defaultPrinter = 'office';
    this.letWindowsManage = false;
  },
};

export const settings = {
  wallpaper: 'blue',
  textSize: 125,
  reset() { this.wallpaper = 'blue'; },
};

// Sends a job to a printer: a PDF printer asks where to save; others put paper on the desk.
export function printJob({ printerId, title, copies = 1, render, from, pages = 1 }) {
  const p = devices.printer(printerId);
  bus.emit('print', { printer: printerId, title, copies, from, pdf: !!p?.pdf, pages });
  return p;
}
