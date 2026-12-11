// Every lesson, treasure hunt and story mission in PC Academy.
// Each one: { title, kind, intro, setup(c), steps(c), mode? }. c.r gives the day's random choices.
import { open } from '../os/wm.js';
import { shell } from '../os/shell.js';
import { toggleDesk } from '../os/desk.js';
import { wordStyleOf } from '../apps/word.js';
import {
  S, node, exists, isOpen, shown, active, exAt, fileDlg, npText, wordText, wordPage, xl, ff, ffSite, ffUrl, has,
  pointOpenApp, pointToFolder, emptySpot, state, renaming, deskPrinted, desk, find, topWin, topDialog, settings, devices, fs, bus, clipboard, windows, appName,
} from './lib.js';

export const A = {};
const def = (id, o) => { A[id] = { id, kind: 'lesson', ...o }; };
const flat = a => a.flat().filter(Boolean);
const word = () => topWin('word');
const wStyle = text => { const p = wordPage(); return p ? wordStyleOf(p, text) : null; };
const xlv = a => { const x = xl(); try { return x ? x.value(a) : null; } catch { return null; } };
const xlraw = a => xl()?.raw(a) || '';
const sel = () => shell.selection;
const lnkId = name => fs.children(fs.special.Desktop).find(n => n.name === name)?.id;
const winOf = app => windows.find(w => w.app === app && !w.closed);

/* =================== Chapter 1: First steps (mouse, desktop, windows) =================== */
def('hello', {
  title: 'Meet your computer', intro: 'Let\'s look around the screen together. Nothing can break, so feel free to explore!',
  setup(c) { c.data.moved = 0; let lx = null, ly = null; c.data.mv = e => { if (lx != null) c.data.moved += Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; }; document.addEventListener('pointermove', c.data.mv); },
  cleanup(c) { document.removeEventListener('pointermove', c.data.mv); },
  steps: [
    S.info('Hello! I\'m your helper. This big picture is the **desktop**: the main screen of the computer. Click **Next** to go on.'),
    { say: 'Gently move the mouse on the table. See the little **arrow** on the screen move? That is the **pointer**. Move it around a bit.', until: c => c.data.moved > 500 },
    S.info('The bar along the bottom is the **taskbar**. Open programs show up here.', () => document.getElementById('taskbar')),
    { say: 'This is the **Start** button. Point at it and **click** (press the left mouse button once).', point: () => find.start(), until: () => shell.startOpen },
    { say: 'This is the **Start menu**. All your programs are listed here. Click the **Start** button again to close it.', point: () => find.start(), until: () => !shell.startOpen },
    S.info('Here is the **time and date**.', () => find.clock()),
    S.info('These little pictures are **icons**. **This PC** holds your files. The **Recycle Bin** keeps things you throw away.', () => find.sysIcon('thispc')),
    S.info('And this is your **Desk** button. It shows your printers and scanner, like a real desk next to the computer.', () => find.desk()),
  ],
});

def('click-icons', {
  title: 'Clicking icons', intro: 'One click **selects** (chooses) something. It turns blue, but nothing opens yet.',
  steps: c => [
    { say: 'Click once on **This PC** to select it.', point: () => find.sysIcon('thispc'), until: () => sel().has('sys:thispc') && sel().size === 1 },
    { say: 'Now click once on the **Recycle Bin**.', point: () => find.sysIcon('bin'), until: () => sel().has('sys:bin') && sel().size === 1 },
    { say: 'Click once on the **Firefox** icon.', point: () => find.icon('Firefox'), until: () => sel().has(lnkId('Firefox')) },
    { say: 'Click on an **empty** part of the desktop to unselect everything.', point: () => ({ x: innerWidth * 0.5, y: innerHeight * 0.4, w: 30, h: 30 }), until: () => sel().size === 0 },
  ],
});

def('dbl-open', {
  title: 'Double-click to open', intro: 'To **open** an icon, **double-click** it: click the left button twice, quickly, keeping the mouse still.',
  steps: [
    { say: '**Double-click** the **This PC** icon.', point: () => find.sysIcon('thispc'), until: () => shown('explorer'), helpSay: 'Two quick clicks, like knocking on a door: knock-knock!' },
    { say: 'A **window** opened! It shows the places where your files live. Close it: click the **X** at its top-right corner.', point: () => find.winBtn('explorer', 'close'), until: () => !isOpen('explorer') },
    { say: 'Now **double-click** the **Recycle Bin**.', point: () => find.sysIcon('bin'), until: () => topWin('explorer')?.state.cur === 'bin' },
    S.closeApp('explorer', 'This is the Recycle Bin. Close it with the **X**.'),
  ],
});

def('win-buttons', {
  title: 'Window buttons', intro: 'Every window has three buttons at the top right: **Minimize** (hide), **Maximize** (full screen) and **Close**.',
  setup() { open('explorer', { folder: fs.special.Documents.id }); },
  steps: [
    S.info('These three buttons are at the top right of every window.', () => find.winBtn('explorer', 'max')?.parentElement),
    { say: 'Click **Maximize** (the square) to make the window fill the screen.', point: () => find.winBtn('explorer', 'max'), until: () => winOf('explorer')?.maximized },
    { say: 'Click the same button again (**Restore Down**) to make it smaller.', point: () => find.winBtn('explorer', 'max'), until: () => winOf('explorer') && !winOf('explorer').maximized },
    { say: 'Click **Minimize** (the line) to hide the window.', point: () => find.winBtn('explorer', 'min'), until: () => winOf('explorer')?.minimized },
    { say: 'It\'s hiding in the taskbar, not closed. Click the **File Explorer** button on the taskbar to bring it back.', point: () => find.taskbarApp('explorer'), until: () => shown('explorer') },
    S.closeApp('explorer'),
  ],
});

def('win-move', {
  title: 'Moving and sizing windows', intro: 'You can move a window by its **title bar** (the top strip) and change its size by dragging its edges.',
  setup() { const w = open('notepad'); w.x = 140; w.y = 80; w.w = 560; w.h = 380; w.place(); },
  steps: c => [
    { say: '**Press and hold** the left button on the **title bar** (where it says Notepad), move the mouse to the right, then **let go**.', drag: () => [find.titlebar('notepad'), { x: innerWidth * 0.6, y: 140 }], point: () => find.titlebar('notepad'), enter: () => { c.data.x0 = winOf('notepad')?.x; }, until: () => Math.abs((winOf('notepad')?.x || 0) - c.data.x0) > 120 },
    { say: 'Now make it bigger: press and hold on the **bottom-right corner**, drag it down and right, then let go.', point: () => find.corner('notepad'), drag: () => [find.corner('notepad'), (() => { const r = find.corner('notepad')?.getBoundingClientRect(); return r ? { x: Math.min(innerWidth - 20, r.left + 160), y: Math.min(innerHeight - 70, r.top + 120) } : null; })()], enter: () => { c.data.w0 = winOf('notepad')?.w; }, until: () => (winOf('notepad')?.w || 0) > c.data.w0 + 60 },
    { say: 'A shortcut: **double-click** the title bar to fill the screen.', point: () => find.titlebar('notepad'), until: () => winOf('notepad')?.maximized },
    S.closeApp('notepad'),
  ],
});

def('start-apps', {
  title: 'The Start menu', intro: 'The **Start** menu has every program. You can also **type** to find one.',
  steps: [
    { say: 'Click the **Start** button.', point: () => find.start(), until: () => shell.startOpen || shown('notepad') },
    { say: 'Find **Notepad** in the list and click it.', tip: 'The list is in A-to-Z order. Roll the mouse wheel to scroll if needed.', point: () => find.startApp('notepad'), until: () => shown('notepad'), need: [{ test: () => shell.startOpen || shown('notepad'), say: 'Click the **Start** button.', point: () => find.start() }] },
    S.closeApp('notepad'),
    { say: 'Another way: click the **search box** next to Start and type **calc**.', point: () => find.search(), until: () => (document.querySelector('.tb-search input')?.value || '').toLowerCase().includes('calc') || shown('calculator') },
    { say: 'Click **Calculator** in the results.', point: () => find.startApp('calculator'), until: () => shown('calculator') },
    S.closeApp('calculator'),
  ],
});

def('right-click', {
  title: 'Right-clicking', intro: 'The **right** mouse button opens a small **menu** of things you can do with whatever you clicked.',
  steps: [
    { say: '**Right-click** an empty part of the desktop (press the **right** mouse button once).', point: () => ({ x: innerWidth * 0.55, y: innerHeight * 0.4, w: 30, h: 30 }), until: () => state.menu === 'desktop' },
    { say: 'This is a **menu**. Click **Refresh**.', point: () => find.menu('refresh'), on: 'desktop:refresh', need: [{ test: () => state.menu === 'desktop', say: 'Right-click an empty part of the desktop.', point: () => ({ x: innerWidth * 0.55, y: innerHeight * 0.4, w: 30, h: 30 }) }] },
    { say: 'Now **right-click** the **This PC** icon.', point: () => find.sysIcon('thispc'), until: () => state.menu === 'desktop-icon' || shown('explorer') },
    { say: 'Click **Open**.', point: () => find.menu('open'), until: () => shown('explorer'), need: [{ test: () => state.menu === 'desktop-icon', say: '**Right-click** the This PC icon.', point: () => find.sysIcon('thispc') }] },
    S.closeApp('explorer'),
  ],
});

def('drag-icons', {
  title: 'Dragging icons', intro: '**Dragging** means: press and **hold** the left button, **move** the mouse, then **let go**.',
  steps: [
    { say: 'Drag the **Recycle Bin** to the middle of the screen.', point: () => find.sysIcon('bin'), drag: () => [find.sysIcon('bin'), { x: innerWidth * 0.5, y: innerHeight * 0.4 }], on: 'desktop:iconmove' },
    { say: 'Now drag the **Firefox** icon next to it.', point: () => find.icon('Firefox'), drag: () => { const b = find.sysIcon('bin')?.getBoundingClientRect(); return [find.icon('Firefox'), b ? { x: b.right + 60, y: b.top + 40 } : null]; }, on: 'desktop:iconmove' },
    { say: 'Tidy up: **right-click** the empty desktop, point to **Sort by**, then click **Name**.', point: () => find.menu('sortname') || find.menu('sort') || { x: innerWidth * 0.6, y: innerHeight * 0.6, w: 30, h: 30 }, on: 'menu:pick', check: e => e.id === 'sortname' },
  ],
});

def('two-windows', {
  title: 'Two windows at once', intro: 'You can have many windows open. The taskbar shows them all, so you can switch between them.',
  steps: [
    S.openApp('notepad'),
    S.openApp('calculator'),
    { say: 'Click the **Notepad** button on the taskbar to bring it to the front.', point: () => find.taskbarApp('notepad'), until: () => active()?.app === 'notepad' },
    { say: 'Now click the **Calculator** button on the taskbar.', point: () => find.taskbarApp('calculator'), until: () => active()?.app === 'calculator' },
    { say: 'A keyboard trick: hold down [Alt], tap [Tab] once, then let go of both.', on: 'key:alttab', tip: 'The Alt key is next to the long space bar.' },
    { say: 'Close **both** windows.', point: () => find.winBtn(active()?.app || 'notepad', 'close'), until: () => !isOpen('notepad') && !isOpen('calculator') },
  ],
});

def('keyboard-notepad', {
  title: 'Typing your first words', intro: 'Notepad is a simple place to type. Let\'s use the keyboard!',
  setup() { open('notepad'); },
  steps: c => [
    S.typeIn('notepad', c.user, `Type your name: **${c.user}**`),
    { say: 'Press [Enter] to start a new line.', until: () => npText().includes('\n') },
    S.typeIn('notepad', 'I am learning the computer.'),
    { say: 'Now type **xyz** (a mistake on purpose).', until: () => { const t = npText(); if (t.includes('xyz')) c.data.sawXyz = true; return c.data.sawXyz; } },
    { say: 'Press [Backspace] three times to rub it out.', tip: 'Backspace is the big key at the top right of the letters, with a ← arrow.', until: () => !npText().includes('xyz') },
    S.closeApp('notepad', 'Close Notepad with the **X**. When it asks to save, click **Don\'t Save**.'),
  ],
});

def('calc-use', {
  title: 'Using the Calculator', intro: 'The Calculator works with the mouse **and** the keyboard.',
  steps: c => {
    const a = c.r.int(11, 49), b = c.r.int(11, 49), x = c.r.int(3, 9), y = c.r.int(12, 30);
    return [
      S.openApp('calculator'),
      { say: `Click the buttons: **${a}** **+** **${b}** then **=**.`, point: () => find.button('calculator', '='), on: 'calc:equals', check: e => e.result === a + b },
      { say: `Now use the keyboard: type **${y}*${x}** and press [Enter]. (The * key means "times".)`, tip: 'Hold Shift and press 8 to get *.', on: 'calc:equals', check: e => e.result === x * y },
      S.closeApp('calculator'),
    ];
  },
});

def('show-desktop', {
  title: 'Peek at the desktop', intro: 'When there are lots of windows, you can hide them all at once.',
  setup() { open('notepad'); open('calculator'); open('explorer', { folder: fs.special.Pictures.id }); },
  steps: [
    { say: 'Click the thin strip at the **far right end** of the taskbar to show the desktop.', point: () => find.showDesktop(), on: 'desktop:show' },
    { say: 'Click it again to bring the windows back.', point: () => find.showDesktop(), until: () => !!active() },
    { say: 'Now close **all** the windows with their **X** buttons.', point: () => find.winBtn(active()?.app, 'close'), until: () => !windows.some(w => !w.closed && !w.isDialog) },
  ],
});

def('scroll-read', {
  title: 'Scrolling', intro: 'When something is too long for the window, you **scroll** to see the rest.',
  setup() { const n = fs.byPath('Documents\\Welcome'); if (n) open('notepad', { file: n.id }); },
  steps: [
    { say: 'This note is long. Roll the **mouse wheel** (or drag the bar on the right side) to scroll to the very bottom.', point: () => topWin('notepad')?.textarea, until: () => { const t = topWin('notepad')?.textarea; return t && t.clientHeight > 50 && t.scrollTop + t.clientHeight >= t.scrollHeight - 8; }, need: [{ test: () => shown('notepad'), say: 'Open the **Welcome** note in Documents again.', point: () => pointToFolder('Documents') }] },
    { say: 'Did you find the secret word? Click at the end of the note, press [Enter], and type **SUNFLOWER**.', until: () => (npText().match(/sunflower/gi) || []).length >= 2 },
    S.closeApp('notepad', 'Close Notepad. Click **Don\'t Save** to keep the note as it was.'),
  ],
});

def('desk-intro', {
  title: 'Your desk', intro: 'Next to a real computer there is a printer and a scanner. In PC Academy they are on your **Desk**.',
  steps: [
    S.openDesk(),
    S.info('Printed pages come out in the printer **trays**. Papers you want to **scan** go on a scanner\'s **glass**.', () => find.q('#desk .dk-devices')),
    { say: 'Close the desk with the **×** at its top right (or click **Desk** again).', point: () => find.q('#desk .dk-close'), until: () => !desk.open },
  ],
});

/* =================== Chapter 2: Files and folders =================== */
def('ex-open', {
  title: 'File Explorer', intro: '**File Explorer** shows the folders on your computer. The list on the left takes you to the main places.',
  steps: [
    S.openApp('explorer', 'Click the **File Explorer** button on the taskbar (the yellow folder).'),
    { say: 'On the left side, click **Documents**. Letters and notes live here.', point: () => find.nav('Documents'), until: () => exAt('Documents') },
    { say: 'Click **Pictures**. Your photos live here.', point: () => find.nav('Pictures'), until: () => exAt('Pictures') },
    { say: 'Click **Downloads**. Things saved from the internet go here.', point: () => find.nav('Downloads'), until: () => exAt('Downloads') },
    { say: 'Click **This PC** to see all the main places.', point: () => find.nav('This PC'), until: () => topWin('explorer')?.state.cur === 'thispc' },
    S.closeApp('explorer'),
  ],
});

def('ex-into', {
  title: 'Going into folders', intro: 'Folders can hold other folders. **Double-click** a folder to go inside, and use the arrows to go back.',
  steps: [
    S.goFolder('Pictures'),
    { say: '**Double-click** the **Family** folder to go inside.', point: () => find.item('Family'), until: () => exAt('Pictures\\Family') },
    { say: 'Click the **Back** arrow (←) at the top left.', point: () => find.exBtn('.ex-back'), until: () => exAt('Pictures') },
    { say: '**Double-click** the **Holidays** folder.', point: () => find.item('Holidays'), until: () => exAt('Pictures\\Holidays') },
    { say: 'Click the **Up** arrow (↑) to go up one level, to Pictures.', point: () => find.exBtn('.ex-up'), until: () => exAt('Pictures') },
    S.closeApp('explorer'),
  ],
});

const FOLDER_NAMES = ['Grandchildren', 'Garden', 'Travel', 'Church', 'Bills', 'Cards', 'Knitting', 'Music lessons', 'Pets', 'Club'];
def('ex-newfolder', {
  title: 'Making a new folder', intro: 'A **folder** keeps things together, like a paper folder in a drawer. Let\'s make one!',
  steps: c => { const name = c.r.pick(FOLDER_NAMES); return flat([S.newFolder('Documents', name, 'right'), { say: `**Double-click** your new **${name}** folder to look inside. It's empty, ready for files!`, point: () => find.item(name), until: () => exAt('Documents\\' + name) }, S.closeApp('explorer')]); },
});

def('ex-newfolder-ribbon', {
  title: 'New folder button', intro: 'There is also a **New folder** button at the top of File Explorer.',
  steps: c => { const name = c.r.pick(['Album', 'Best photos', 'Flowers', 'Christmas', 'Summer']) + ' ' + c.r.int(2019, 2026); return flat([S.newFolder('Pictures', name, c.help > 2 ? 'keys' : 'ribbon'), S.closeApp('explorer')]); },
});

def('ex-rename', {
  title: 'Renaming', intro: 'Cameras give photos strange names like IMG_2041. Let\'s give one a better name.',
  setup(c) { c.data.old = 'IMG_' + c.r.int(1000, 9999); c.data.pic = c.r.pick(['flowers', 'lake', 'dog', 'sunset']); fs.ensureFile('Pictures', c.data.old, 'jpg', { art: c.data.pic }); },
  steps: c => { const nn = { flowers: 'Spring flowers', lake: 'Lake trip', dog: 'Our dog', sunset: 'Sunset' }[c.data.pic]; return flat([S.rename('Pictures', c.data.old, nn, 'jpg'), S.closeApp('explorer')]); },
});

def('ex-delete-restore', {
  title: 'Deleting and the Recycle Bin', intro: 'Deleted things go to the **Recycle Bin** first, so you can get them back.',
  setup(c) { c.data.name = c.r.pick(['Blurry photo', 'Old picture', 'Photo copy']); fs.ensureFile('Pictures', c.data.name, 'jpg', { art: 'sunset' }); },
  steps: c => [
    S.goFolder('Pictures'),
    { say: `Click **${c.data.name}** once, then press the [Delete] key. (Or right-click it and choose Delete.)`, point: () => find.item(c.data.name), until: () => !exists('Pictures', c.data.name, 'jpg'), allowDelete: true },
    { say: 'Oh! We need it after all. Click **Recycle Bin** on the left side of the window.', tip: 'Scroll down the left list if you can\'t see it.', point: () => find.nav('Recycle Bin'), until: () => topWin('explorer')?.state.cur === 'bin' || !!exists('Pictures', c.data.name, 'jpg'), allowDelete: true },
    { say: `**Right-click** "${c.data.name}" and choose **Restore**.`, point: () => find.menu('restore') || find.item(c.data.name), until: () => !!exists('Pictures', c.data.name, 'jpg') },
    { say: 'It\'s back! Go to **Pictures** to see it.', point: () => pointToFolder('Pictures'), until: () => exAt('Pictures') },
    S.closeApp('explorer'),
  ],
});

def('ex-views', {
  title: 'Big pictures or a list', intro: 'You can see files as **large icons** (good for photos) or as a **details** list (good for names and dates).',
  steps: [
    S.goFolder('Pictures'),
    { say: 'Click the **View** tab at the top of the window.', point: () => find.tab('explorer', 'view'), on: 'explorer:tab', check: e => e.tab === 'view' },
    { say: 'Click **Details**.', point: () => find.ribbon('explorer', 'view-details'), until: () => topWin('explorer')?.state.view === 'details' },
    { say: 'Now click **Large icons** to see the pictures big again.', point: () => find.ribbon('explorer', 'view-large'), until: () => topWin('explorer')?.state.view === 'large' },
    S.closeApp('explorer'),
  ],
});

def('ex-crumbs', {
  title: 'The address bar', intro: 'The **address bar** at the top shows where you are, like "This PC › Documents › Recipes". Click any part to jump there.',
  setup() { open('explorer', { folder: fs.byPath('Documents\\Recipes').id }); },
  steps: [
    S.info('Look at the address bar: **This PC › Documents › Recipes**. That is the path to this folder.', () => find.exBtn('.ex-addr')),
    { say: 'Click **Documents** in the address bar.', point: () => find.crumb('Documents'), until: () => exAt('Documents') },
    { say: 'Now click **This PC** in the address bar.', point: () => find.crumb('This PC'), until: () => topWin('explorer')?.state.cur === 'thispc' },
    S.closeApp('explorer'),
  ],
});

def('ex-search', {
  title: 'Searching for a file', intro: 'Can\'t remember where a file is? File Explorer can **search** for it.',
  setup(c) { c.data.name = c.r.pick(['Tomato soup', 'Rose garden plan', 'Bus pass', 'Recipe for sarma']); fs.ensureFile('Documents\\Old stuff\\2019', c.data.name, 'txt', 'Found me!'); },
  steps: c => [
    S.goFolder('Documents'),
    { say: `Click the **Search** box at the top right and type **${c.data.name.split(' ')[0]}**.`, point: () => find.exBtn('.ex-search'), on: 'explorer:search', check: e => c.data.name.toLowerCase().includes(e.q.toLowerCase()) },
    { say: `There it is! **Double-click** "${c.data.name}" to open it.`, point: () => find.item(c.data.name), until: () => shown('notepad') && npText().includes('Found me') },
    S.closeApp('notepad'),
    S.closeApp('explorer'),
  ],
});

def('desk-folder', {
  title: 'A folder on the desktop', intro: 'You can keep folders right on the desktop for things you use often.',
  steps: c => { const name = c.r.pick(['Important', 'To do', 'Taxes', 'Photos to print']); return [
    { say: '**Right-click** an empty part of the desktop.', point: () => ({ x: innerWidth * 0.55, y: innerHeight * 0.4, w: 30, h: 30 }), until: () => state.menu === 'desktop' || renaming() || !!exists('Desktop', name, 'folder') },
    { say: 'Point to **New**, then click **Folder**.', point: () => find.menu('new-folder') || find.menu('new'), until: () => renaming() || !!exists('Desktop', name, 'folder'), need: [{ test: () => state.menu === 'desktop' || renaming(), say: '**Right-click** an empty part of the desktop.', point: () => ({ x: innerWidth * 0.55, y: innerHeight * 0.4, w: 30, h: 30 }) }] },
    { say: `Type **${name}** and press [Enter].`, point: () => find.q('.rename-box'), until: () => !!exists('Desktop', name, 'folder') && !renaming() },
    { say: 'Double-click your new folder to open it.', point: () => find.icon(name), until: () => exAt('Desktop\\' + name) },
    S.closeApp('explorer'),
  ]; },
});

def('start-search-file', {
  title: 'Search from the taskbar', intro: 'The search box next to Start finds programs **and** files.',
  setup(c) { c.data.name = c.r.pick(['Phone numbers', 'Birthday list', 'Pharmacy hours']); fs.ensureFile('Documents\\Misc', c.data.name, 'txt', 'Ana 555-0101\nMarko 555-0199'); },
  steps: c => [
    { say: `Click the search box at the bottom and type **${c.data.name.split(' ')[0].toLowerCase()}**.`, point: () => find.search(), on: 'start:search' },
    { say: `Click **${c.data.name}** in the results.`, point: () => find.text('', '#startmenu .sr-item', c.data.name) || find.q('#startmenu .sr-item[data-node]'), until: () => shown('notepad') },
    S.closeApp('notepad'),
  ],
});

/* =================== Chapter 3: Notes and copying =================== */
const LISTS = [['Shopping', 'Milk', 'Bread', 'Cheese'], ['Errands', 'Post office', 'Pharmacy', 'Bank'], ['Garden', 'Water roses', 'Plant tomatoes', 'Buy soil'], ['Gifts', 'Scarf for Ana', 'Book for Marko', 'Tea for Mira']];
def('np-write-save', {
  title: 'Write and save a note', intro: 'Anything you type is only kept if you **save** it as a file.',
  steps: c => { const L = c.r.pick(LISTS); const name = L[0] + ' list'; return flat([
    S.openApp('notepad'),
    S.typeIn('notepad', L[1]), { say: 'Press [Enter] for a new line.', until: () => npText().includes('\n') },
    S.typeIn('notepad', L[2]), S.typeIn('notepad', L[3], `Press [Enter] and type **${L[3]}**`),
    S.saveAs('notepad', 'Documents', name, 'txt'),
    S.closeApp('notepad'),
  ]); },
});

def('np-open', {
  title: 'Open and change a note', intro: 'To change a saved note, open it, make your change, and **save** again with [Ctrl+S].',
  steps: c => { const item = c.r.pick(['Butter', 'Oranges', 'Rice', 'Honey']); return flat([
    S.openFileIn('Documents', 'Shopping list', 'txt', 'notepad'),
    { say: `Click at the very end of the list, press [Enter] and type **${item}**.`, point: () => topWin('notepad')?.textarea, until: () => has(npText(), item) },
    { say: 'Save your change: hold [Ctrl] and press [S].', on: 'doc:save', check: e => e.app === 'notepad' },
    S.closeApp('notepad'), S.closeApp('explorer'),
  ]); },
});

def('np-open-dialog', {
  title: 'File > Open', intro: 'Programs can open files themselves, with **File > Open**.',
  steps: [
    S.openApp('notepad'),
    { say: 'Click **File** at the top left of Notepad.', point: () => find.menubar('notepad', 'File'), until: () => state.menu === 'menubar:File' || !!fileDlg() },
    { say: 'Click **Open...**', point: () => find.menu('open'), until: () => !!fileDlg() },
    { say: 'Double-click the **Recipes** folder.', point: () => find.item('Recipes'), until: () => state.dlgFolder === node('Documents\\Recipes')?.id || (topWin('notepad')?.doc.file?.name === 'Pancakes'), need: [{ test: () => !!fileDlg() || topWin('notepad')?.doc.file, say: 'Click **File**, then **Open...**', point: () => find.menubar('notepad', 'File') }] },
    { say: 'Double-click **Pancakes** to open it.', point: () => find.item('Pancakes'), until: () => topWin('notepad')?.doc.file?.name === 'Pancakes' },
    S.closeApp('notepad'),
  ],
});

def('txt-select', {
  title: 'Highlighting text', intro: 'Before you can copy or change words, you **select** (highlight) them.',
  setup() { open('notepad', { text: 'The quick brown fox jumps over the lazy dog.\nThe cat sleeps in the warm sun.' }); },
  steps: [
    { say: '**Double-click** the word **brown** to highlight it.', point: () => topWin('notepad')?.textarea, on: 'text:select', check: e => e.text.trim() === 'brown' },
    { say: 'Now press and **drag** across **warm sun** to highlight both words.', point: () => topWin('notepad')?.textarea, on: 'text:select', check: e => e.text.trim().replace(/\.$/, '') === 'warm sun' },
    { say: 'Highlight **everything**: hold [Ctrl] and press [A].', on: 'edit:selectall' },
    S.closeApp('notepad', 'Close Notepad (click **Don\'t Save**).'),
  ],
});

def('txt-copy-paste', {
  title: 'Copy and paste text', intro: '**Copy** ([Ctrl+C]) makes a copy of what you highlighted. **Paste** ([Ctrl+V]) puts it where you click.',
  setup(c) { const w = open('notepad', { text: 'Ana: 555-0101\nMarko: 555-0199\nDoctor: 555-0142' }); w.x = 40; w.y = 40; w.w = 520; w.h = 340; w.place(); c.data.w1 = w.id; const w2 = open('notepad', { text: 'Important numbers:\n' }); w2.x = 600; w2.y = 120; w2.w = 520; w2.h = 340; w2.place(); },
  steps: [
    { say: 'In the **left** note, highlight the line **Doctor: 555-0142** (drag across it).', point: () => windows.find(w => w.app === 'notepad' && w.x < 300)?.textarea, on: 'text:select', check: e => e.text.includes('Doctor') && e.text.includes('0142') },
    { say: 'Copy it: hold [Ctrl] and press [C]. (Or right-click it and choose Copy.)', on: 'clip:copy', check: e => e.text.includes('Doctor') },
    { say: 'Click inside the **right** note, at the end.', point: () => windows.find(w => w.app === 'notepad' && w.x >= 300)?.textarea, until: () => { const w = active(); return w?.app === 'notepad' && w.x >= 300; } },
    { say: 'Paste: hold [Ctrl] and press [V].', on: 'clip:paste', check: e => e.to === 'notepad' && e.text.includes('Doctor') },
    { say: 'Close both notes. Choose **Don\'t Save** for each.', point: () => find.dlgBtn("Don't Save") || find.winBtn('notepad', 'close'), until: () => !isOpen('notepad') },
  ],
});

def('txt-cut-paste', {
  title: 'Moving text with Cut', intro: '**Cut** ([Ctrl+X]) removes the words and keeps them ready to paste somewhere else. That\'s how you **move** text.',
  setup() { open('notepad', { text: 'Dessert\nSoup\nMain course\n' }); },
  steps: [
    S.info('The menu is in the wrong order! **Dessert** should be last.'),
    { say: 'Highlight the word **Dessert** on the first line.', point: () => topWin('notepad')?.textarea, on: 'text:select', check: e => e.text.trim() === 'Dessert' },
    { say: 'Cut it: [Ctrl+X].', on: 'clip:cut', check: e => e.text.includes('Dessert') },
    { say: 'Click at the very end, on the empty last line.', point: () => topWin('notepad')?.textarea, until: () => { const t = topWin('notepad')?.textarea; return t && document.activeElement === t && t.selectionStart >= t.value.length - 1; } },
    { say: 'Paste it: [Ctrl+V].', on: 'clip:paste', check: e => e.to === 'notepad' },
    S.closeApp('notepad', 'Well done! Close Notepad (**Don\'t Save**).'),
  ],
});

def('txt-undo', {
  title: 'Undo: the magic eraser', intro: 'Made a mistake? [Ctrl+Z] **undoes** the last thing you did.',
  setup() { open('notepad', { text: 'Dear Mira,\nThank you for the lovely visit. The cake was delicious!\nLove, Grandma' }); },
  steps: [
    { say: 'Highlight everything with [Ctrl+A].', on: 'edit:selectall' },
    { say: 'Now press [Delete]. Oh no, it\'s all gone!', until: () => npText().trim() === '' },
    { say: 'Don\'t worry: press [Ctrl+Z] to undo.', until: () => has(npText(), 'lovely visit') },
    S.closeApp('notepad', 'Phew! Close Notepad (**Don\'t Save**).'),
  ],
});

def('file-copy', {
  title: 'Copying a file', intro: 'Copying a file makes a **second copy** in another folder. The first one stays where it was.',
  setup(c) { c.data.file = c.r.pick(['Picnic', 'Birthday party']); },
  steps: c => flat([
    S.goFolder('Pictures\\Family'),
    { say: `Click **${c.data.file}** once, then press [Ctrl+C] to copy it.`, point: () => find.item(c.data.file), on: 'files:copy' },
    S.goFolder('Desktop', 'Now go to the **Desktop** folder (on the left side).'),
    { say: 'Press [Ctrl+V] to paste the copy here. (Or right-click empty space and choose Paste.)', point: () => emptySpot('explorer'), until: () => !!exists('Desktop', c.data.file, 'jpg') },
    S.info('Look at your desktop: the picture is there **and** still in Family. Two copies!'),
    S.closeApp('explorer'),
  ]),
});

def('file-move', {
  title: 'Moving a file', intro: '**Cut** and **Paste** moves a file: it leaves the old folder and goes into the new one.',
  setup() { fs.ensureFile('Downloads', 'Grandma recipe', 'txt', 'Grandma\'s walnut cake\n4 eggs, 1 cup sugar, 2 cups walnuts...'); },
  steps: flat([
    S.goFolder('Downloads'),
    { say: 'Click **Grandma recipe** once, then press [Ctrl+X] to cut it.', point: () => find.item('Grandma recipe'), on: 'files:cut' },
    S.goFolder('Documents\\Recipes', 'Go to the **Recipes** folder inside Documents.'),
    { say: 'Press [Ctrl+V] to paste it here.', point: () => emptySpot('explorer'), until: () => !!exists('Documents\\Recipes', 'Grandma recipe', 'txt') },
    S.goFolder('Downloads', 'Check **Downloads**: it\'s not there any more. It moved!'),
    S.closeApp('explorer'),
  ]),
});

def('file-drag', {
  title: 'Drag a file into a folder', intro: 'You can also **drag** a file onto a folder to move it there.',
  setup() { fs.ensureFile('Pictures', 'Beach walk', 'jpg', { art: 'beach' }); },
  steps: flat([
    S.goFolder('Pictures'),
    { say: 'Drag **Beach walk** onto the **Holidays** folder and let go.', point: () => find.item('Beach walk'), drag: () => [find.item('Beach walk'), find.item('Holidays')], until: () => !!exists('Pictures\\Holidays', 'Beach walk', 'jpg') },
    { say: 'Double-click **Holidays** to check it\'s there.', point: () => find.item('Holidays'), until: () => exAt('Pictures\\Holidays') },
    S.closeApp('explorer'),
  ]),
});

def('file-multi', {
  title: 'Several files at once', intro: 'Hold [Ctrl] while clicking to select **several** files, then move them together.',
  setup(c) { c.data.pics = c.r.sample(['Rose', 'Tulip', 'Daisy', 'Sunflower'], 3); c.data.pics.forEach((p, i) => fs.ensureFile('Downloads', p, 'jpg', { art: i % 2 ? 'garden' : 'flowers' })); fs.ensureFolder('Pictures\\Flowers'); },
  steps: c => flat([
    S.goFolder('Downloads'),
    { say: `Click **${c.data.pics[0]}**. Then hold [Ctrl] and click **${c.data.pics[1]}** and **${c.data.pics[2]}**.`, point: () => find.item(c.data.pics[1]), until: () => (topWin('explorer')?.state.sel.size || 0) >= 3 },
    { say: 'Cut them all: [Ctrl+X].', on: 'files:cut', check: e => (e.nodes?.length || e.ids?.length || 3) >= 3 },
    S.goFolder('Pictures\\Flowers', 'Go to the **Flowers** folder inside Pictures.'),
    { say: 'Paste: [Ctrl+V].', point: () => emptySpot('explorer'), until: () => c.data.pics.every(p => exists('Pictures\\Flowers', p, 'jpg')) },
    S.closeApp('explorer'),
  ]),
});

def('file-desktop', {
  title: 'A copy on the desktop', intro: 'Keep a copy of something important right on the desktop.',
  steps: flat([
    S.goFolder('Documents'),
    { say: '**Right-click** "Shopping list" and choose **Copy**.', point: () => find.menu('copy') || find.item('Shopping list'), on: 'files:copy' },
    { say: 'Minimize File Explorer (the line button at the top right).', point: () => find.winBtn('explorer', 'min'), until: () => !shown('explorer') },
    { say: '**Right-click** an empty part of the desktop and choose **Paste**.', point: () => find.menu('paste') || { x: innerWidth * 0.55, y: innerHeight * 0.4, w: 30, h: 30 }, until: () => !!exists('Desktop', 'Shopping list', 'txt') },
    { say: 'Double-click it on the desktop to open it.', point: () => find.icon('Shopping list'), until: () => shown('notepad') },
    S.closeApp('notepad'),
  ]),
});

/* =================== Chapter 4: The internet with Firefox =================== */
def('ff-open-address', {
  title: 'Visiting a website', intro: 'A **website** has an **address**, like weathernow.ca. You type it in the address bar at the top of Firefox.',
  steps: c => { const city = c.r.pick(['Calgary', 'Vancouver', 'Toronto', 'Zagreb']); return [
    S.openApp('firefox'),
    S.ffGo('weathernow.ca'),
    { say: `Click **${city}** to see the weather there.`, point: () => find.ffLink(city), until: () => ffUrl().includes(city.toLowerCase()) },
    S.closeApp('firefox'),
  ]; },
});

def('ff-links-back', {
  title: 'Links and the Back button', intro: '**Links** take you to another page. The **Back** arrow takes you back.',
  steps: [
    S.openApp('firefox'),
    S.ffGo('dailynews.ca'),
    { say: 'Click a news story that looks interesting.', point: () => find.ffIn('.nw-card'), until: () => ffUrl().includes('/article/') },
    { say: 'Read a little. Then click the **Back** arrow (←) at the top left.', point: () => find.ffBtn('.ff-back'), until: () => ffUrl() === 'dailynews.ca' },
    { say: 'Click a different story.', point: () => find.ffIn('.nw-card:nth-child(3)'), until: () => ffUrl().includes('/article/') },
    S.closeApp('firefox'),
  ],
});

def('ff-search', {
  title: 'Searching the web', intro: 'A **search engine** finds websites for you. Ours is called **Findit**.',
  steps: c => { const q = c.r.pick([['apple pie recipe', 'pie'], ['banana bread', 'bread'], ['chicken soup recipe', 'soup'], ['pancakes', 'pancake']]); return [
    S.openApp('firefox'),
    { say: `Click the address bar, type **${q[0]}** and press [Enter]. (Words with spaces become a search.)`, point: () => find.ffAddr(), until: () => ffUrl().startsWith('findit.com/search') },
    { say: 'Click the first **blue** result.', point: () => find.ffIn('.fi-title'), until: () => ffUrl().startsWith('homecooking.com/recipe') },
    S.info('You found a recipe! Roll the mouse wheel to read it all.'),
    S.closeApp('firefox'),
  ]; },
});

def('ff-tabs', {
  title: 'Tabs', intro: '**Tabs** let you keep several websites open in one window, like folders in a binder.',
  steps: [
    S.openApp('firefox'),
    S.ffGo('weathernow.ca'),
    { say: 'Click the **+** next to the tab to open a new tab.', point: () => find.ffBtn('.ff-newtab'), until: () => (ff()?.tabs.length || 0) >= 2 },
    S.ffGo('dailynews.ca', 'In the new tab, type **dailynews.ca** and press [Enter].'),
    { say: 'Click the **Weather** tab to go back to it.', point: () => find.ffTab('Weather'), until: () => ffSite() === 'weathernow.ca' },
    { say: 'Close the news tab: click the small **×** on it.', point: () => find.ffTab('Daily News')?.querySelector('.ff-tx'), until: () => ff()?.tabs.length === 1 },
    S.closeApp('firefox'),
  ],
});

def('ff-bookmark', {
  title: 'Bookmarks', intro: 'A **bookmark** remembers a website so you can go back with one click.',
  steps: [
    S.openApp('firefox'),
    S.ffGo('wikiknow.org'),
    { say: 'Click the **star** (☆) at the right of the address bar to bookmark this page.', point: () => find.ffBtn('.ff-star'), on: 'ff:bookmark' },
    S.info('See? **WikiKnow** is now on the bookmarks bar under the address.', () => find.text('firefox', '.ff-bm', 'WikiKnow')),
    S.ffGo('dailynews.ca', 'Go somewhere else: type **dailynews.ca** in the address bar and press [Enter].'),
    { say: 'Now click the **WikiKnow** bookmark to come back.', point: () => find.text('firefox', '.ff-bm', 'WikiKnow'), until: () => ffSite() === 'wikiknow.org' },
    S.closeApp('firefox'),
  ],
});

def('ff-download', {
  title: 'Downloading a file', intro: '**Downloading** saves a file from a website onto your computer, in the **Downloads** folder.',
  steps: c => { const f = c.r.pick([['bus', 'Bus Schedule - Route 3'], ['recycling', 'Recycling Calendar'], ['library', 'Library Card Application']]); return [
    S.openApp('firefox'),
    S.ffGo('cityforms.ca'),
    { say: `Click **Download** next to **${f[1]}**.`, point: () => find.ffIn(`[data-dl="form:${f[0]}"]`), until: () => !!exists('Downloads', f[1], 'pdf') },
    { say: 'The **Downloads** list opened. Click the file to open it.', point: () => find.q('.ff-dlitem'), on: 'ff:dlopen' },
    S.info('It opened in a new tab. **PDF** files look like printed paper.'),
    S.closeApp('firefox'),
    S.goFolder('Downloads', 'Where is the file now? Open **File Explorer** and go to **Downloads**.'),
    S.info(`There it is: **${f[1]}**. Everything you download lands here.`, () => find.item(f[1])),
    S.closeApp('explorer'),
  ]; },
});

def('ff-saveimage', {
  title: 'Saving a picture from a website', intro: 'Right-click a picture and choose **Save Image As…** to keep it in your Pictures.',
  steps: c => { const a = c.r.pick(['cat', 'dog', 'flowers', 'lake', 'mountains']); const nm = { cat: 'Orange cat', dog: 'Happy dog', flowers: 'Spring flowers', lake: 'Lake at sunset', mountains: 'Rocky Mountains' }[a]; return [
    S.openApp('firefox'),
    S.ffGo('freephotos.com'),
    { say: `**Right-click** the picture **${nm}**.`, point: () => find.ffImg(a), until: () => state.menu === 'ff-image' || !!fileDlg() },
    { say: 'Click **Save Image As…**', point: () => find.menu('saveimg'), until: () => !!fileDlg(), need: [{ test: () => state.menu === 'ff-image' || !!fileDlg(), say: `**Right-click** the picture **${nm}**.`, point: () => find.ffImg(a) }] },
    { say: 'The Save window opened in Downloads. Click **Pictures** on the left so it goes with your photos.', point: () => find.nav('Pictures'), until: () => state.dlgFolder === fs.special.Pictures.id || !!fs.find(n => n.ext === 'jpg' && n.content?.art === a && n.parent === fs.special.Pictures.id).length },
    { say: 'Click **Save**.', point: () => find.dlgBtn('Save'), on: 'ff:saveimage', check: e => e.folder === fs.special.Pictures.id, oops: [{ on: 'ff:saveimage', check: e => e.folder !== fs.special.Pictures.id, say: 'Saved, but not in Pictures. That\'s okay, try once more and pick Pictures.' }] },
    S.closeApp('firefox'),
    S.goFolder('Pictures', 'Let\'s check: open **File Explorer** and go to **Pictures**.'),
    S.closeApp('explorer'),
  ]; },
});

def('ff-copy-text', {
  title: 'Copy from a website', intro: 'You can copy words from a website and paste them into a note.',
  steps: c => { const k = c.r.pick(['pancake', 'cookie', 'salad', 'omelet']); return flat([
    S.openApp('firefox'),
    S.ffGo('homecooking.com/recipe/' + k, `Type **homecooking.com/recipe/${k}** in the address bar and press [Enter].`),
    { say: 'Highlight the whole **Ingredients** list: press at the start of the first one and drag to the end of the last one.', point: () => find.ffIn('.hc-ing'), until: () => { const s = window.getSelection().toString(); return s.split('\n').filter(x => x.trim()).length >= 3; } },
    { say: 'Copy: [Ctrl+C].', on: 'clip:copy', check: e => e.from === 'firefox' },
    S.openApp('notepad'),
    S.pasteIn('notepad'),
    S.saveAs('notepad', 'Documents\\Recipes', 'Ingredients', 'txt'),
    S.closeApp('notepad'), S.closeApp('firefox'),
  ]); },
});

def('ff-form', {
  title: 'Filling in a web form', intro: 'Websites often have **forms**: boxes to type in. Click a box, then type.',
  steps: c => [
    S.openApp('firefox'),
    S.ffGo('cityforms.ca/book'),
    { say: `Click the **Your name** box and type **${c.user}**.`, point: () => find.ffIn('input[name=name]'), until: () => has(find.ffIn('input[name=name]')?.value || '', c.user) },
    { say: 'Click the **Phone number** box and type **555-0123**.', point: () => find.ffIn('input[name=phone]'), until: () => (find.ffIn('input[name=phone]')?.value || '').replace(/\D/g, '') === '5550123' },
    { say: 'Click **Send**.', point: () => find.ffIn('button[type=submit]'), on: 'ff:form' },
    S.info('Booked! Forms are just boxes and a button.'),
    S.closeApp('firefox'),
  ],
});

def('ff-zoom', {
  title: 'Bigger text on websites', intro: 'If words are too small, make the page bigger with [Ctrl] and [+].',
  steps: [
    S.openApp('firefox'),
    S.ffGo('dailynews.ca'),
    { say: 'Hold [Ctrl] and press [+] two times.', on: 'ff:zoom', check: e => e.zoom >= 120 },
    { say: 'Back to normal: [Ctrl+0] (zero).', on: 'ff:zoom', check: e => e.zoom === 100 },
    S.closeApp('firefox'),
  ],
});

def('ff-print', {
  title: 'Printing a web page', intro: 'Let\'s print a recipe and pick which printer to use.',
  steps: c => { const k = c.r.pick(['pie', 'bread', 'soup', 'cake']); return [
    S.openApp('firefox'),
    S.ffGo('homecooking.com/recipe/' + k, `Go to **homecooking.com/recipe/${k}**.`),
    { say: 'Press [Ctrl+P] to print.', on: 'printdlg:open' },
    { say: 'Under **Destination**, click the printer name and choose **Kitchen Printer (Color)**.', point: () => find.q('.ffp-dest'), until: () => (find.q('.ffp-dest')?.textContent || '').includes('Kitchen') },
    { say: 'Click **Print**.', point: () => find.q('.ffp-print'), on: 'print', check: e => e.printer === 'kitchen' },
    S.openDesk(),
    { say: 'Your recipe came out of the Kitchen Printer! Click the page to look at it.', point: () => find.q('#desk .dk-tray[data-printer="kitchen"] .dk-page'), on: 'desk:view' },
    { say: 'Click **Put it down**, then close the desk and Firefox.', point: () => find.q('.dk-view button') || find.winBtn('firefox', 'close'), until: () => !isOpen('firefox') && !document.querySelector('.dk-view') },
  ]; },
  cleanup() { toggleDesk(false); },
});

/* =================== Chapter 5: Meet Claude =================== */
def('cl-ask', {
  title: 'Asking Claude a question', intro: '**Claude** is an AI helper. You type a question and Claude writes an answer.',
  steps: c => { const q = c.r.pick(['What is a folder?', 'What is a browser?', 'What does copy and paste mean?', 'What is the Recycle Bin?']); return flat([
    S.claude(),
    S.askClaude(q, `Click the message box, type **${q}** and press [Enter].`, 'explain'),
    S.info('Claude answered! You can ask anything, like you would ask a friend.'),
    S.askClaude('Tell me a joke', 'Try one more: type **Tell me a joke** and press [Enter].', 'joke'),
    S.closeApp('firefox'),
  ]); },
});

def('cl-copy-notepad', {
  title: 'Copy Claude\'s answer', intro: 'Claude\'s answers can be copied and pasted into your own notes.',
  steps: c => { const r = c.r.pick(['pancakes', 'banana bread', 'apple pie', 'chicken soup', 'Greek salad']); const name = r.split(' ').map(w => w[0].toUpperCase() + w.slice(1)).join(' '); return flat([
    S.claude(),
    S.askClaude(`Give me a recipe for ${r}`, null, 'recipe'),
    S.copyClaude(),
    S.openApp('notepad'),
    S.pasteIn('notepad'),
    S.saveAs('notepad', 'Documents\\Recipes', name, 'txt'),
    S.closeApp('notepad'), S.closeApp('firefox'),
  ]); },
});

const MESSY = ['dear ana, thank you for the beutiful flowers. i realy love them. see you on wensday!', 'hi marko, dont forget the docter appointmant tommorow at 10. i will make chiken soup for diner.', 'remember to buy bred, milc, aples and cofee. the shoping is on freiday.'];
def('cl-fix', {
  title: 'Claude fixes spelling', intro: 'Claude can fix spelling mistakes. Copy your text, paste it to Claude, and copy the answer back.',
  setup(c) { c.data.text = c.r.pick(MESSY); const n = fs.ensureFile('Documents', 'Note to fix', 'txt', c.data.text); c.data.node = n.id; },
  steps: c => flat([
    { say: 'Open **Note to fix** in Documents.', point: () => pointToFolder('Documents') && (exAt('Documents') ? find.item('Note to fix') : pointToFolder('Documents')), until: () => topWin('notepad')?.doc.file?.id === c.data.node },
    { say: 'It has mistakes! Highlight all of it with [Ctrl+A], then copy with [Ctrl+C].', on: 'clip:copy', check: e => e.from === 'notepad' && e.text.length > 20 },
    S.claude(),
    { say: 'Click Claude\'s message box and type **Fix the spelling:** then hold [Shift] and press [Enter] for a new line.', point: () => find.claudeInput(), until: () => /fix the spelling/i.test(find.claudeInput()?.value || '') && (find.claudeInput()?.value || '').includes('\n') },
    { say: 'Paste your note: [Ctrl+V]. Then press [Enter] to send.', point: () => find.claudeInput(), on: 'claude:answer', check: e => e.intent === 'fix' },
    { say: 'Claude fixed it. Click **Copy** under the answer.', point: () => find.claudeCopy(), on: 'claude:copy' },
    { say: 'Go back to Notepad: click it on the taskbar.', point: () => find.taskbarApp('notepad'), until: () => active()?.app === 'notepad' },
    { say: 'Select all the old text ([Ctrl+A]) and paste the new text ([Ctrl+V]).', on: 'clip:paste', check: e => e.to === 'notepad' && e.src === 'claude' },
    { say: 'Save with [Ctrl+S].', on: 'doc:save', check: e => e.app === 'notepad' },
    { say: 'Close Notepad and Firefox.', point: () => find.winBtn(active()?.app || 'notepad', 'close'), until: () => !isOpen('notepad') && !isOpen('firefox') },
  ]),
});

def('cl-summary', {
  title: 'Claude makes it short', intro: 'Long article? Claude can give you a short summary.',
  steps: flat([
    S.openApp('firefox'),
    S.ffGo('dailynews.ca/article/computer', 'Go to **dailynews.ca/article/computer**.'),
    { say: 'Highlight the three paragraphs of the story (drag from the first word to the last) and copy them with [Ctrl+C].', point: () => find.ffIn('.nw-art p'), on: 'clip:copy', check: e => e.text.length > 120 },
    { say: 'Open a new tab ([Ctrl+T]) and go to **claude.ai**.', point: () => find.ffBtn('.ff-newtab'), until: () => ffSite() === 'claude.ai' },
    { say: 'Type **Summarize this:** then [Shift+Enter], paste with [Ctrl+V], and press [Enter].', point: () => find.claudeInput(), on: 'claude:answer', check: e => e.intent === 'summary' },
    S.info('A short summary! Much quicker to read.'),
    S.closeApp('firefox'),
  ]),
});

def('cl-newchat', {
  title: 'New chats and old chats', intro: 'Each topic can have its own **chat**. Old chats are kept on the left under **Recents**.',
  steps: flat([
    S.claude(),
    S.askClaude('Plan a trip to Banff', null, 'trip'),
    { say: 'Click **New chat** at the top left.', point: () => find.ffIn('.cl-new'), on: 'claude:new' },
    S.askClaude('What is a password?', null, 'explain'),
    { say: 'Click the **Banff** chat under **Recents** to see it again.', point: () => find.text('firefox', '.cl-recent', 'Banff'), on: 'claude:chat' },
    S.closeApp('firefox'),
  ]),
});

def('cl-select-part', {
  title: 'Copy just a part', intro: 'You don\'t have to copy the whole answer. Highlight just the part you need.',
  steps: flat([
    S.claude(),
    S.askClaude('Make a shopping list', null, ['shopping', 'shopping-table']),
    { say: 'Highlight just the **first three items** of the list (drag across them) and copy with [Ctrl+C].', point: () => find.ffIn('.cl-md ul'), on: 'clip:copy', check: e => e.text.split('\n').filter(x => x.trim()).length >= 2 },
    S.openApp('notepad'),
    S.pasteIn('notepad'),
    S.closeApp('notepad', 'Close Notepad (**Don\'t Save** is fine).'),
    S.closeApp('firefox'),
  ]),
});

/* =================== Chapter 6: Writing with Word =================== */
// Opens Word with some text. c.data.wclick counts clicks inside the page (Word puts the cursor in the first line by itself).
const wOpen = (html) => ({
  setup(c) { open('word', { html }); c.data.wclick = 0; c.data.wh = e => { if (e.target.closest?.('.wd-page')) c.data.wclick++; }; document.addEventListener('pointerup', c.data.wh, true); },
  cleanup(c) { document.removeEventListener('pointerup', c.data.wh, true); },
});
def('wd-type', {
  title: 'Typing in Word', intro: '**Word** is for letters, cards and stories. It has fonts, colours and pictures.',
  steps: c => [
    S.openApp('word'),
    S.typeIn('word', `Dear ${c.r.pick(['Ana', 'Marko', 'Mira', 'Ivan'])},`, null),
    { say: 'Press [Enter] and type: **I hope you are well.**', until: () => has(wordText(), 'I hope you are well') },
    S.closeApp('word', 'Close Word. Click **Don\'t Save**.'),
  ],
});

def('wd-bold', {
  title: 'Bold, italic, underline', intro: 'Highlight words, then press **B** (bold), **I** (italic) or **U** (underline).',
  ...wOpen('<p>Please come to my birthday party on Saturday.</p>'),
  steps: [
    { say: 'Double-click the word **birthday** to highlight it.', point: () => wordPage(), on: 'text:select', check: e => e.text.trim() === 'birthday' },
    { say: 'Click **B** to make it **bold**.', point: () => find.ribbon('word', 'bold'), until: () => wStyle('birthday')?.bold },
    { say: 'Double-click **Saturday** and click **I** for italic.', point: () => find.ribbon('word', 'italic'), until: () => wStyle('Saturday')?.italic },
    { say: 'Double-click **party** and click **U** to underline.', point: () => find.ribbon('word', 'underline'), until: () => wStyle('party')?.underline },
    S.closeApp('word', 'Lovely! Close Word (**Don\'t Save**).'),
  ],
});

def('wd-size-font', {
  title: 'Bigger letters and fonts', intro: 'Make important words bigger, or change the **font** (the style of letters).',
  ...wOpen('<p>Family Dinner</p><p>Sunday at 6 pm. Bring dessert!</p>'),
  steps: [
    { say: 'Highlight **Family Dinner** (drag across both words).', point: () => wordPage()?.firstElementChild, on: 'text:select', check: e => e.text.trim() === 'Family Dinner' },
    { say: 'Click the **font size** box (it says 11) and choose **28**.', point: () => find.sel('word', '.wd-size'), until: () => (wStyle('Family Dinner')?.sizePt || 0) >= 26 },
    { say: 'Now click the **font** box (it says Calibri) and choose **Georgia**.', point: () => find.sel('word', '.wd-font'), until: () => /georgia/i.test(wStyle('Family Dinner')?.font || '') },
    S.closeApp('word', 'Close Word (**Don\'t Save**).'),
  ],
});

def('wd-color', {
  title: 'Colours', intro: 'Colour makes a card cheerful.',
  ...wOpen('<p>Happy Birthday!</p><p>Lots of love from all of us.</p>'),
  steps: [
    { say: 'Highlight **Happy Birthday!**', point: () => wordPage()?.firstElementChild, on: 'text:select', check: e => e.text.includes('Happy Birthday') },
    { say: 'Click the little arrow next to the **A** with a red line (Font Color) and pick a colour.', point: () => find.ribbon('word', 'color'), on: 'word:color', check: e => e.cmd === 'foreColor' },
    S.closeApp('word', 'Pretty! Close Word (**Don\'t Save**).'),
  ],
});

def('wd-align', {
  title: 'Centering a title', intro: 'Titles usually go in the **middle** of the page.',
  ...wOpen('<p>Garden Party</p><p>Saturday, 2 pm, in our back yard.</p>'),
  steps: [
    { say: 'Click anywhere in the words **Garden Party**.', point: () => wordPage()?.firstElementChild, until: c => { const s = window.getSelection(); return c.data.wclick > 0 && s.anchorNode && wordPage()?.firstElementChild?.contains(s.anchorNode); } },
    { say: 'Click the **Center** button.', point: () => find.ribbon('word', 'center'), until: () => wStyle('Garden Party')?.align === 'center' },
    S.closeApp('word', 'Close Word (**Don\'t Save**).'),
  ],
});

def('wd-bullets', {
  title: 'Bullet lists', intro: 'A **bullet list** puts a dot in front of each line. Perfect for lists.',
  ...wOpen('<p>To bring:</p><p>Salad</p><p>Lemonade</p><p>Napkins</p>'),
  steps: [
    { say: 'Highlight the three lines **Salad**, **Lemonade** and **Napkins**.', point: () => wordPage()?.children[1], on: 'text:select', check: e => e.text.includes('Salad') && e.text.includes('Napkins') },
    { say: 'Click the **Bullets** button (•≡).', point: () => find.ribbon('word', 'bullets'), until: () => wStyle('Lemonade')?.inList },
    S.closeApp('word', 'Close Word (**Don\'t Save**).'),
  ],
});

def('wd-styles', {
  title: 'Styles', intro: 'A **style** changes size, font and colour in one click.',
  ...wOpen('<p>My Garden Diary</p><p>Today I planted tomatoes and basil.</p>'),
  steps: [
    { say: 'Click in the first line, **My Garden Diary**.', point: () => wordPage()?.firstElementChild, until: c => { const s = window.getSelection(); return c.data.wclick > 0 && s.anchorNode && wordPage()?.firstElementChild?.contains(s.anchorNode); } },
    { say: 'Click the **Title** style on the right of the ribbon.', point: () => find.sel('word', '.style-btn[data-style="Title"]'), until: () => !!wordPage()?.querySelector('h1') },
    S.closeApp('word', 'Close Word (**Don\'t Save**).'),
  ],
});

def('wd-picture', {
  title: 'Adding a picture', intro: 'Put a photo from your Pictures folder into a document.',
  ...wOpen('<p>Our holiday</p><p><br></p>'),
  steps: [
    { say: 'Click the **Insert** tab at the top.', point: () => find.tab('word', 'insert'), on: 'word:tab', check: e => e.tab === 'insert' },
    { say: 'Click **Pictures**.', point: () => find.ribbon('word', 'picture'), until: () => !!fileDlg() || !!wordPage()?.querySelector('img') },
    { say: 'Double-click the **Holidays** folder, then double-click **Beach**.', point: () => find.item('Beach') || find.item('Holidays'), until: () => !!wordPage()?.querySelector('img') },
    S.closeApp('word', 'Beautiful! Close Word (**Don\'t Save**).'),
  ],
});

def('wd-table', {
  title: 'Tables', intro: 'A **table** has rows and columns, good for a weekly plan.',
  ...wOpen('<p>Weekly plan</p><p><br></p>'),
  steps: [
    { say: 'Click on the empty second line.', point: () => wordPage()?.children[1], until: c => { const s = window.getSelection(); return c.data.wclick > 0 && s.anchorNode && wordPage()?.children[1]?.contains(s.anchorNode); } },
    { say: 'Click the **Insert** tab, then **Table**.', point: () => find.ribbon('word', 'table') || find.tab('word', 'insert'), until: () => !!find.q('.tblpick') || !!wordPage()?.querySelector('table') },
    { say: 'Move over the little squares to choose **2 × 3** (two across, three down) and click.', point: () => find.q('.tblpick'), until: () => !!wordPage()?.querySelector('table') },
    { say: 'Click in the first box of the table and type **Monday**.', point: () => wordPage()?.querySelector('td'), until: () => has(wordPage()?.querySelector('table')?.innerText || '', 'Monday') },
    S.closeApp('word', 'Close Word (**Don\'t Save**).'),
  ],
});

def('wd-save', {
  title: 'Saving a document', intro: 'Save your Word documents so you can open them again later.',
  steps: c => { const who = c.r.pick(['Ana', 'Marko', 'Mira']); return flat([
    S.openApp('word'),
    S.typeIn('word', `Dear ${who},`),
    { say: 'Press [Enter] and type: **Thank you for your help.**', until: () => has(wordText(), 'Thank you for your help') },
    S.saveAs('word', 'Documents\\Letters', `Letter to ${who}`, 'docx'),
    S.closeApp('word'),
  ]); },
});

def('wd-open', {
  title: 'Opening a document', intro: 'Find a saved document and open it to make changes.',
  steps: flat([
    S.openFileIn('Documents\\Letters', 'Thank you Ana', 'docx', 'word'),
    { say: 'Click at the end of **They make my kitchen so bright!** and type: **See you soon.**', point: () => wordPage(), until: () => has(wordText(), 'See you soon') },
    { say: 'Save: [Ctrl+S] (or the little disk at the top left).', point: () => find.sel('word', '.of-qat [data-cmd="save"]'), on: 'doc:save', check: e => e.app === 'word' },
    S.closeApp('word'), S.closeApp('explorer'),
  ]),
});

def('wd-claude', {
  title: 'From Claude into Word', intro: 'Ask Claude to write something, copy it, and paste it into a Word document.',
  steps: c => { const t = c.r.pick([['Write a birthday card for my sister', 'Birthday card', 'letter'], ['Write a thank you note to my neighbor', 'Thank you note', 'letter'], ['Write a letter to my landlord about a leak', 'Letter to landlord', 'letter'], ['Plan a trip to Croatia', 'Croatia trip', 'trip']]); return flat([
    S.claude(),
    S.askClaude(t[0], null, t[2]),
    S.copyClaude(),
    S.openApp('word'),
    S.pasteIn('word'),
    S.saveAs('word', 'Documents', t[1], 'docx'),
    S.closeApp('word'), S.closeApp('firefox'),
  ]); },
});

def('wd-print', {
  title: 'Printing from Word', intro: 'In Word, **File > Print** shows a preview and lets you choose the printer.',
  setup(c) { c.data.printer = c.r.pick(['kitchen', 'office']); const n = fs.byPath('Documents\\Letters\\Thank you Ana'); if (n) open('word', { file: n.id }); },
  steps: c => { const pn = devices.printer(c.data.printer).name; return [
    { say: 'Click **File** at the top left.', point: () => find.sel('word', '.of-file'), on: 'word:backstage' },
    { say: 'Click **Print**.', point: () => find.sel('word', '.bs-item[data-act="print"]'), on: 'word:backstage', check: e => e.pane === 'print' },
    { say: `Click the printer box and choose **${pn}**.`, point: () => find.sel('word', '.bs-printer'), on: 'print:select', check: e => e.printer === c.data.printer },
    { say: 'Click the big **Print** button.', point: () => find.sel('word', '.bs-printbtn'), on: 'print', check: e => e.printer === c.data.printer },
    S.openDesk(),
    { say: 'There\'s your letter! Close the desk and Word.', point: () => find.q('#desk .dk-close') || find.winBtn('word', 'close'), until: () => !desk.open && !isOpen('word') },
  ]; },
});

def('wd-to-claude', {
  title: 'Ask Claude to improve your writing', intro: 'Copy your words from Word to Claude, then bring the better version back.',
  setup() { open('word', { html: '<p>hi, the music in your flat is loud at night. pls stop it. thx</p>' }); },
  steps: flat([
    { say: 'Highlight all the text in Word ([Ctrl+A]) and copy it ([Ctrl+C]).', on: 'clip:copy', check: e => e.from === 'word' },
    S.claude(),
    { say: 'Type **Make this more polite:** then [Shift+Enter], paste ([Ctrl+V]) and press [Enter].', point: () => find.claudeInput(), on: 'claude:answer', check: e => e.intent === 'rewrite' },
    S.copyClaude(),
    { say: 'Go back to **Word** (click it on the taskbar).', point: () => find.taskbarApp('word'), until: () => active()?.app === 'word' },
    { say: 'Select everything ([Ctrl+A]) and paste ([Ctrl+V]) to replace it.', on: 'clip:paste', check: e => e.to === 'word' && e.src === 'claude' },
    { say: 'Much nicer! Close Word (**Don\'t Save**) and Firefox.', point: () => find.winBtn(active()?.app || 'word', 'close'), until: () => !isOpen('word') && !isOpen('firefox') },
  ]),
});

/* =================== Chapter 7: Numbers with Excel =================== */
const xlOpen = data => ({ setup() { open('excel', { data }); } });
def('xl-type', {
  title: 'Cells, rows and columns', intro: 'Excel is a big grid. Each box is a **cell**, with an address like **A1** (column A, row 1).',
  steps: c => { const items = c.r.sample(['Milk', 'Bread', 'Eggs', 'Apples', 'Cheese', 'Coffee'], 3); return [
    S.openApp('excel'),
    { say: `Click cell **A1**, type **${items[0]}** and press [Enter].`, point: () => find.cell('A1'), until: () => xlraw('A1').toLowerCase() === items[0].toLowerCase() },
    { say: `Excel moved down to **A2**. Type **${items[1]}** and press [Enter].`, point: () => find.cell('A2'), until: () => xlraw('A2').toLowerCase() === items[1].toLowerCase() },
    { say: `Type **${items[2]}** in **A3** and press [Enter].`, point: () => find.cell('A3'), until: () => xlraw('A3').toLowerCase() === items[2].toLowerCase() },
    { say: 'Now click **B1**, type **4** and press [Enter].', point: () => find.cell('B1'), until: () => xlv('B1') === 4 },
    S.closeApp('excel', 'Close Excel (**Don\'t Save**).'),
  ]; },
});

def('xl-sum', {
  title: 'Your first formula', intro: 'A **formula** starts with **=**. Excel does the math for you.',
  ...xlOpen({ cells: { A1: 'Bread', B1: '3.5', A2: 'Milk', B2: '4.25', A3: 'Total' } }),
  steps: [
    { say: 'Click cell **B3**.', point: () => find.cell('B3'), on: 'excel:select', check: e => e.range === 'B3' },
    { say: 'Type **=B1+B2** and press [Enter].', point: () => find.cell('B3'), until: () => Math.abs((xlv('B3') || 0) - 7.75) < 0.001 && /^=/.test(xlraw('B3')) },
    { say: 'Change the milk price: click **B2**, type **5** and press [Enter]. Watch the total change by itself!', point: () => find.cell('B2'), until: () => xlv('B2') === 5 && Math.abs(xlv('B3') - 8.5) < 0.001 },
    S.closeApp('excel', 'Close Excel (**Don\'t Save**).'),
  ],
});

def('xl-autosum', {
  title: 'AutoSum', intro: '**AutoSum** (Σ) adds up a whole column for you.',
  setup(c) { const v = [c.r.int(20, 90), c.r.int(20, 90), c.r.int(20, 90), c.r.int(20, 90)]; c.data.total = v.reduce((a, b) => a + b, 0); open('excel', { data: { cells: { A1: 'Groceries', B1: String(v[0]), A2: 'Gas', B2: String(v[1]), A3: 'Phone', B3: String(v[2]), A4: 'Gifts', B4: String(v[3]), A5: 'Total' } } }); },
  steps: c => [
    { say: 'Click cell **B5**, next to Total.', point: () => find.cell('B5'), on: 'excel:select', check: e => e.range === 'B5' },
    { say: 'Click **AutoSum** (Σ) on the Home tab, then press [Enter].', point: () => find.ribbon('excel', 'autosum'), until: () => xlv('B5') === c.data.total },
    S.closeApp('excel', 'Close Excel (**Don\'t Save**).'),
  ],
});

def('xl-fill', {
  title: 'The fill handle', intro: 'Drag the little square at the corner of a cell to fill in a series, like months.',
  ...xlOpen({ cells: { A1: 'January' } }),
  steps: [
    { say: 'Click cell **A1**.', point: () => find.cell('A1'), on: 'excel:select', check: e => e.range === 'A1' },
    { say: 'See the tiny square at the bottom-right of the green box? Drag it **down** to row 6.', point: () => find.fill(), drag: () => [find.fill(), find.cell('A6')], until: () => /june/i.test(xlraw('A6')) },
    S.closeApp('excel', 'Magic! Close Excel (**Don\'t Save**).'),
  ],
});

def('xl-format', {
  title: 'Money and bold headings', intro: 'Make numbers look like money and headings stand out.',
  ...xlOpen({ cells: { A1: 'Item', B1: 'Price', A2: 'Tea', B2: '4.5', A3: 'Honey', B3: '8', A4: 'Jam', B4: '5.25' } }),
  steps: [
    { say: 'Drag from **B2** down to **B4** to select the prices.', point: () => find.cell('B2'), drag: () => [find.cell('B2'), find.cell('B4')], on: 'excel:select', check: e => e.range === 'B2:B4' },
    { say: 'Click the **$** button to show them as money.', point: () => find.ribbon('excel', 'currency'), until: () => /\$/.test(xl()?.display('B3') || '') },
    { say: 'Now select **A1** and **B1** (drag across) and click **B** for bold.', point: () => find.ribbon('excel', 'bold'), until: () => xl()?.fmt('A1').b && xl()?.fmt('B1').b },
    S.closeApp('excel', 'Close Excel (**Don\'t Save**).'),
  ],
});

def('xl-colwidth', {
  title: 'Wider columns', intro: 'If words don\'t fit, make the column wider by dragging its edge.',
  ...xlOpen({ cells: { A1: 'Electricity and water bill', B1: '84' } }),
  steps: [
    { say: 'Drag the line **between A and B** at the top to the right, until the words fit.', point: () => find.colEdge(0), drag: () => { const r = find.colEdge(0)?.getBoundingClientRect(); return [find.colEdge(0), r ? { x: r.left + 130, y: r.top + 8 } : null]; }, until: () => (xl()?.colWidth(0) || 0) >= 170 },
    S.closeApp('excel', 'Close Excel (**Don\'t Save**).'),
  ],
});

def('xl-chart', {
  title: 'Making a chart', intro: 'A **chart** turns numbers into a picture.',
  ...xlOpen({ cells: { A1: 'Mon', B1: '3', A2: 'Tue', B2: '5', A3: 'Wed', B3: '2', A4: 'Thu', B4: '6', A5: 'Fri', B5: '4' } }),
  steps: [
    { say: 'Select from **A1** to **B5** (drag from A1 down and across to B5).', point: () => find.cell('A1'), drag: () => [find.cell('A1'), find.cell('B5')], on: 'excel:select', check: e => e.range === 'A1:B5' },
    { say: 'Click the **Insert** tab, then **Column Chart**.', point: () => find.ribbon('excel', 'chart') || find.tab('excel', 'insert'), on: 'excel:chart' },
    S.info('A chart! You can drag it to move it.'),
    S.closeApp('excel', 'Close Excel (**Don\'t Save**).'),
  ],
});

def('xl-claude', {
  title: 'A table from Claude into Excel', intro: 'Ask Claude for a table, then paste it into Excel to add it up.',
  steps: flat([
    S.claude(),
    S.askClaude('Make a shopping list with prices', null, 'shopping-table'),
    S.copyClaude(),
    S.openApp('excel'),
    { say: 'Click cell **A1** and paste with [Ctrl+V].', point: () => find.cell('A1'), until: () => /item/i.test(xlraw('A1')) && !!xlraw('C2') },
    { say: 'Click **C10** (under the prices), click **AutoSum** (Σ) and press [Enter].', point: () => find.cell('C10'), until: () => (xlv('C10') || 0) > 40 },
    S.closeApp('excel', 'Close Excel (**Don\'t Save**).'),
    S.closeApp('firefox'),
  ]),
});

def('xl-to-claude', {
  title: 'Numbers from Excel to Claude', intro: 'Copy cells from Excel and ask Claude about them.',
  ...xlOpen({ cells: { A1: 'Electric', B1: '85', A2: 'Water', B2: '42', A3: 'Phone', B3: '55', A4: 'Internet', B4: '60' } }),
  steps: flat([
    { say: 'Select **A1** to **B4** and copy with [Ctrl+C].', point: () => find.cell('A1'), drag: () => [find.cell('A1'), find.cell('B4')], on: 'clip:copy', check: e => e.from === 'excel' },
    S.claude(),
    { say: 'Type **Add these up:** then [Shift+Enter], paste with [Ctrl+V], and press [Enter].', point: () => find.claudeInput(), on: 'claude:answer', check: e => e.intent === 'total' },
    S.info('Claude added them: **242**. Excel\'s AutoSum would agree!'),
    { say: 'Close Firefox and Excel (**Don\'t Save**).', point: () => find.winBtn(active()?.app || 'firefox', 'close'), until: () => !isOpen('firefox') && !isOpen('excel') },
  ]),
});

def('xl-save', {
  title: 'Saving a spreadsheet', intro: 'Save your spreadsheet like any other file.',
  steps: c => { const m = c.r.pick(['March', 'April', 'May', 'June']); return flat([
    S.openApp('excel'),
    { say: 'Type **Rent** in **A1**, press [Tab], type **1200** and press [Enter].', point: () => find.cell('A1'), until: () => /rent/i.test(xlraw('A1')) && xlv('B1') === 1200 },
    S.saveAs('excel', 'Documents', `Budget ${m}`, 'xlsx'),
    S.closeApp('excel'),
  ]); },
});

def('xl-print', {
  title: 'Printing a spreadsheet', intro: 'Spreadsheets print from **File > Print**, just like Word.',
  ...xlOpen({ cells: { A1: 'Medicine', B1: 'Time', A2: 'Vitamin D', B2: 'Morning', A3: 'Blood pressure', B3: 'Evening' } }),
  steps: [
    { say: 'Press [Ctrl+P] to go to Print.', on: 'excel:backstage', check: e => e.pane === 'print' },
    { say: 'Choose **Kitchen Printer (Color)** in the printer box.', point: () => find.sel('excel', '.bs-printer'), on: 'print:select', check: e => e.printer === 'kitchen' },
    { say: 'Click **Print**.', point: () => find.sel('excel', '.bs-printbtn'), on: 'print', check: e => e.printer === 'kitchen' },
    S.closeApp('excel', 'Printed! Close Excel (**Don\'t Save**).'),
  ],
});

/* =================== Chapter 8: Printing and scanning =================== */
def('pr-notepad', {
  title: 'Choosing a printer', intro: 'You have more than one printer. Each time you print you can choose which one.',
  setup() { open('notepad', { text: 'Shopping list\n\nMilk\nBread\nEggs\nApples' }); },
  steps: c => { const p = c.r.pick(['kitchen', 'office']); const pn = devices.printer(p).name; return [
    { say: 'Press [Ctrl+P] to print.', on: 'printdlg:open' },
    { say: `Click **${pn}** in the list of printers.`, point: () => find.q(`.pd-printer[data-id="${p}"]`), on: 'print:select', check: e => e.printer === p },
    { say: 'Click **Print**.', point: () => find.q('.pd-print'), on: 'print', check: e => e.printer === p },
    S.openDesk(),
    { say: 'Close the desk and Notepad (**Don\'t Save**).', point: () => find.q('#desk .dk-close') || find.winBtn('notepad', 'close'), until: () => !desk.open && !isOpen('notepad') },
  ]; },
});

def('pr-pdf', {
  title: 'Print to a PDF file', intro: '**Microsoft Print to PDF** doesn\'t use paper. It saves a PDF file you can email or keep.',
  setup() { open('word', { html: '<h1>Recipe: Walnut Cake</h1><p>4 eggs, 1 cup sugar, 2 cups walnuts, 1 cup flour.</p>' }); },
  steps: c => { const name = c.r.pick(['Walnut cake', 'Cake recipe']); return [
    { say: 'Press [Ctrl+P].', on: 'word:backstage', check: e => e.pane === 'print' },
    { say: 'In the printer box choose **Microsoft Print to PDF**.', point: () => find.sel('word', '.bs-printer'), on: 'print:select', check: e => e.printer === 'pdf' },
    { say: 'Click **Print**.', point: () => find.sel('word', '.bs-printbtn'), until: () => !!fileDlg() },
    { say: 'It asks where to save. Go to **Documents** on the left.', point: () => find.nav('Documents'), until: () => state.dlgFolder === fs.special.Documents.id || !!exists('Documents', name, 'pdf') },
    { say: `Type **${name}** in File name and click **Save**.`, point: () => find.dlgName(), until: () => !!exists('Documents', name, 'pdf') },
    S.closeApp('word', 'Close Word (**Don\'t Save**).'),
    { say: 'Open **File Explorer**, go to **Documents** and double-click your new PDF.', point: () => (exAt('Documents') ? find.item(name) : pointToFolder('Documents')), until: () => shown('firefox') && ffUrl().startsWith('file:') },
    { say: 'PDFs open in Firefox. Close Firefox and File Explorer.', point: () => find.winBtn(active()?.app || 'firefox', 'close'), until: () => !isOpen('firefox') && !isOpen('explorer') },
  ]; },
});

def('pr-default', {
  title: 'The default printer', intro: 'The **default** printer is the one already chosen when you print. You can change it in **Settings**.',
  steps: c => { const p = devices.defaultPrinter === 'kitchen' ? 'office' : 'kitchen'; const pn = devices.printer(p).name; return [
    S.openApp('settings'),
    { say: 'Click **Devices**.', point: () => find.text('settings', '.st-cat', 'Devices'), until: () => !!find.text('settings', 'h1', 'Printers') },
    { say: `Click **${pn}**, then click **Manage**.`, point: () => find.button('settings', 'Manage') || find.text('settings', '.st-dev', pn), on: 'settings:manage', check: e => e.printer === p },
    { say: 'Click **Set as default**.', point: () => find.button('settings', 'Set as default'), until: () => devices.defaultPrinter === p, need: [{ test: () => !devices.letWindowsManage, say: 'First go **back** (←) and untick **Let Windows manage my default printer**.', point: () => find.sel('settings', '.st-letwin') || find.sel('settings', '.st-back') }] },
    S.closeApp('settings'),
  ]; },
});

def('pr-add', {
  title: 'Adding a printer', intro: 'Got a new printer? Windows can find it for you.',
  steps: [
    S.openApp('settings'),
    { say: 'Click **Devices**.', point: () => find.text('settings', '.st-cat', 'Devices'), until: () => !!find.text('settings', 'h1', 'Printers') },
    { say: 'Click **Add a printer or scanner** and wait a moment.', point: () => find.sel('settings', '.st-add'), until: () => !!find.sel('settings', '.st-adddev') || devices.printers.some(p => p.id === 'upstairs') },
    { say: 'It found the **Upstairs Printer**. Click **Add device**.', point: () => find.sel('settings', '.st-adddev'), until: () => devices.printers.some(p => p.id === 'upstairs') },
    S.closeApp('settings', 'Added! Close Settings.'),
  ],
});

def('pr-copies', {
  title: 'More than one copy', intro: 'Need copies for the whole family? Change the **Copies** number.',
  setup() { open('word', { html: '<h1>Family Picnic</h1><p>Sunday at noon in the park. Bring a blanket!</p>' }); },
  steps: c => { const n = c.r.int(2, 4); return [
    { say: 'Press [Ctrl+P].', on: 'word:backstage', check: e => e.pane === 'print' },
    { say: `Change **Copies** to **${n}**: click the box, delete the 1 and type ${n}.`, point: () => find.sel('word', '.bs-ncopies'), until: () => +find.sel('word', '.bs-ncopies')?.value === n },
    { say: 'Choose any paper printer and click **Print**.', point: () => find.sel('word', '.bs-printbtn'), on: 'print', check: e => !e.pdf && e.copies === n },
    S.openDesk(),
    { say: 'See the copies? Close the desk and Word (**Don\'t Save**).', point: () => find.q('#desk .dk-close') || find.winBtn('word', 'close'), until: () => !desk.open && !isOpen('word') },
  ]; },
});

def('sc-first', {
  title: 'Your first scan', intro: '**Scanning** takes a picture of paper and saves it on the computer. First the paper goes on the scanner glass.',
  steps: [
    S.openDesk(),
    { say: 'Drag **Grandma\'s recipe card** onto the glass of the **Kitchen Printer**.', point: () => find.paper('recipe'), drag: () => [find.paper('recipe'), find.glass('kitchen')], until: () => desk.glass.kitchen === 'recipe' },
    S.openApp('scan', 'Now open the **Scan** app: click **Start**, then **Scan**.'),
    { say: 'Check the **Scanner** says Kitchen Printer Scanner. Click **Preview** to peek.', point: () => find.sel('scan', '.sc-preview'), on: 'scan:preview' },
    { say: 'Looks good! Click **Scan**.', point: () => find.sel('scan', '.sc-scan'), on: 'scan:done' },
    { say: 'Saved in the **Scans** folder inside Pictures. Click **View** to see it.', point: () => find.button('scan', 'View'), until: () => shown('photos') },
    { say: 'Close Photos and Scan.', point: () => find.winBtn(active()?.app || 'photos', 'close'), until: () => !isOpen('photos') && !isOpen('scan') },
  ],
  cleanup() { toggleDesk(false); },
});

def('sc-pdf', {
  title: 'Scan a bill as a PDF', intro: 'Papers like bills are best saved as **PDF** in **Documents**.',
  setup() { fs.ensureFolder('Documents\\Bills'); },
  steps: [
    S.openDesk(),
    { say: 'Drag the **Electricity bill** onto the Kitchen Printer glass.', point: () => find.paper('letter'), drag: () => [find.paper('letter'), find.glass('kitchen')], until: () => desk.glass.kitchen === 'letter' },
    S.openApp('scan', 'Open the **Scan** app from the Start menu.'),
    { say: 'Click **File type** and choose **PDF**.', point: () => find.sel('scan', '.sc-type'), on: 'scan:type', check: e => e.ext === 'pdf' },
    { say: 'Click the blue folder name under **Save file to**, and choose **Documents › Bills**. Click **Select Folder**.', point: () => (fileDlg() ? (state.dlgFolder === node('Documents\\Bills')?.id ? find.dlgBtn('Select Folder') : (state.dlgFolder === fs.special.Documents.id ? find.item('Bills') : find.nav('Documents'))) : find.sel('scan', '.sc-folder')), on: 'scan:folder', check: e => e.folder === node('Documents\\Bills')?.id },
    { say: 'Click **Scan**.', point: () => find.sel('scan', '.sc-scan'), on: 'scan:done', check: e => e.ext === 'pdf' && e.folder === node('Documents\\Bills')?.id },
    S.closeApp('scan'),
    S.goFolder('Documents\\Bills', 'Find it: open **File Explorer** and go to **Documents › Bills**.'),
    S.closeApp('explorer'),
  ],
  cleanup() { toggleDesk(false); },
});

def('sc-photo', {
  title: 'Scanning an old photo', intro: 'For photos, use the **Photo Scanner**: it makes the best pictures.',
  steps: [
    S.openDesk(),
    { say: 'Drag the **Old family photo** onto the **Photo Scanner** glass.', point: () => find.paper('oldphoto'), drag: () => [find.paper('oldphoto'), find.glass('photo')], until: () => desk.glass.photo === 'oldphoto' },
    S.openApp('scan', 'Open the **Scan** app.'),
    { say: 'Click the **Scanner** box and choose **Photo Scanner**.', point: () => find.sel('scan', '.sc-scanner'), on: 'scan:scanner', check: e => e.id === 'photo' },
    { say: 'Click **Scan**.', point: () => find.sel('scan', '.sc-scan'), on: 'scan:done', check: e => e.scanner === 'photo' },
    S.closeApp('scan'),
  ],
  cleanup() { toggleDesk(false); },
});

def('sc-rename', {
  title: 'Give your scan a good name', intro: 'Scans get names made of numbers. Let\'s rename one and move it to the right folder.',
  setup(c) { c.data.n = '20261208_101530'; fs.ensureFile('Pictures\\Scans', c.data.n, 'jpg', { art: 'drawing' }); },
  steps: c => flat([
    S.rename('Pictures\\Scans', c.data.n, 'Drawing from Luka', 'jpg'),
    { say: '**Cut** it ([Ctrl+X] or right-click > Cut).', point: () => find.item('Drawing from Luka'), on: 'files:cut' },
    S.goFolder('Pictures\\Family', 'Go to **Pictures › Family**.'),
    { say: 'Paste it here: [Ctrl+V].', point: () => emptySpot('explorer'), until: () => !!exists('Pictures\\Family', 'Drawing from Luka', 'jpg') },
    S.closeApp('explorer'),
  ]),
});

def('sc-word', {
  title: 'A scan inside a Word document', intro: 'Put a scanned picture into a letter.',
  setup() { fs.ensureFile('Pictures\\Scans', 'Recipe card', 'jpg', { art: 'recipe' }); open('word', { html: '<p>Dear Mira, here is Grandma\'s recipe:</p><p><br></p>' }); },
  steps: [
    { say: 'Click on the empty second line, then click **Insert** and **Pictures**.', point: () => find.ribbon('word', 'picture') || find.tab('word', 'insert'), until: () => !!fileDlg() || !!wordPage()?.querySelector('img') },
    { say: 'Open the **Scans** folder and double-click **Recipe card**.', point: () => find.item('Recipe card') || find.item('Scans'), until: () => !!wordPage()?.querySelector('img') },
    S.closeApp('word', 'Close Word (**Don\'t Save**).'),
  ],
});

def('ph-view', {
  title: 'Looking at photos', intro: 'The **Photos** app shows your pictures big, one at a time.',
  steps: [
    S.goFolder('Pictures\\Holidays'),
    { say: 'Double-click **Beach** to open it.', point: () => find.item('Beach'), until: () => shown('photos') },
    { say: 'Press the [→] arrow key (or click › on the right) to see the next photo.', point: () => find.sel('photos', '.ph-nav.next'), on: 'photos:nav' },
    { say: 'Click **Rotate** to turn it.', point: () => find.sel('photos', '.ph-rot'), on: 'photos:rotate' },
    { say: 'Close Photos and File Explorer.', point: () => find.winBtn(active()?.app || 'photos', 'close'), until: () => !isOpen('photos') && !isOpen('explorer') },
  ],
});

def('bg-set', {
  title: 'A new desktop picture', intro: 'Make the computer yours: put a favourite photo on the desktop.',
  steps: [
    { say: '**Right-click** an empty part of the desktop and choose **Personalize**.', point: () => find.menu('personalize') || { x: innerWidth * 0.55, y: innerHeight * 0.4, w: 30, h: 30 }, until: () => shown('settings') },
    { say: 'Click a picture under **Choose your picture**.', point: () => find.sel('settings', '.st-pic:nth-child(3)'), on: 'settings:background' },
    S.closeApp('settings', 'Lovely! Close Settings.'),
  ],
});

/* =================== Treasure hunts =================== */
const TREASURES = [['Treasure map', 'txt', 'You found the treasure! 💎'], ['Golden ticket', 'txt', 'You found the golden ticket! 🎫'], ['Secret recipe', 'txt', 'Grandma\'s secret: a pinch of cinnamon! 🍰']];
def('hunt-nested', {
  kind: 'hunt', title: 'Treasure hunt: deep in the folders', intro: 'Something is hidden in folders inside folders. Follow the clues!',
  setup(c) {
    const [name, ext, msg] = c.r.pick(TREASURES);
    const path = c.r.pick(['Documents\\Old stuff\\Boxes\\Attic', 'Pictures\\Holidays\\2015\\Summer', 'Documents\\Letters\\Old\\Drawer']);
    fs.ensureFile(path, name, ext, msg);
    Object.assign(c.data, { name, path });
  },
  steps: c => {
    const parts = c.data.path.split('\\');
    return [
      ...parts.map((p, i) => ({ say: i === 0 ? `Clue ${i + 1}: open File Explorer and go to **${p}**.` : `Clue ${i + 1}: go into the **${p}** folder.`, point: () => pointToFolder(parts.slice(0, i + 1).join('\\')), until: () => exAt(parts.slice(0, i + 1).join('\\')) || shown('notepad') })),
      { say: `You're there! Double-click **${c.data.name}**.`, point: () => find.item(c.data.name), until: () => shown('notepad') && has(npText(), 'found') },
      S.closeApp('notepad'), S.closeApp('explorer'),
    ];
  },
});

def('hunt-bin', {
  kind: 'hunt', title: 'Rescue mission: the Recycle Bin', intro: 'Oh no, someone threw away the family photo! Rescue it from the Recycle Bin.',
  setup(c) { const n = fs.ensureFile('Pictures\\Family', 'Wedding day', 'jpg', { art: 'oldphoto' }); fs.remove(n); c.data.id = n.id; },
  steps: c => [
    { say: 'Open the **Recycle Bin** (double-click it on the desktop).', point: () => find.sysIcon('bin'), until: () => topWin('explorer')?.state.cur === 'bin' || fs.get(c.data.id)?.parent !== 'BIN' },
    { say: 'Find **Wedding day**, right-click it and choose **Restore**.', point: () => find.menu('restore') || find.item('Wedding day'), until: () => fs.get(c.data.id)?.parent !== 'BIN' },
    { say: 'Where did it go back to? Check **Pictures › Family**.', point: () => pointToFolder('Pictures\\Family'), until: () => exAt('Pictures\\Family') },
    S.closeApp('explorer', 'Rescued! Close File Explorer.'),
  ],
});

def('hunt-search', {
  kind: 'hunt', title: 'Treasure hunt: use search', intro: 'This treasure is hidden so deep, the best way is to **search** for it.',
  setup(c) { const w = c.r.pick(['diamond', 'pearl', 'ruby', 'emerald']); c.data.w = w; fs.ensureFile(`Documents\\Archive\\${2010 + c.r.int(0, 9)}\\Misc\\Box ${c.r.int(1, 9)}`, `The ${w}`, 'txt', `You found the ${w}! 💎`); },
  steps: c => [
    { say: `Search for **${c.data.w}**: use the search box on the taskbar, or the Search box in File Explorer.`, point: () => find.search(), until: () => shown('notepad') && has(npText(), c.data.w) },
    S.closeApp('notepad'),
  ],
});

def('hunt-downloads', {
  kind: 'hunt', title: 'Tidy up the Downloads', intro: 'Downloads gets messy! Put each file where it belongs.',
  setup() { fs.ensureFile('Downloads', 'Sunset at the lake', 'jpg', { art: 'lake' }); fs.ensureFile('Downloads', 'Party invitation', 'docx', { html: '<h1>Party!</h1>' }); },
  mode: 'goals', goalsSay: 'Move each file to the right place. Use Cut and Paste, or drag them.',
  steps: [
    { goal: 'Move **Sunset at the lake** into **Pictures**', point: () => pointToFolder('Downloads'), until: () => !!exists('Pictures', 'Sunset at the lake', 'jpg') },
    { goal: 'Move **Party invitation** into **Documents**', point: () => pointToFolder('Downloads'), until: () => !!exists('Documents', 'Party invitation', 'docx') },
  ],
});

/* =================== Story missions =================== */
def('m-morning', {
  kind: 'mission', title: 'Story: A calm morning', intro: 'Good morning! Let\'s get a few things done on the computer before tea.',
  steps: c => { const a = c.r.int(12, 40), b = c.r.int(12, 40); return [
    { goal: 'Open **Notepad** and type **Good morning!**', point: () => (shown('notepad') ? topWin('notepad').textarea : pointOpenApp('notepad')), until: () => has(npText(), 'good morning') },
    { goal: `Use the **Calculator** to add **${a} + ${b}**`, point: () => (shown('calculator') ? find.button('calculator', '=') : pointOpenApp('calculator')), on: 'calc:equals', check: e => e.result === a + b },
    { goal: 'Look at the **Desk**', point: () => find.desk(), on: 'desk:open' },
    { goal: 'Close **all** the windows when you are done', point: () => find.winBtn(active()?.app, 'close'), until: c2 => c2.data.opened >= 2 && !windows.some(w => !w.closed && !w.isDialog) },
  ]; },
  mode: 'goals',
  setup(c) { c.data.opened = 0; c.data.off = bus.on('app:open', () => { c.data.opened++; }); },
  cleanup(c) { c.data.off?.(); },
});

def('m-album', {
  kind: 'mission', title: 'Story: The family album', intro: 'Your daughter sent photos. Let\'s organise them into an album.',
  setup(c) { c.data.y = c.r.int(2020, 2026); ['Baby Luka', 'Luka at the zoo', 'Luka birthday'].forEach((n, i) => fs.ensureFile('Downloads', n, 'jpg', { art: ['family', 'dog', 'birthday'][i] })); const t = fs.ensureFile('Pictures', 'Old album cover', 'jpg', { art: 'flowers' }); fs.remove(t); c.data.cover = t.id; },
  mode: 'goals', goalsSay: 'Do these in any order. I\'m here if you need help: press **Show me**.',
  steps: c => [
    { goal: `Make a folder **Luka ${c.data.y}** in **Pictures**`, point: () => pointToFolder('Pictures'), until: () => !!exists('Pictures', `Luka ${c.data.y}`, 'folder') },
    { goal: `Move the three **Luka** photos from Downloads into it`, point: () => pointToFolder('Downloads'), until: () => ['Baby Luka', 'Luka at the zoo', 'Luka birthday'].every(n => exists(`Pictures\\Luka ${c.data.y}`, n, 'jpg')) },
    { goal: 'Rescue **Old album cover** from the Recycle Bin', point: () => find.sysIcon('bin'), until: () => fs.get(c.data.cover)?.parent !== 'BIN' },
  ],
});

def('m-recipes', {
  kind: 'mission', title: 'Story: The recipe box', intro: 'Your recipes are all over the place. Let\'s make a tidy recipe box.',
  setup() { fs.ensureFile('Desktop', 'Apple strudel', 'txt', 'Apple strudel: apples, pastry, cinnamon, sugar.'); fs.ensureFile('Downloads', 'Plum dumplings', 'txt', 'Plum dumplings: potatoes, flour, plums, butter, breadcrumbs.'); },
  mode: 'goals', goalsSay: 'Do these in any order.',
  steps: [
    { goal: 'Make a folder **Desserts** inside **Documents › Recipes**', point: () => pointToFolder('Documents\\Recipes'), until: () => !!exists('Documents\\Recipes', 'Desserts', 'folder') },
    { goal: 'Move **Apple strudel** (on the Desktop) into **Desserts**', point: () => find.icon('Apple strudel') || pointToFolder('Desktop'), until: () => !!exists('Documents\\Recipes\\Desserts', 'Apple strudel', 'txt') },
    { goal: 'Move **Plum dumplings** (in Downloads) into **Desserts**', point: () => pointToFolder('Downloads'), until: () => !!exists('Documents\\Recipes\\Desserts', 'Plum dumplings', 'txt') },
    { goal: 'Add **walnuts** to the end of Apple strudel and save it', point: () => pointToFolder('Documents\\Recipes\\Desserts'), until: () => has(fs.byPath('Documents\\Recipes\\Desserts\\Apple strudel')?.content || '', 'walnut') },
  ],
});

def('m-weekend', {
  kind: 'mission', title: 'Story: Planning the weekend', intro: 'You want to go to the market on Saturday. Let\'s get ready using the internet.',
  mode: 'goals', goalsSay: 'Use Firefox to do these, in any order.',
  steps: [
    { goal: 'Check the weather for **Calgary** on weathernow.ca', point: () => (shown('firefox') ? find.ffAddr() : pointOpenApp('firefox')), until: () => ffUrl().startsWith('weathernow.ca') },
    { goal: 'Download the **Bus Schedule** from cityforms.ca', point: () => (shown('firefox') ? find.ffAddr() : pointOpenApp('firefox')), until: () => !!exists('Downloads', 'Bus Schedule - Route 3', 'pdf') },
    { goal: 'Read the **farmers market** story on dailynews.ca', point: () => (shown('firefox') ? find.ffAddr() : pointOpenApp('firefox')), until: () => ffUrl() === 'dailynews.ca/article/market' },
    { goal: 'Save a **flowers** picture from freephotos.com into **Pictures**', point: () => (shown('firefox') ? find.ffAddr() : pointOpenApp('firefox')), until: () => fs.children(fs.special.Pictures).some(n => n.content?.art === 'flowers') },
  ],
});

def('m-trip', {
  kind: 'mission', title: 'Story: Dreaming of a trip', intro: 'Let\'s ask Claude to plan a little trip and keep the plan in a note.',
  setup(c) { c.data.place = c.r.pick(['Banff', 'Croatia', 'Paris']); },
  mode: 'goals', goalsSay: 'Do these in order or any order you like.',
  steps: c => [
    { goal: `Ask Claude: **Plan a trip to ${c.data.place}**`, point: () => (ffSite() === 'claude.ai' ? find.claudeInput() : shown('firefox') ? find.text('firefox', '.ff-bm', 'Claude') : pointOpenApp('firefox')), on: 'claude:answer', check: e => e.intent === 'trip' },
    { goal: 'Copy the answer and paste it into **Notepad**', point: () => (shown('notepad') ? topWin('notepad').textarea : find.claudeCopy() || pointOpenApp('notepad')), on: 'clip:paste', check: e => e.to === 'notepad' && e.src === 'claude' },
    { goal: `Save the note as **${c.data.place} trip** in a new folder **Documents › Travel**`, point: () => (fileDlg() ? pointToFolder('Documents') : topWin('notepad')?.textarea), until: () => !!exists('Documents\\Travel', `${c.data.place} trip`, 'txt') },
  ],
});

def('m-invitation', {
  kind: 'mission', title: 'Story: The birthday invitation', intro: 'Your grandson turns 7! Make a pretty invitation in Word and print it.',
  mode: 'goals', goalsSay: 'Make the invitation. Do the steps in any order.',
  steps: [
    { goal: 'In **Word**, type **Luka is 7!** on the first line', point: () => (shown('word') ? wordPage() : pointOpenApp('word')), until: () => has(wordText(), 'Luka is 7') },
    { goal: 'Make that line a **Title** and **center** it', point: () => find.sel('word', '.style-btn[data-style="Title"]'), until: () => { const h1 = wordPage()?.querySelector('h1'); return h1 && has(h1.innerText, 'Luka') && wStyle('Luka')?.align === 'center'; } },
    { goal: 'Add a **picture** (Insert › Pictures)', point: () => find.tab('word', 'insert'), until: () => !!wordPage()?.querySelector('img') },
    { goal: 'Save it as **Invitation** in **Documents**', point: () => find.sel('word', '.of-qat [data-cmd="save"]'), until: () => !!exists('Documents', 'Invitation', 'docx') },
    { goal: 'Print it on the **Kitchen Printer (Color)**', point: () => find.sel('word', '.of-file'), on: 'print', check: e => e.printer === 'kitchen' && e.app === 'word' },
  ],
});

def('m-budget', {
  kind: 'mission', title: 'Story: The household budget', intro: 'Let\'s see where the money goes each month, with help from Claude and Excel.',
  mode: 'goals', goalsSay: 'Work through these in any order.',
  steps: [
    { goal: 'Ask Claude for a **monthly budget**', point: () => (ffSite() === 'claude.ai' ? find.claudeInput() : shown('firefox') ? find.text('firefox', '.ff-bm', 'Claude') : pointOpenApp('firefox')), on: 'claude:answer', check: e => e.intent === 'budget' },
    { goal: 'Copy the table into **Excel** (cell A1)', point: () => (shown('excel') ? find.cell('A1') : find.claudeCopy() || pointOpenApp('excel')), until: () => /category/i.test(xlraw('A1')) },
    { goal: 'Add a **total** under the amounts with **AutoSum**', point: () => find.ribbon('excel', 'autosum'), until: () => [9, 10, 11].some(r => xlv('B' + r) === 2210) },
    { goal: 'Save it as **Budget** in **Documents**', point: () => find.sel('excel', '.of-qat [data-cmd="save"]'), until: () => !!exists('Documents', 'Budget', 'xlsx') },
  ],
});

def('m-recipe-binder', {
  kind: 'mission', title: 'Story: Grandma\'s recipe card', intro: 'Grandma\'s handwritten recipe card is getting old. Let\'s keep it safe on the computer.',
  mode: 'goals', goalsSay: 'Do these in any order.',
  steps: [
    { goal: 'Put the **recipe card** on the Kitchen Printer glass (Desk)', point: () => (desk.open ? find.paper('recipe') : find.desk()), drag: () => (desk.open ? [find.paper('recipe'), find.glass('kitchen')] : null), until: () => desk.glass.kitchen === 'recipe' },
    { goal: 'Scan it as a **PDF** into **Documents › Recipes**', point: () => (shown('scan') ? find.sel('scan', '.sc-type') : pointOpenApp('scan')), on: 'scan:done', check: e => e.ext === 'pdf' && e.folder === node('Documents\\Recipes')?.id },
    { goal: 'Print the scan on any **paper** printer', point: () => pointToFolder('Documents\\Recipes'), on: 'print', check: e => !e.pdf },
  ],
  cleanup() { toggleDesk(false); },
});

def('m-doctor', {
  kind: 'mission', title: 'Story: A visit to the new doctor', intro: 'You have a new family doctor. Let\'s get the paperwork ready.',
  setup() { fs.ensureFolder('Documents\\Health'); },
  mode: 'goals', goalsSay: 'You know how to do all of these. Any order!',
  steps: [
    { goal: 'Download the **New Patient Form** from cityforms.ca', point: () => (shown('firefox') ? find.ffAddr() : pointOpenApp('firefox')), until: () => !!exists('Downloads', 'New Patient Form', 'pdf') || !!exists('Documents\\Health', 'New Patient Form', 'pdf') },
    { goal: 'Move it into **Documents › Health**', point: () => pointToFolder('Downloads'), until: () => !!exists('Documents\\Health', 'New Patient Form', 'pdf') },
    { goal: 'Print **1 copy** on a paper printer', point: () => pointToFolder('Documents\\Health'), on: 'print', check: e => !e.pdf },
    { goal: 'Ask Claude to **write a letter to the doctor** and put it in **Word**', point: () => pointOpenApp('firefox'), on: 'clip:paste', check: e => e.to === 'word' && e.src === 'claude' },
    { goal: 'Save the letter as **Doctor letter** in **Documents › Health**', point: () => find.sel('word', '.of-qat [data-cmd="save"]') || pointOpenApp('word'), until: () => !!exists('Documents\\Health', 'Doctor letter', 'docx') },
  ],
});

def('m-final', {
  kind: 'mission', title: 'The Final Challenge', intro: 'This is it: everything you learned in 180 days. Take your time. You can do this!',
  setup() { fs.ensureFile('Downloads', 'Garden photo', 'jpg', { art: 'garden' }); const n = fs.ensureFile('Documents', 'Important note', 'txt', 'Call Ana on Friday.'); fs.remove(n); },
  mode: 'goals', goalsSay: 'Complete every challenge, in any order. Use **Show me** if you get stuck.',
  steps: [
    { goal: 'Make a folder **My Expert Work** in Documents', point: () => pointToFolder('Documents'), until: () => !!exists('Documents', 'My Expert Work', 'folder') },
    { goal: 'Rescue **Important note** from the Recycle Bin', point: () => find.sysIcon('bin'), until: () => !!exists('Documents', 'Important note', 'txt') },
    { goal: 'Move **Garden photo** from Downloads to Pictures', point: () => pointToFolder('Downloads'), until: () => !!exists('Pictures', 'Garden photo', 'jpg') },
    { goal: 'Ask Claude for a **recipe**, paste it into **Word**, save as **Expert recipe** in My Expert Work', point: () => pointOpenApp('firefox'), until: () => !!exists('Documents\\My Expert Work', 'Expert recipe', 'docx') },
    { goal: 'Make a spreadsheet with a **total** using AutoSum, save as **Expert budget** in My Expert Work', point: () => pointOpenApp('excel'), until: () => { const n = exists('Documents\\My Expert Work', 'Expert budget', 'xlsx'); return !!n && Object.values(n.content?.cells || {}).some(v => /^=SUM/i.test(v)); } },
    { goal: 'Scan **Grandchild\'s drawing** into **Pictures**', point: () => find.desk(), on: 'scan:done', check: e => e.paper === 'drawing' && fs.isInside(fs.get(e.folder) || fs.root, fs.special.Pictures) },
    { goal: 'Print anything on the **Upstairs Printer** (add it first in Settings!)', point: () => pointOpenApp('settings'), on: 'print', check: e => e.printer === 'upstairs' },
  ],
  cleanup() { toggleDesk(false); },
});
