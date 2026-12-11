// Building blocks for lessons: what the computer looks like at the start of a session,
// checks ("is Notepad open?"), smart pointers ("where should the hand point next?") and
// ready-made steps ("open this folder", "save this file there").
import { bus, fs, clipboard, devices, settings } from '../os/core.js';
import { windows, closeAll } from '../os/wm.js';
import { shell, renderIcons, resetShell } from '../os/shell.js';
import { resetDesk, desk } from '../os/desk.js';
import { resetFirefox } from '../apps/firefox.js';
import { resetClaude } from '../apps/claudesite.js';
import { resetScan } from '../apps/scan.js';
import { resetWord } from '../apps/word.js';
import { resetExcel } from '../apps/excel.js';
import { find, topWin, topDialog } from './coach.js';

/* ---------------- A fresh, tidy computer ---------------- */
const LONG_NOTE = `Welcome to your computer!

This note is long on purpose, so you can practise scrolling.

Roll the wheel on your mouse, or drag the bar on the right side, to move down.

Keep going…

The computer is a helpful tool.
You can write letters with Word.
You can keep lists with Notepad.
You can count money with Excel.
You can visit websites with Firefox.
You can ask Claude for help.

Keep going…

You can look at your photos.
You can print a recipe.
You can scan an old letter.
You can save your work in folders.



Keep going…



Tip: the bar on the right side shows where you are.
A short bar means a long page.



Halfway there…



Nothing can break here.
Try things and see what happens!



Keep going…



Almost there…

Just a little more…

The secret word is: SUNFLOWER`;

export function setupComputer(user) {
  closeAll();
  fs.reset(user);
  clipboard.clear();
  devices.reset();
  settings.reset();
  resetDesk();
  resetFirefox();
  resetClaude();
  resetScan();
  resetWord();
  resetExcel();
  resetShell();
  const D = 'Documents', P = 'Pictures';
  fs.ensureFile('Desktop', 'Firefox', 'lnk', { app: 'firefox', icon: 'firefox' });
  fs.ensureFile(D, 'Shopping list', 'txt', 'Milk\nBread\nEggs\nApples\nCoffee');
  fs.ensureFile(D, 'Welcome', 'txt', LONG_NOTE);
  fs.ensureFile(D + '\\Recipes', 'Pancakes', 'txt', 'Pancakes\n\n1 1/2 cups flour\n1 egg\n1 1/4 cups milk\n3 tablespoons butter\n\nMix, then cook in a hot pan.');
  fs.ensureFile(D + '\\Recipes', 'Chicken soup', 'txt', 'Chicken soup\n\nChicken, carrots, celery, onion, noodles.\nSimmer for 30 minutes.');
  fs.ensureFile(D + '\\Letters', 'Thank you Ana', 'docx', { html: '<p>Dear Ana,</p><p>Thank you for the lovely flowers. They make my kitchen so bright!</p><p>Love,</p><p>Me</p>' });
  fs.ensureFolder(D + '\\Health');
  fs.ensureFile(P + '\\Family', 'Picnic', 'jpg', { art: 'family' });
  fs.ensureFile(P + '\\Family', 'Birthday party', 'jpg', { art: 'birthday' });
  fs.ensureFile(P + '\\Holidays', 'Beach', 'jpg', { art: 'beach' });
  fs.ensureFile(P + '\\Holidays', 'Mountains', 'jpg', { art: 'mountains' });
  fs.ensureFile(P, 'Garden', 'jpg', { art: 'garden' });
  fs.ensureFile(P, 'Our cat', 'jpg', { art: 'cat' });
  fs.ensureFile('Downloads', 'Garden Club Newsletter', 'pdf', { title: 'Garden Club Newsletter', pages: ['<h1>Garden Club News</h1><p>Plant tomatoes after the last frost.</p>'] });
  shell.pos = {};
  renderIcons();
  bus.emit('computer:reset', {});
}

/* ---------------- Watching the screen ---------------- */
export const S = {}; // step builders, below
export const state = { menu: null, dlgFolder: null };
export const renaming = () => !!document.querySelector('.rename-box');
bus.on('menu:open', e => { state.menu = e.kind; });
bus.on('menu:close', () => { state.menu = null; });
bus.on('filedlg:nav', e => { state.dlgFolder = e.folder; });

export const node = path => (typeof path === 'string' ? fs.byPath(path) : path);
export const exists = (folderPath, name, ext) => {
  const f = node(folderPath);
  if (!f) return null;
  return fs.children(f).find(c => c.name.toLowerCase() === name.toLowerCase() && (ext === undefined || (ext === 'folder' ? c.type === 'folder' : c.ext === ext))) || null;
};
export const isOpen = app => windows.some(w => w.app === app && !w.closed);
export const shown = app => !!topWin(app);
export const active = () => windows.filter(w => !w.closed && !w.minimized).sort((a, b) => b.z - a.z)[0] || null;
export const exAt = folder => { const f = node(folder); const w = topWin('explorer'); return !!(w && f && w.state.cur === f.id); };
export const exAtId = id => { const w = topWin('explorer'); return !!(w && w.state.cur === id); };
export const fileDlg = () => { const d = topDialog(); return d && d.el.classList.contains('filedlg') ? d : null; };
export const npText = () => topWin('notepad')?.textarea?.value || '';
export const wordText = () => topWin('word')?.word?.page.innerText || '';
export const wordPage = () => topWin('word')?.word?.page || null;
export const xl = () => topWin('excel')?.excel || null;
export const ff = () => topWin('firefox')?.ff || null;
export const ffSite = () => ff()?.active?.site || '';
export const ffUrl = () => ff()?.active?.url || '';
export const has = (text, want) => text.toLowerCase().replace(/\s+/g, ' ').includes(want.toLowerCase().replace(/\s+/g, ' '));

/* ---------------- Smart pointers ---------------- */
const PINNED = ['explorer', 'firefox', 'word', 'excel'];
// Where to click to get an app on screen.
export function pointOpenApp(app) {
  const w = windows.find(x => x.app === app && !x.closed);
  if (w && w.minimized) return find.taskbarApp(app);
  if (PINNED.includes(app)) return find.taskbarApp(app);
  if (shell.startOpen) return find.startApp(app);
  return find.start();
}
// Where to click next to reach a folder in File Explorer.
export function pointToFolder(path) {
  const target = node(path);
  if (!target) return null;
  const w = topWin('explorer');
  if (!w) return pointOpenApp('explorer');
  if (w.state.cur === 'bin' || w.state.cur === 'thispc') {
    const sp = fs.specialOf(target);
    return find.nav(sp ? sp.name : 'This PC') || find.nav('This PC');
  }
  const cur = fs.get(w.state.cur);
  if (cur && fs.isInside(target, cur) && cur !== target) {
    const chain = fs.ancestors(target);
    const next = chain[chain.indexOf(cur) + 1];
    return find.itemById(next.id) || find.item(next.name);
  }
  const sp = fs.specialOf(target);
  return find.nav(sp ? sp.name : 'This PC');
}
// Same, inside a Save / Open dialog.
export function pointDlgFolder(path) {
  const target = node(path);
  const d = fileDlg();
  if (!d || !target) return null;
  const cur = state.dlgFolder && state.dlgFolder !== 'thispc' ? fs.get(state.dlgFolder) : null;
  if (cur && fs.isInside(target, cur) && cur !== target) {
    const chain = fs.ancestors(target);
    const next = chain[chain.indexOf(cur) + 1];
    return d.el.querySelector(`.fl-item[data-id="${next.id}"]`);
  }
  const sp = fs.specialOf(target);
  return find.nav(sp ? sp.name : 'This PC');
}
export const dlgAt = path => { const t = node(path); return !!(fileDlg() && t && state.dlgFolder === t.id); };
export const emptySpot = app => {
  const w = topWin(app);
  const c = w?.el.querySelector('.ex-content');
  if (!c) return null;
  const r = c.getBoundingClientRect();
  const items = c.querySelectorAll('.fl-item');
  const last = items[items.length - 1]?.getBoundingClientRect();
  const y = last ? Math.min(r.bottom - 30, last.bottom + 40) : r.top + 60;
  return { x: r.left + r.width * 0.55, y, w: 30, h: 24 };
};
export const desktopSpot = () => ({ x: innerWidth * 0.55, y: innerHeight * 0.45, w: 40, h: 40 });

/* ---------------- Ready-made steps ---------------- */
const label = app => ({ explorer: 'File Explorer', notepad: 'Notepad', word: 'Word', excel: 'Excel', firefox: 'Firefox', calculator: 'Calculator', photos: 'Photos', scan: 'Scan', settings: 'Settings' }[app] || app);
export const appName = label;

S.info = (say, point, extra = {}) => ({ say, point, ...extra });

S.openApp = (app, say) => ({
  say: say || (PINNED.includes(app) ? `Open **${label(app)}**: click its button on the taskbar at the bottom of the screen.` : `Open **${label(app)}**: click the **Start** button, then click **${label(app)}** in the list.`),
  point: () => pointOpenApp(app),
  until: () => shown(app),
  tip: () => (!PINNED.includes(app) && shell.startOpen ? 'The apps are in A-to-Z order. You can also type the name.' : ''),
});

S.goFolder = (path, say) => ({
  say: say || `Go to the **${path.split('\\').pop()}** folder.`,
  tip: () => (topWin('explorer') ? `It is inside ${path.split('\\').slice(0, -1).join(' › ') || 'This PC'}. Click it on the left, or double-click folders to go inside.` : 'First open File Explorer from the taskbar.'),
  point: () => pointToFolder(path),
  until: () => exAt(path),
});

S.newFolder = (parentPath, name, how = 'right') => [
  S.goFolder(parentPath),
  {
    say: how === 'ribbon' ? 'Click **New folder** at the top of the window.' : how === 'keys' ? 'Press [Ctrl+Shift+N] to make a new folder.' : '**Right-click** an empty white space in the folder.',
    point: () => (how === 'ribbon' ? find.ribbon('explorer', 'newfolder') : how === 'keys' ? null : emptySpot('explorer')),
    until: () => state.menu === 'explorer-bg' || renaming() || !!exists(parentPath, 'New folder', 'folder') || !!exists(parentPath, name, 'folder'),
    need: [{ test: () => exAt(parentPath), say: `Go back to the **${parentPath.split('\\').pop()}** folder.`, point: () => pointToFolder(parentPath) }],
  },
  how === 'right' && {
    say: 'Point to **New**, then click **Folder**.',
    point: () => find.menu('new-folder') || find.menu('new'),
    until: () => renaming() || !!exists(parentPath, 'New folder', 'folder') || !!exists(parentPath, name, 'folder'),
    need: [{ test: () => state.menu === 'explorer-bg' || !!find.menu('new-folder'), say: '**Right-click** an empty white space in the folder.', point: () => emptySpot('explorer') }],
  },
  {
    say: `Type the name **${name}** and press [Enter].`,
    tip: 'If the name is not highlighted, right-click the new folder and choose Rename.',
    point: () => find.q('.rename-box') || find.item('New folder'),
    until: () => !!exists(parentPath, name, 'folder') && !renaming(),
  },
];

S.rename = (folderPath, oldName, newName, ext) => [
  S.goFolder(folderPath),
  {
    say: `**Right-click** "${oldName}" and choose **Rename**. (Or click it once and press [F2].)`,
    point: () => find.menu('rename') || find.item(oldName),
    until: () => renaming() || !!exists(folderPath, newName, ext),
  },
  {
    say: `Type **${newName}** and press [Enter].`,
    point: () => find.q('.rename-box'),
    until: () => !!exists(folderPath, newName, ext) && !renaming(),
  },
];

S.openFileIn = (folderPath, name, ext, app) => [
  S.goFolder(folderPath),
  {
    say: `**Double-click** "${name}" to open it.`,
    point: () => find.item(name),
    until: () => shown(app) && (topWin(app)?.doc?.file?.name || '').toLowerCase() === name.toLowerCase(),
  },
];

S.closeApp = (app, say) => ({
  say: say || `Close **${label(app)}**: click the **X** in its top-right corner.`,
  point: () => find.dlgBtn("Don't Save") || find.winBtn(app, 'close'),
  until: () => !isOpen(app),
  tip: () => (fileDlg() || topDialog() ? 'If it asks about saving, choose what you like.' : ''),
});

S.typeIn = (app, text, say) => ({
  say: say || `Type: **${text}**`,
  point: () => (app === 'notepad' ? topWin('notepad')?.textarea : app === 'word' ? wordPage() : null),
  until: () => has(app === 'notepad' ? npText() : wordText(), text),
  need: [{ test: () => shown(app), say: `Open **${label(app)}** again.`, point: () => pointOpenApp(app) }],
  tip: 'Capital letters: hold [Shift] while you press the letter.',
});

// Save As: Ctrl+S, pick the folder on the left or inside, type the name, Save.
S.saveAs = (app, folderPath, name, ext) => [
  {
    say: `Save it: press [Ctrl+S] (or use the **File** menu, then **Save As**).`,
    point: () => (app === 'notepad' ? find.menubar('notepad', 'File') : find.sel(app, '.of-qat [data-cmd="save"]')),
    until: () => !!fileDlg() || !!exists(folderPath, name, ext),
    need: [{ test: () => shown(app) || !!fileDlg(), say: `Click on the **${label(app)}** window first.`, point: () => find.win(app) }],
  },
  {
    say: `In the Save window, go to **${folderPath.split('\\').pop()}**.`,
    tip: 'Click it in the list on the left. Double-click folders to go inside.',
    point: () => pointDlgFolder(folderPath),
    until: () => dlgAt(folderPath) || !!exists(folderPath, name, ext),
    need: [{ test: () => !!fileDlg() || !!exists(folderPath, name, ext), say: 'Press [Ctrl+S] to open the Save window again.', point: () => find.win(app) }],
  },
  {
    say: `Click in the **File name** box, delete what is there, and type **${name}**. Then click **Save**.`,
    point: () => {
      const inp = find.dlgName();
      return inp && inp.value.trim().toLowerCase().replace(/\.\w+$/, '') === name.toLowerCase() ? find.dlgBtn('Save') : inp;
    },
    until: () => !!exists(folderPath, name, ext) && !fileDlg(),
    need: [
      { test: () => !!fileDlg() || !!exists(folderPath, name, ext), say: 'Press [Ctrl+S] to open the Save window again.', point: () => find.win(app) },
      { test: () => !fileDlg() || dlgAt(folderPath), say: `Go to **${folderPath.split('\\').pop()}** first.`, point: () => pointDlgFolder(folderPath) },
    ],
    oops: [{ on: 'doc:save', check: e => e.as && e.folder !== node(folderPath)?.id, say: `It was saved, but in a different folder. Use **File > Save As** to save it again in **${folderPath.split('\\').pop()}**.` }],
  },
];

S.ffGo = (address, say) => ({
  say: say || `Click the **address bar** at the top of Firefox, type **${address}** and press [Enter].`,
  point: () => (shown('firefox') ? find.ffAddr() : pointOpenApp('firefox')),
  until: () => ffUrl().startsWith(address),
  need: [{ test: () => shown('firefox'), say: 'Open **Firefox** from the taskbar.', point: () => pointOpenApp('firefox') }],
});

S.claude = () => [
  S.openApp('firefox'),
  { say: 'Go to Claude: click **Claude** on the bookmarks bar (or type **claude.ai** in the address bar).', point: () => find.text('firefox', '.ff-bm', 'Claude'), until: () => ffSite() === 'claude.ai' },
];
S.askClaude = (prompt, say, intent) => ({
  say: say || `Click the message box, type **${prompt}** and press [Enter].`,
  point: () => find.claudeInput(),
  on: 'claude:answer',
  check: e => !intent || [].concat(intent).includes(e.intent),
  need: [{ test: () => ffSite() === 'claude.ai', say: 'Go back to **Claude** (the bookmark at the top of Firefox).', point: () => find.text('firefox', '.ff-bm', 'Claude') || pointOpenApp('firefox') }],
  oops: [{ on: 'claude:answer', check: e => intent && ![].concat(intent).includes(e.intent), say: 'Claude answered something else. Try typing the words exactly as shown.' }],
});
S.copyClaude = () => ({
  say: 'Click **Copy** under Claude\'s answer.',
  point: () => find.claudeCopy(),
  on: 'claude:copy',
});
S.pasteIn = (app, say) => ({
  say: say || `Click inside **${label(app)}** and press [Ctrl+V] to paste.`,
  point: () => (app === 'notepad' ? topWin('notepad')?.textarea : app === 'word' ? wordPage() : app === 'excel' ? find.cell('A1') : null) || pointOpenApp(app),
  on: 'clip:paste',
  check: e => e.to === app,
  need: [{ test: () => shown(app), say: `Open **${label(app)}**.`, point: () => pointOpenApp(app) }],
});
S.openDesk = () => ({ say: 'Click **Desk** at the bottom right of the screen to see your printers and scanner.', point: () => find.desk(), until: () => desk.open });

export function deskPrinted(printerId) { return (desk.trays[printerId] || []).length; }
export { desk, find, topWin, topDialog, settings, devices, fs, bus, clipboard, windows };
