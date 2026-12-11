// Windows Scan: choose a scanner, a file type and a folder, preview, then scan what is on the glass.
import { bus, fs, devices } from '../os/core.js';
import { registerApp } from '../os/wm.js';
import { showMenu, msgBox, fileDialog } from '../os/ui.js';
import { openNode } from '../os/files.js';
import { desk, toggleDesk, PAPERS } from '../os/desk.js';
import { art, artDataUrl } from '../icons.js';
import { esc } from '../util.js';

const TYPES = [{ ext: 'jpg', label: 'JPEG' }, { ext: 'png', label: 'PNG' }, { ext: 'pdf', label: 'PDF' }];
export const scanSettings = { scanner: 'kitchen', ext: 'jpg', folderId: null };
export function resetScan() { scanSettings.scanner = 'kitchen'; scanSettings.ext = 'jpg'; scanSettings.folderId = null; }

const scanName = () => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

registerApp('scan', {
  title: 'Scan', icon: 'scan', width: 900, height: 600, titleClass: 'scanapp', keywords: 'scan scanner windows scan', single: true,
  create(win) {
    win.el.dataset.app = 'scan';
    const folder = () => {
      const f = scanSettings.folderId && fs.get(scanSettings.folderId);
      return f && f.parent !== 'BIN' ? f : fs.ensureFolder('Pictures\\Scans');
    };
    win.body.innerHTML = `
      <div class="sc-left">
        <h2>Scan</h2>
        <label>Scanner</label><button class="sc-dd sc-scanner"></button>
        <label>Source</label><button class="sc-dd" disabled><span>Flatbed</span></button>
        <label>File type</label><button class="sc-dd sc-type"></button>
        <label>Save file to</label><button class="sc-link sc-folder"></button>
        <div class="sc-btns"><button class="btn sc-preview">Preview</button><button class="btn default sc-scan">Scan</button></div>
        <div class="sc-hint">Tip: open your <a class="sc-desk">Desk</a> to put a paper on the scanner.</div>
      </div>
      <div class="sc-right"><div class="sc-area"><div class="sc-msg">Click <b>Preview</b> to see what is on the scanner glass.</div></div><div class="sc-toast hidden"></div></div>`;
    const $ = s => win.body.querySelector(s);
    const scannerName = () => devices.scanners.find(s => s.id === scanSettings.scanner)?.name || '';
    const render = () => {
      $('.sc-scanner').innerHTML = `<span>${esc(scannerName())}</span><i>▾</i>`;
      $('.sc-type').innerHTML = `<span>${TYPES.find(t => t.ext === scanSettings.ext).label}</span><i>▾</i>`;
      $('.sc-folder').textContent = folder().name;
      $('.sc-folder').title = fs.path(folder());
    };
    const dd = (btn, items, kind) => {
      const r = btn.getBoundingClientRect();
      showMenu(r.left, r.bottom, items, { kind, minWidth: r.width });
    };
    $('.sc-scanner').onclick = () => dd($('.sc-scanner'), devices.scanners.map(s => ({ id: s.id, label: s.name, checked: s.id === scanSettings.scanner, action: () => { scanSettings.scanner = s.id; render(); clearArea(); bus.emit('scan:scanner', { id: s.id }); } })), 'scanner-list');
    $('.sc-type').onclick = () => dd($('.sc-type'), TYPES.map(t => ({ id: t.ext, label: t.label, checked: t.ext === scanSettings.ext, action: () => { scanSettings.ext = t.ext; render(); bus.emit('scan:type', { ext: t.ext }); } })), 'scan-type');
    $('.sc-folder').onclick = async () => {
      const r = await fileDialog(win, { mode: 'folder', title: 'Select Folder', start: folder() });
      if (!r) return;
      scanSettings.folderId = r.folder.id;
      render();
      bus.emit('scan:folder', { folder: r.folder.id });
    };
    $('.sc-desk').onclick = () => toggleDesk(true);

    const clearArea = () => { $('.sc-area').innerHTML = '<div class="sc-msg">Click <b>Preview</b> to see what is on the scanner glass.</div>'; };
    const onGlass = () => desk.glass[scanSettings.scanner];
    async function emptyGlass() {
      const other = Object.entries(desk.glass).find(([k, v]) => v && k !== scanSettings.scanner);
      bus.emit('scan:empty', { scanner: scanSettings.scanner });
      if (other) {
        const name = devices.scanners.find(s => s.id === other[0]).name;
        await msgBox(win, { title: 'Scan', icon: 'info', text: `The glass of ${scannerName()} is empty.\n\nYour paper is on the ${name}. Choose that scanner from the Scanner list, or move the paper.` });
      } else {
        const a = await msgBox(win, { title: 'Scan', icon: 'info', text: `The glass of ${scannerName()} is empty.\n\nOpen your Desk and put a paper on the scanner glass first.`, buttons: ['Open Desk', 'OK'] });
        if (a === 'Open Desk') toggleDesk(true);
      }
    }
    let working = false;
    $('.sc-preview').onclick = async () => {
      if (working) return;
      const p = onGlass();
      if (!p) return emptyGlass();
      working = true;
      $('.sc-area').innerHTML = '<div class="sc-scanning"><div class="sc-bar"></div><div class="sc-msg">Previewing…</div></div>';
      await new Promise(r => setTimeout(r, 1000));
      working = false;
      $('.sc-area').innerHTML = `<div class="sc-prev">${art(p, 480, 360)}</div>`;
      bus.emit('scan:preview', { scanner: scanSettings.scanner, paper: p });
    };
    $('.sc-scan').onclick = async () => {
      if (working) return;
      const p = onGlass();
      if (!p) return emptyGlass();
      working = true;
      bus.emit('scan:start', { scanner: scanSettings.scanner, paper: p, ext: scanSettings.ext });
      $('.sc-area').innerHTML = `<div class="sc-scanning"><div class="sc-bar"></div><div class="sc-msg">Scanning from ${esc(scannerName())}…</div></div>`;
      await new Promise(r => setTimeout(r, 1700));
      const f = folder();
      const content = scanSettings.ext === 'pdf' ? { title: PAPERS[p], pages: [`<img src="${artDataUrl(p)}" style="width:100%">`] } : { art: p };
      const n = fs.create(f, { name: scanName(), ext: scanSettings.ext, content });
      working = false;
      $('.sc-area').innerHTML = `<div class="sc-prev">${art(p, 480, 360)}</div>`;
      const t = $('.sc-toast');
      t.innerHTML = `<div>Your scan was saved to <b>${esc(f.name)}</b> as <b>${esc(fs.fullName(n))}</b>.</div><button class="btn default sc-view">View</button><button class="btn sc-close">Close</button>`;
      t.classList.remove('hidden');
      t.querySelector('.sc-view').onclick = () => { t.classList.add('hidden'); openNode(n, 'scan'); bus.emit('scan:view', { node: n.id }); };
      t.querySelector('.sc-close').onclick = () => t.classList.add('hidden');
      bus.emit('scan:done', { node: n, scanner: scanSettings.scanner, paper: p, folder: f.id, ext: n.ext });
    };
    win.onKeyDown = () => false;
    render();
    bus.emit('scan:open', {});
  },
});
