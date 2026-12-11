// Windows Settings: Printers & scanners (default printer, add a printer, test page),
// Background, and Display (text size).
import { bus, devices, settings } from '../os/core.js';
import { registerApp } from '../os/wm.js';
import { fileDialog, msgBox } from '../os/ui.js';
import { doPrint } from './docflow.js';
import { ICONS, art, PHOTO_ARTS } from '../icons.js';
import { esc } from '../util.js';

export const TEXT_SIZES = [100, 125, 150, 175];
export function applyTextSize(size) {
  settings.textSize = size;
  const s = size / 100, root = document.documentElement.style;
  root.setProperty('--scale', s);
  root.setProperty('--icon-w', Math.round(80 * s) + 'px');
  root.setProperty('--icon-h', Math.round(88 * s) + 'px');
  import('../os/shell.js').then(m => m.renderIcons());
  bus.emit('settings:textsize', { size });
}

// "Let Windows manage my default printer": the last printer used becomes the default.
bus.on('print', e => {
  if (devices.letWindowsManage && e.printer && devices.defaultPrinter !== e.printer) {
    devices.defaultPrinter = e.printer;
    bus.emit('settings:default', { printer: e.printer, auto: true });
  }
});

const CATS = [
  { id: 'system', label: 'System', desc: 'Display, text size', icon: '🖥', pages: [['display', 'Display'], ['about', 'About']] },
  { id: 'devices', label: 'Devices', desc: 'Printers, scanners, mouse', icon: '🖨', pages: [['printers', 'Printers & scanners'], ['mouse', 'Mouse']] },
  { id: 'personalization', label: 'Personalization', desc: 'Background, colors', icon: '🎨', pages: [['personalize', 'Background']] },
  { id: 'time', label: 'Time & Language', desc: 'Date, region', icon: '🕒', pages: [['time', 'Date & time']] },
  { id: 'ease', label: 'Ease of Access', desc: 'Make text bigger', icon: '♿', pages: [['ease', 'Display']] },
];
const catOf = page => CATS.find(c => c.pages.some(p => p[0] === page));
const COLORS = ['#0063b1', '#2d7d9a', '#038387', '#486860', '#107c10', '#7e735f', '#c30052', '#881798', '#744da9', '#ca5010', '#4c4a48', '#000000'];

registerApp('settings', {
  title: 'Settings', icon: 'settings', width: 980, height: 640, titleClass: 'settingsapp', keywords: 'settings control panel printers background display', single: true,
  reopen(win, opts) { if (opts.page) win.settingsGo(opts.page); },
  create(win, opts) {
    win.el.dataset.app = 'settings';
    let page = opts.page || 'home';
    let selDev = null, manage = null, searching = 0;
    const hist = [];

    function go(p, push = true) {
      if (push && p !== page) hist.push(page);
      page = p; selDev = null; manage = null; searching = 0;
      render();
      bus.emit('settings:page', { page: p });
    }
    win.settingsGo = go;

    function render() {
      if (page === 'home') {
        win.body.innerHTML = `<div class="st-home"><h1>Windows Settings</h1>
          <div class="st-search"><input placeholder="Find a setting" spellcheck="false"></div>
          <div class="st-grid">${CATS.map(c => `<div class="st-cat" data-page="${c.pages[0][0]}"><span class="st-cicon">${c.icon}</span><div><b>${c.label}</b><small>${c.desc}</small></div></div>`).join('')}</div></div>`;
        win.body.querySelectorAll('.st-cat').forEach(el => (el.onclick = () => go(el.dataset.page)));
        const s = win.body.querySelector('.st-search input');
        s.addEventListener('keydown', e => {
          if (e.key !== 'Enter') return;
          const q = s.value.toLowerCase();
          const hit = /print|scan/.test(q) ? 'printers' : /background|wallpaper|picture/.test(q) ? 'personalize' : /text|display|size|big/.test(q) ? 'display' : /mouse/.test(q) ? 'mouse' : /time|date/.test(q) ? 'time' : null;
          if (hit) go(hit);
        });
        return;
      }
      const cat = catOf(page);
      win.body.innerHTML = `<div class="st-wrap"><nav class="st-nav">
          <button class="st-back" title="Back">←</button>
          <div class="st-homelink">${ICONS.settings}<span>Home</span></div>
          <div class="st-navh">${cat.label}</div>
          ${cat.pages.map(([id, label]) => `<div class="st-navitem ${id === page ? 'sel' : ''}" data-page="${id}">${label}</div>`).join('')}
        </nav><main class="st-main">${PAGES[page]()}</main></div>`;
      win.body.querySelector('.st-back').onclick = () => { if (manage) { manage = null; render(); return; } const p = hist.pop(); if (p) go(p, false); };
      win.body.querySelector('.st-homelink').onclick = () => go('home');
      win.body.querySelectorAll('.st-navitem').forEach(el => (el.onclick = () => go(el.dataset.page)));
      WIRE[page]?.(win.body.querySelector('.st-main'));
    }

    /* ---------------- Pages ---------------- */
    const PAGES = {
      display: () => `<h1>Display</h1><h3>Scale and layout</h3><label>Change the size of text, apps, and other items</label>
        <div class="st-choices">${TEXT_SIZES.map(s => `<button class="st-choice ${settings.textSize === s ? 'sel' : ''}" data-size="${s}">${s}%${s === 125 ? ' (Recommended)' : ''}</button>`).join('')}</div>
        <p class="st-note">Bigger text is easier to read. You can change this any time.</p>`,
      ease: () => PAGES.display(),
      about: () => `<h1>About</h1><h3>Device specifications</h3><table class="st-table"><tr><td>Device name</td><td>HOME-PC</td></tr><tr><td>Processor</td><td>Practice Processor 3.0 GHz</td></tr><tr><td>Installed RAM</td><td>8.00 GB</td></tr></table>
        <h3>Windows specifications</h3><table class="st-table"><tr><td>Edition</td><td>Windows 10 Home</td></tr><tr><td>Version</td><td>22H2 (PC Academy)</td></tr></table>`,
      mouse: () => `<h1>Mouse</h1><label>Select your primary button</label><div class="st-choices"><button class="st-choice sel">Left</button><button class="st-choice" disabled>Right</button></div>
        <p class="st-note">The left button selects and opens. The right button shows a menu of options.</p>`,
      time: () => `<h1>Date & time</h1><h3>Current date and time</h3><p class="st-big">${new Date().toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
        <label class="st-toggle"><input type="checkbox" checked disabled> Set time automatically</label>`,
      personalize: () => {
        const cur = settings.wallpaper;
        const solid = cur.startsWith('color:');
        return `<h1>Background</h1><div class="st-preview">${solid ? `<div style="background:${cur.slice(6)};width:100%;height:100%"></div>` : cur === 'blue' || cur === 'dark' ? `<div class="wall-${cur}" style="width:100%;height:100%"></div>` : art(cur, 320, 200, true)}</div>
          <label>Background</label><div class="st-choices"><button class="st-choice st-bgkind ${solid ? '' : 'sel'}" data-kind="picture">Picture</button><button class="st-choice st-bgkind ${solid ? 'sel' : ''}" data-kind="solid">Solid color</button></div>
          ${solid ? `<label>Choose your background color</label><div class="st-colors">${COLORS.map(c => `<button class="st-color ${cur === 'color:' + c ? 'sel' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div>`
            : `<label>Choose your picture</label><div class="st-pics"><button class="st-pic ${cur === 'blue' ? 'sel' : ''}" data-art="blue"><div class="wall-blue"></div></button>${PHOTO_ARTS.slice(0, 7).map(a => `<button class="st-pic ${cur === a ? 'sel' : ''}" data-art="${a}">${art(a, 96, 60, true)}</button>`).join('')}</div>
               <button class="btn st-browse">Browse</button>`}`;
      },
      printers: () => {
        if (manage) {
          const p = devices.printer(manage);
          const isDef = devices.defaultPrinter === p.id;
          return `<h1>${esc(p.name)}</h1><h3>Manage your device</h3><p>Printer status: <b>Idle</b>${isDef ? ' · <b>Default</b>' : ''}</p>
            <div class="st-btnrow"><button class="btn st-setdef" ${isDef || devices.letWindowsManage ? 'disabled' : ''}>Set as default</button><button class="btn st-test">Print a test page</button></div>
            ${devices.letWindowsManage ? '<p class="st-note">You can\'t choose a default printer while "Let Windows manage my default printer" is turned on.</p>' : ''}`;
        }
        const list = [...devices.printers.map(p => ({ ...p, kind: 'printer' })), ...devices.scanners.filter(s => s.id === 'photo').map(s => ({ ...s, icon: 'scan', kind: 'scanner' }))];
        const hasUp = devices.printers.some(p => p.id === 'upstairs');
        return `<h1>Printers & scanners</h1><h3>Add printers & scanners</h3>
          <button class="st-add">＋ Add a printer or scanner</button>
          <div class="st-found">${searching === 1 ? '<div class="st-searching"><span class="spin small"></span> Searching for printers and scanners…</div>'
            : searching === 2 ? (hasUp ? '<div class="st-none">No new printers found.</div>' : `<div class="st-dev found">${ICONS.printer}<div><b>Upstairs Printer</b><small>Found on your network</small></div><button class="btn st-adddev">Add device</button></div>`)
            : searching === 3 ? '<div class="st-searching"><span class="spin small"></span> Connecting to Upstairs Printer…</div>' : ''}</div>
          <h3>Printers & scanners</h3>
          <div class="st-devlist">${list.map(d => `<div class="st-dev ${selDev === d.id + d.kind ? 'sel' : ''}" data-id="${d.id}" data-kind="${d.kind}">${ICONS[d.icon] || ICONS.printer}<div><b>${esc(d.name)}</b><small>${d.kind === 'printer' && devices.defaultPrinter === d.id ? 'Default' : d.kind === 'scanner' ? 'Scanner' : ''}</small></div>
            ${selDev === d.id + d.kind ? `<div class="st-devbtns">${d.kind === 'printer' ? `<button class="btn st-manage">Manage</button>` : ''}${d.id === 'upstairs' ? '<button class="btn st-remove">Remove device</button>' : ''}</div>` : ''}</div>`).join('')}</div>
          <label class="st-toggle"><input type="checkbox" class="st-letwin" ${devices.letWindowsManage ? 'checked' : ''}> Let Windows manage my default printer</label>
          <p class="st-note">When this is on, the default printer becomes the one you used most recently.</p>`;
      },
    };

    const WIRE = {
      display: m => m.querySelectorAll('.st-choice').forEach(b => (b.onclick = () => { applyTextSize(+b.dataset.size); render(); })),
      ease: m => WIRE.display(m),
      personalize: m => {
        m.querySelectorAll('.st-bgkind').forEach(b => (b.onclick = async () => {
          const { setWallpaper } = await import('../os/shell.js');
          if (b.dataset.kind === 'solid' && !settings.wallpaper.startsWith('color:')) setWallpaper('color:' + COLORS[0]);
          if (b.dataset.kind === 'picture' && settings.wallpaper.startsWith('color:')) setWallpaper('blue');
          render();
        }));
        m.querySelectorAll('.st-pic').forEach(b => (b.onclick = async () => { const { setWallpaper } = await import('../os/shell.js'); setWallpaper(b.dataset.art); render(); bus.emit('settings:background', { art: b.dataset.art }); }));
        m.querySelectorAll('.st-color').forEach(b => (b.onclick = async () => { const { setWallpaper } = await import('../os/shell.js'); setWallpaper('color:' + b.dataset.c); render(); bus.emit('settings:background', { color: b.dataset.c }); }));
        const br = m.querySelector('.st-browse');
        if (br) br.onclick = async () => {
          const { fs } = await import('../os/core.js');
          const r = await fileDialog(win, { mode: 'open', title: 'Open', types: [{ label: 'Image Files', ext: ['jpg', 'png'] }], start: fs.special.Pictures });
          if (!r || !r.node.content?.art) return;
          const { setWallpaper } = await import('../os/shell.js');
          setWallpaper(r.node.content.art);
          render();
          bus.emit('settings:background', { art: r.node.content.art, node: r.node.id });
        };
      },
      printers: m => {
        if (manage) {
          m.querySelector('.st-setdef')?.addEventListener('click', () => { devices.defaultPrinter = manage; bus.emit('settings:default', { printer: manage }); render(); });
          m.querySelector('.st-test').onclick = () => doPrint(win, { app: 'settings', title: 'Test Page', printerId: manage, pageHtml: `<h1>Windows printer test page</h1><p>Congratulations!</p><p>If you can read this, your printer <b>${esc(devices.printer(manage).name)}</b> is working.</p>` });
          return;
        }
        m.querySelector('.st-add').onclick = () => {
          if (searching === 1) return;
          searching = 1; render(); bus.emit('settings:search', {});
          setTimeout(() => { if (searching === 1 && page === 'printers') { searching = 2; render(); } }, 2200);
        };
        m.querySelector('.st-adddev')?.addEventListener('click', () => {
          searching = 3; render();
          setTimeout(() => {
            if (!devices.printers.some(p => p.id === 'upstairs')) devices.printers.push({ ...devices.extraPrinter });
            searching = 0; render();
            bus.emit('settings:printers', { added: 'upstairs' });
          }, 1400);
        });
        m.querySelectorAll('.st-dev[data-id]').forEach(el => el.addEventListener('click', e => {
          if (e.target.closest('button')) return;
          selDev = el.dataset.id + el.dataset.kind; render();
          bus.emit('settings:device', { id: el.dataset.id });
        }));
        m.querySelector('.st-manage')?.addEventListener('click', () => { manage = selDev.replace(/printer$/, ''); render(); bus.emit('settings:manage', { printer: manage }); });
        m.querySelector('.st-remove')?.addEventListener('click', async () => {
          const a = await msgBox(win, { title: 'Remove device', text: 'Are you sure you want to remove this device?', icon: 'question', buttons: ['Yes', 'No'] });
          if (a !== 'Yes') return;
          devices.printers = devices.printers.filter(p => p.id !== 'upstairs');
          if (devices.defaultPrinter === 'upstairs') devices.defaultPrinter = 'office';
          selDev = null; render();
          bus.emit('settings:printers', { removed: 'upstairs' });
        });
        m.querySelector('.st-letwin').onchange = e => { devices.letWindowsManage = e.target.checked; bus.emit('settings:letwindows', { on: e.target.checked }); render(); };
      },
    };

    win.onKeyDown = e => {
      if (e.key === 'Backspace' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) { win.body.querySelector('.st-back')?.click(); return true; }
      return false;
    };
    render();
  },
});
