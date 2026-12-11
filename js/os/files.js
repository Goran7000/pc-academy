// File actions shared by the desktop and File Explorer: open, copy, cut, paste, delete, new.
import { bus, fs, clipboard } from './core.js';
import { open } from './wm.js';
import { msgBox } from './ui.js';

export const APP_FOR_EXT = { txt: 'notepad', docx: 'word', xlsx: 'excel', jpg: 'photos', png: 'photos', jpeg: 'photos', pdf: 'firefox' };

export function openNode(n, from) {
  if (!n) return;
  bus.emit('file:open', { node: n, from });
  if (n.type === 'folder') return open('explorer', { folder: n.id });
  if (n.ext === 'lnk') return open(n.content.app, n.content.opts || {});
  const app = APP_FOR_EXT[n.ext];
  if (!app) return msgBox(null, { title: 'Windows', text: `How do you want to open this file?\n\nPC Academy doesn't have an app for .${n.ext} files.`, icon: 'info' });
  return open(app, { file: n.id, print: from === 'print' });
}

export function copyNodes(nodes, cut = false) {
  if (!nodes.length) return;
  clipboard.setFiles(nodes.map(n => n.id), cut);
  bus.emit(cut ? 'files:cut' : 'files:copy', { ids: nodes.map(n => n.id) });
}

export function canPaste() {
  return clipboard.data?.kind === 'files' && clipboard.data.ids.some(id => fs.get(id) && fs.get(id).parent !== 'BIN');
}

export function pasteInto(folder) {
  if (!canPaste()) return [];
  const { ids, cut } = clipboard.data;
  const out = [];
  for (const id of ids) {
    const n = fs.get(id);
    if (!n || n.parent === 'BIN') continue;
    if (cut) {
      const err = fs.move(n, folder);
      if (err) { msgBox(null, { title: 'Move Items', text: err, icon: 'error' }); continue; }
      out.push(n);
    } else {
      const r = fs.copy(n, folder);
      if (r.error) { msgBox(null, { title: 'Copy Items', text: r.error, icon: 'error' }); continue; }
      out.push(r.node);
    }
  }
  if (cut) clipboard.clear();
  bus.emit('files:paste', { ids: out.map(n => n.id), folder: folder.id, cut });
  return out;
}

export function deleteNodes(nodes) {
  for (const n of nodes) {
    const err = fs.remove(n);
    if (err) { msgBox(null, { title: 'Delete', text: err, icon: 'warn' }); return; }
  }
}

export const NEW_TYPES = {
  folder: { label: 'Folder', icon: 'folder' },
  txt: { label: 'Text Document', icon: 'txt', name: 'New Text Document', content: '' },
  docx: { label: 'Microsoft Word Document', icon: 'docx', name: 'New Microsoft Word Document', content: { html: '' } },
  xlsx: { label: 'Microsoft Excel Worksheet', icon: 'xlsx', name: 'New Microsoft Excel Worksheet', content: { cells: {}, fmt: {} } },
};

export function newItem(folder, kind) {
  if (kind === 'folder') return fs.mkdir(folder);
  const t = NEW_TYPES[kind];
  return fs.create(folder, { name: t.name, ext: kind, content: JSON.parse(JSON.stringify(t.content)) });
}

export function newSubmenu(folder, after) {
  return Object.entries(NEW_TYPES).map(([k, t]) => ({
    id: 'new-' + k, label: t.label, icon: t.icon, action: () => { const n = newItem(folder, k); after?.(n); },
  }));
}
