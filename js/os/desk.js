// The "Desk": the real-world part of the game. Printed pages land in printer trays, and
// paper items (a recipe card, an old photo…) can be put on a scanner's glass.
import { bus, devices } from './core.js';
import { shell } from './shell.js';
import { h, esc, dragTrack } from '../util.js';
import { art, ICONS } from '../icons.js';

export const PAPERS = {
  recipe: "Grandma's recipe card",
  oldphoto: 'Old family photo',
  letter: 'Electricity bill',
  drawing: "Grandchild's drawing",
  receipt: 'Shop receipt',
  form: 'Doctor form',
};
const ALL_PAPERS = Object.keys(PAPERS);

export const desk = {
  open: false,
  glass: { kitchen: null, photo: null },
  trays: {}, // printerId -> [{ title, pageHtml, copies, at, app }]
  papers: [...ALL_PAPERS],
  unseen: 0,
  el: null,
};

export function resetDesk() {
  desk.glass = { kitchen: null, photo: null };
  desk.trays = {};
  desk.papers = [...ALL_PAPERS];
  desk.unseen = 0;
  render();
  badge();
}

export function initDesk() {
  desk.el = h('<div id="desk" class="hidden"></div>');
  shell.root.appendChild(desk.el);
  shell.onDeskToggle = () => toggleDesk();
  // Like a Windows flyout: clicking anywhere else (a window, Start, the desktop) puts the desk away.
  document.addEventListener('pointerdown', e => {
    if (!desk.open || e.button !== 0) return;
    if (e.target.closest('#desk, .tray-desk, .dk-view, #coach, #coachlayer, .ac-modal, #menus, .dk-ghost')) return;
    toggleDesk(false);
  }, true);
  bus.on('print', e => {
    if (e.pdf) return;
    (desk.trays[e.printer] = desk.trays[e.printer] || []).push({ title: e.title, pageHtml: e.pageHtml || '', copies: e.copies || 1, at: Date.now(), app: e.app });
    desk.unseen++;
    badge();
    if (desk.open) render();
  });
  bus.on('settings:printers', () => desk.open && render());
  render();
}

function badge() {
  const b = shell.taskbar?.querySelector('.tray-desk');
  if (!b) return;
  b.classList.toggle('new', desk.unseen > 0);
  b.dataset.count = desk.unseen || '';
}

export function toggleDesk(force) {
  desk.open = force ?? !desk.open;
  desk.el.classList.toggle('hidden', !desk.open);
  if (desk.open) { desk.unseen = 0; badge(); render(); }
  bus.emit(desk.open ? 'desk:open' : 'desk:close', {});
}

export function putOnGlass(scanner, paper) {
  // A paper can only be in one place.
  for (const s of Object.keys(desk.glass)) if (desk.glass[s] === paper) desk.glass[s] = null;
  const old = desk.glass[scanner];
  desk.glass[scanner] = paper;
  desk.papers = desk.papers.filter(p => p !== paper);
  if (old) desk.papers.push(old);
  render();
  bus.emit('desk:glass', { scanner, paper });
}
export function takeFromGlass(scanner) {
  const p = desk.glass[scanner];
  if (!p) return;
  desk.glass[scanner] = null;
  desk.papers.push(p);
  render();
  bus.emit('desk:take', { scanner, paper: p });
}

let picked = null;

const pageThumb = (job, i) => `<div class="dk-page" data-i="${i}" title="${esc(job.title)}"><div class="dk-pageinner">${job.pageHtml}</div>${job.copies > 1 ? `<b class="dk-copies">×${job.copies}</b>` : ''}</div>`;

function render() {
  if (!desk.el || !desk.open) return;
  const hasUp = devices.printers.some(p => p.id === 'upstairs');
  const tray = id => {
    const jobs = desk.trays[id] || [];
    return `<div class="dk-tray" data-printer="${id}">${jobs.length ? jobs.slice(-3).map((j, k) => pageThumb(j, jobs.length - Math.min(3, jobs.length) + k)).join('') : '<span class="dk-empty">Empty tray</span>'}</div>`;
  };
  const glass = id => {
    const p = desk.glass[id];
    return `<div class="dk-glass ${p ? 'full' : ''}" data-scanner="${id}" title="Scanner glass">${p ? `<div class="dk-paper on" data-paper="${p}">${art(p, 110, 82)}</div><button class="dk-take" data-scanner="${id}">Take off</button>` : '<span>Put a paper here</span>'}</div>`;
  };
  desk.el.innerHTML = `
    <div class="dk-head"><b>${ICONS.desk} Your desk</b><span>Printed pages come out here. To scan, put a paper on a scanner's glass.</span><button class="dk-close" title="Close">×</button></div>
    <div class="dk-devices">
      <div class="dk-dev"><div class="dk-name">Kitchen Printer (Color)<small>printer + scanner</small></div>${glass('kitchen')}${tray('kitchen')}</div>
      <div class="dk-dev"><div class="dk-name">Office Laser Printer<small>printer</small></div>${tray('office')}</div>
      ${hasUp ? `<div class="dk-dev"><div class="dk-name">Upstairs Printer<small>printer</small></div>${tray('upstairs')}</div>` : ''}
      <div class="dk-dev"><div class="dk-name">Photo Scanner<small>scanner</small></div>${glass('photo')}</div>
    </div>
    <div class="dk-table"><div class="dk-label">Papers on the table:</div>
      <div class="dk-papers">${desk.papers.map(p => `<div class="dk-paper ${picked === p ? 'picked' : ''}" data-paper="${p}">${art(p, 110, 82)}<span>${esc(PAPERS[p])}</span></div>`).join('') || '<span class="dk-empty">Nothing on the table.</span>'}</div></div>`;
  wire();
}

function wire() {
  const el = desk.el;
  el.querySelector('.dk-close').onclick = () => toggleDesk(false);
  el.querySelectorAll('.dk-take').forEach(b => (b.onclick = () => takeFromGlass(b.dataset.scanner)));
  el.querySelectorAll('.dk-papers .dk-paper').forEach(pe => {
    pe.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const paper = pe.dataset.paper;
      let ghost = null;
      dragTrack(e, (dx, dy, ev) => {
        if (!ghost) { ghost = h(`<div class="dk-ghost">${art(paper, 110, 82)}</div>`); document.body.appendChild(ghost); bus.emit('desk:drag', { paper }); }
        ghost.style.left = ev.clientX - 55 + 'px';
        ghost.style.top = ev.clientY - 41 + 'px';
        el.querySelectorAll('.dk-glass').forEach(g => {
          const r = g.getBoundingClientRect();
          g.classList.toggle('hover', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom);
        });
      }, (ev, moved) => {
        ghost?.remove();
        if (!moved) { picked = picked === paper ? null : paper; render(); bus.emit('desk:pick', { paper: picked }); return; }
        const g = [...el.querySelectorAll('.dk-glass')].find(x => { const r = x.getBoundingClientRect(); return ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom; });
        picked = null;
        if (g) putOnGlass(g.dataset.scanner, paper); else render();
      }, 6);
    });
  });
  el.querySelectorAll('.dk-glass').forEach(g => g.addEventListener('click', e => {
    if (e.target.closest('.dk-take')) return;
    if (picked) { const p = picked; picked = null; putOnGlass(g.dataset.scanner, p); }
  }));
  el.querySelectorAll('.dk-page').forEach(pg => pg.addEventListener('click', () => {
    const printer = pg.closest('.dk-tray').dataset.printer;
    viewPage(printer, +pg.dataset.i);
  }));
}

function viewPage(printer, i) {
  const job = desk.trays[printer]?.[i];
  if (!job) return;
  const ov = h(`<div class="dk-view"><div class="dk-sheet"><div class="dk-sheetinner">${job.pageHtml}</div></div>
    <div class="dk-viewbar"><span>Printed on <b>${esc(devices.printer(printer)?.name || printer)}</b>${job.copies > 1 ? ` · ${job.copies} copies` : ''}</span><button class="btn default">Put it down</button></div></div>`);
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.querySelector('button').onclick = close;
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  bus.emit('desk:view', { printer, title: job.title });
}
