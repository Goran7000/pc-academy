// Photos: view a picture, go to the next/previous one in the folder, zoom, rotate, delete, print.
import { bus, fs } from '../os/core.js';
import { registerApp, open as openApp } from '../os/wm.js';
import { showMenu, msgBox } from '../os/ui.js';
import { doPrint } from './docflow.js';
import { printPreview } from './firefox.js';
import { art, artDataUrl } from '../icons.js';

const isPic = n => n && n.type === 'file' && ['jpg', 'jpeg', 'png'].includes(n.ext);

registerApp('photos', {
  title: 'Photos', icon: 'photos', width: 900, height: 620, titleClass: 'photos', keywords: 'pictures photos images viewer',
  create(win, opts) {
    win.el.dataset.app = 'photos';
    win.body.innerHTML = `
      <div class="ph-bar">
        <button class="ph-b ph-all" title="See all photos">▦ See all photos</button><span class="ph-sp"></span>
        <button class="ph-b ph-zoom" title="Zoom (Ctrl + Plus)">🔍 Zoom</button>
        <button class="ph-b ph-del" title="Delete (Del)">🗑 Delete</button>
        <button class="ph-b ph-rot" title="Rotate (Ctrl+R)">⟳ Rotate</button>
        <button class="ph-b ph-print" title="Print (Ctrl+P)">🖨 Print</button>
        <button class="ph-b ph-more" title="See more">…</button>
      </div>
      <div class="ph-stage"><button class="ph-nav prev" title="Previous (Left arrow)">‹</button><div class="ph-img"></div><button class="ph-nav next" title="Next (Right arrow)">›</button></div>
      <div class="ph-info"></div>`;
    const $ = s => win.body.querySelector(s);
    let node = opts.file ? fs.get(opts.file) : null;
    let zoom = 1;

    const siblings = () => node && fs.get(node.parent) ? fs.children(fs.get(node.parent)).filter(isPic) : [];
    function render() {
      if (!node || !fs.get(node.id) || node.parent === 'BIN') {
        $('.ph-img').innerHTML = '<div class="ph-none">No picture to show.<br>Open a picture from File Explorer.</div>';
        $('.ph-info').textContent = '';
        win.setTitle('Photos');
        return;
      }
      const rot = node.content?.rot || 0;
      $('.ph-img').innerHTML = `<div class="ph-frame" style="transform:rotate(${rot}deg) scale(${zoom})">${art(node.content?.art, 640, 480)}</div>`;
      const sib = siblings(), i = sib.indexOf(node);
      $('.ph-info').textContent = `${fs.fullName(node)}   ·   ${i + 1} of ${sib.length}   ·   ${Math.round(zoom * 100)}%`;
      $('.prev').disabled = i <= 0;
      $('.next').disabled = i >= sib.length - 1;
      win.setTitle(`Photos - ${fs.fullName(node)}`);
    }
    const step = d => {
      const sib = siblings(), i = sib.indexOf(node);
      const n = sib[i + d];
      if (n) { node = n; zoom = 1; render(); bus.emit('photos:nav', { node: n.id, dir: d }); }
    };
    const rotate = () => {
      const c = { ...(node.content || {}), rot: ((node.content?.rot || 0) + 90) % 360 };
      fs.write(node, c);
      render();
      bus.emit('photos:rotate', { node: node.id, rot: c.rot });
    };
    const del = async () => {
      if (!node) return;
      const a = await msgBox(win, { title: 'Delete File', text: `Are you sure you want to move this file to the Recycle Bin?\n\n${fs.fullName(node)}`, icon: 'warn', buttons: ['Delete', 'Cancel'] });
      if (a !== 'Delete') return;
      const sib = siblings(), i = sib.indexOf(node);
      const gone = node;
      fs.remove(gone);
      node = sib[i + 1] || sib[i - 1] || null;
      render();
      bus.emit('photos:delete', { node: gone.id });
    };
    const print = async () => {
      if (!node) return;
      const pageHtml = `<div class="pp-photo"><img src="${artDataUrl(node.content?.art)}" style="width:100%;transform:rotate(${node.content?.rot || 0}deg)"></div>`;
      const r = await printPreview(win, fs.fullName(node), pageHtml, { app: 'photos' });
      if (r) await doPrint(win, { app: 'photos', title: node.name, pageHtml, printerId: r.printerId, copies: r.copies });
    };
    const zoomBy = f => { zoom = Math.max(0.5, Math.min(4, zoom * f)); render(); bus.emit('photos:zoom', { zoom }); };

    $('.prev').onclick = () => step(-1);
    $('.next').onclick = () => step(1);
    $('.ph-rot').onclick = () => node && rotate();
    $('.ph-del').onclick = del;
    $('.ph-print').onclick = print;
    $('.ph-zoom').onclick = () => {
      const r = $('.ph-zoom').getBoundingClientRect();
      showMenu(r.left, r.bottom, [
        { id: 'zoomin', label: 'Zoom in', shortcut: 'Ctrl++', action: () => zoomBy(1.25) },
        { id: 'zoomout', label: 'Zoom out', shortcut: 'Ctrl+-', action: () => zoomBy(0.8) },
        { id: 'actual', label: 'Fit to window', shortcut: 'Ctrl+0', action: () => { zoom = 1; render(); } },
      ], { kind: 'photos-zoom' });
    };
    $('.ph-all').onclick = () => { openApp('explorer', { folder: node ? node.parent : fs.special.Pictures.id, select: node?.id }); bus.emit('photos:all', {}); };
    $('.ph-more').onclick = () => {
      const r = $('.ph-more').getBoundingClientRect();
      showMenu(r.right - 240, r.bottom, [
        { id: 'background', label: 'Set as desktop background', disabled: !node, action: async () => { const m = await import('../os/shell.js'); m.setWallpaper(node.content?.art); bus.emit('photos:wallpaper', { node: node.id }); } },
        { id: 'folder', label: 'Open folder', disabled: !node, action: () => openApp('explorer', { folder: node.parent, select: node.id }) },
        { id: 'print', label: 'Print', shortcut: 'Ctrl+P', action: print },
      ], { kind: 'photos-more', minWidth: 240 });
    };
    $('.ph-stage').addEventListener('contextmenu', e => {
      e.preventDefault();
      if (!node) return;
      showMenu(e.clientX, e.clientY, [
        { id: 'rotate', label: 'Rotate', shortcut: 'Ctrl+R', action: rotate },
        { id: 'delete', label: 'Delete', shortcut: 'Del', action: del },
        { id: 'print', label: 'Print', shortcut: 'Ctrl+P', action: print },
        '-',
        { id: 'background', label: 'Set as desktop background', action: async () => { const m = await import('../os/shell.js'); m.setWallpaper(node.content?.art); } },
      ], { kind: 'photos-ctx' });
    });
    $('.ph-stage').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.1 : 0.9); } }, { passive: false });

    win.onKeyDown = e => {
      const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (e.key === 'ArrowRight') { step(1); return true; }
      if (e.key === 'ArrowLeft') { step(-1); return true; }
      if (e.key === 'Delete') { del(); return true; }
      if (ctrl && k === 'r') { if (node) rotate(); return true; }
      if (ctrl && k === 'p') { print(); return true; }
      if (ctrl && (k === '=' || k === '+')) { zoomBy(1.25); return true; }
      if (ctrl && k === '-') { zoomBy(0.8); return true; }
      if (ctrl && k === '0') { zoom = 1; render(); return true; }
      return false;
    };
    const off = bus.on('fs:change', () => !win.closed && render());
    win.onClose = off;
    win.photos = { get node() { return node; }, show(n) { node = n; zoom = 1; render(); } };
    if (opts.print) setTimeout(print, 300);
    render();
  },
});
