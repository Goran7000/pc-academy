// The coach: a friendly panel that explains each step, an animated pointing hand,
// and the engine that watches what the learner does until each step is done.
import { bus, fs } from '../os/core.js';
import { windows } from '../os/wm.js';
import { closeMenus } from '../os/ui.js';
import { h, esc, dragTrack } from '../util.js';

/* ---------------- Finding things on screen ---------------- */
const visible = el => {
  if (!el || !el.isConnected) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
  return getComputedStyle(el).visibility !== 'hidden';
};
const norm = s => String(s || '').trim().toLowerCase();
export const topWin = app => windows.filter(w => !w.closed && !w.minimized && (!app || w.app === app)).sort((a, b) => b.z - a.z)[0] || null;
export const topDialog = () => windows.filter(w => !w.closed && w.isDialog).sort((a, b) => b.z - a.z)[0] || null;
const inWin = (app, sel) => { const w = topWin(app); return w ? [...w.el.querySelectorAll(sel)].find(visible) || null : null; };
// Exact text wins over a partial match ("View" must not find "Preview").
const byText = (root, sel, text) => {
  if (!root) return null;
  const els = [...root.querySelectorAll(sel)].filter(visible), t = norm(text);
  return els.find(el => norm(el.textContent) === t) || els.find(el => norm(el.textContent).startsWith(t)) || els.find(el => norm(el.textContent).includes(t)) || null;
};

export const find = {
  q: sel => [...document.querySelectorAll(sel)].find(visible) || null,
  start: () => document.querySelector('#taskbar .tb-start'),
  search: () => document.querySelector('#taskbar .tb-search'),
  desk: () => document.querySelector('#taskbar .tray-desk'),
  clock: () => document.querySelector('#taskbar .tb-clock'),
  showDesktop: () => document.querySelector('#taskbar .tb-showdesk'),
  taskbarApp: app => document.querySelector(`#taskbar .tb-app[data-app="${app}"]`),
  startApp: app => find.q(`#startmenu .sm-app[data-app="${app}"], #startmenu .sr-item[data-app="${app}"], #startmenu .tile[data-app="${app}"]`),
  startNode: id => find.q(`#startmenu .sr-item[data-node="${id}"]`),
  icon: name => [...document.querySelectorAll('#icons .dicon')].find(el => norm(el.dataset.name) === norm(name) && visible(el)) || null,
  sysIcon: id => document.querySelector(`#icons .dicon[data-id="sys:${id}"]`),
  win: app => topWin(app)?.el || null,
  titlebar: app => topWin(app)?.el.querySelector('.titlebar') || null,
  winBtn: (app, b) => topWin(app)?.el.querySelector({ close: '.tclose', max: '.tmax', min: '.tmin' }[b]) || null,
  corner: app => topWin(app)?.el.querySelector('.rz-se') || null,
  // File Explorer (or a Save/Open dialog when one is open)
  item: (name, app = 'explorer') => {
    const d = topDialog();
    const root = d && d.el.classList.contains('filedlg') ? d.el : topWin(app)?.el;
    if (!root) return null;
    return [...root.querySelectorAll('.fl-item')].find(el => visible(el) && (norm(el.querySelector('.fl-name')?.firstChild?.textContent || el.querySelector('.fl-name')?.textContent) === norm(name))) || null;
  },
  itemById: (id, app = 'explorer') => inWin(app, `.fl-item[data-id="${id}"]`),
  nav: (label, app = 'explorer') => {
    const d = topDialog();
    const root = d && d.el.classList.contains('filedlg') ? d.el : topWin(app)?.el;
    return root ? [...root.querySelectorAll('.nav-item')].find(el => visible(el) && norm(el.dataset.label) === norm(label)) || null : null;
  },
  crumb: (label, app = 'explorer') => byText(topWin(app)?.el, '.crumb', label),
  exBtn: cls => inWin('explorer', cls),
  ribbon: (app, cmd) => inWin(app, `[data-cmd="${cmd}"]`),
  tab: (app, name) => inWin(app, `[data-tab="${name}"], .rb-tab[data-tab="${name}"]`) || byText(topWin(app)?.el, '.rb-tab, .wd-tab, .xl-tab, .rtab', name),
  menu: id => find.q(`.ctxmenu .mitem[data-mid="${id}"]`),
  menuText: text => byText(document.getElementById('menus'), '.mitem', text),
  menubar: (app, label) => inWin(app, `.menubar-item[data-menu="${label}"]`),
  dialog: () => topDialog()?.el || null,
  dlgBtn: text => byText(topDialog()?.el, 'button', text),
  dlgName: () => topDialog()?.el.querySelector('.fd-name') || null,
  dlgNav: label => find.nav(label),
  button: (app, text) => byText(topWin(app)?.el, 'button', text),
  sel: (app, sel) => inWin(app, sel),
  text: (app, sel, text) => byText(topWin(app)?.el, sel, text),
  // Firefox
  ffAddr: () => inWin('firefox', '.ff-addr'),
  ffLink: text => byText(topWin('firefox')?.el.querySelector('.ff-page.show'), '[data-href]', text),
  ffIn: sel => { const p = topWin('firefox')?.el.querySelector('.ff-page.show'); return p ? [...p.querySelectorAll(sel)].find(visible) || null : null; },
  ffBtn: cls => inWin('firefox', cls),
  ffTab: text => byText(topWin('firefox')?.el, '.ff-tab', text),
  ffImg: art => find.ffIn(`img.web-img[data-art="${art}"]`),
  claudeInput: () => find.ffIn('.cl-input'),
  claudeCopy: () => { const p = topWin('firefox')?.el.querySelector('.ff-page.show'); const all = p ? [...p.querySelectorAll('.cl-copy')].filter(visible) : []; return all[all.length - 1] || null; },
  // Excel cell
  cell: a => {
    const m = /^([A-Z]+)(\d+)$/i.exec(a);
    if (!m) return null;
    const c = [...m[1].toUpperCase()].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    return inWin('excel', `.xl-grid td[data-c="${c}"][data-r="${+m[2] - 1}"]`);
  },
  colHead: c => inWin('excel', `.xl-ch[data-c="${c}"]`),
  colEdge: c => inWin('excel', `.xl-cw[data-c="${c}"]`),
  fill: () => inWin('excel', '.xl-fill'),
  // Desk
  paper: id => find.q(`#desk .dk-papers .dk-paper[data-paper="${id}"]`),
  glass: id => find.q(`#desk .dk-glass[data-scanner="${id}"]`),
  tray: id => find.q(`#desk .dk-tray[data-printer="${id}"]`),
};

/* ---------------- Coach UI ---------------- */
const HAND = `<svg viewBox="0 0 64 72" width="64" height="72"><path d="M10 4c3-3 8-2 9 3l5 22 2-10c1-4 7-4 8 0l1 8 2-6c2-4 7-3 8 1l1 6 3-4c2-3 7-1 7 3v14c0 12-8 22-20 22h-6c-7 0-12-4-15-10L4 38c-2-4 2-8 6-6l7 6L8 10c-1-2 0-4 2-6z" fill="#fff" stroke="#222" stroke-width="3" stroke-linejoin="round"/></svg>`;
const FACE = `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#ffd166"/><circle cx="17" cy="20" r="3.4" fill="#333"/><circle cx="31" cy="20" r="3.4" fill="#333"/><path d="M15 30q9 8 18 0" stroke="#333" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="12" cy="28" r="3" fill="#ff9f9f" opacity=".6"/><circle cx="36" cy="28" r="3" fill="#ff9f9f" opacity=".6"/></svg>`;
export const coachFace = FACE;

let ui = null;
function buildUI() {
  if (ui) return ui;
  const layer = h('<div id="coachlayer"><div class="co-ring hidden"></div><div class="co-hand hidden">' + HAND + '</div></div>');
  const panel = h(`<div id="coach" class="hidden">
    <div class="co-head"><span class="co-face">${FACE}</span><div class="co-titles"><b class="co-title"></b><span class="co-count"></span></div></div>
    <div class="co-say"></div><div class="co-tip"></div><div class="co-goals"></div><div class="co-note hidden"></div>
    <div class="co-btns"><button class="co-help">👆 Show me</button><button class="co-next hidden">Next ›</button><span class="co-sp"></span><button class="co-pause">⏸ Pause</button></div>
  </div>`);
  document.body.append(layer, panel);
  // Buttons should not steal the keyboard focus from the app the learner is using.
  panel.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
  panel.querySelector('.co-head').addEventListener('pointerdown', e => {
    e.preventDefault();
    const r = panel.getBoundingClientRect();
    dragTrack(e, (dx, dy) => {
      panel.style.left = Math.max(0, Math.min(innerWidth - r.width, r.left + dx)) + 'px';
      panel.style.top = Math.max(0, Math.min(innerHeight - 60, r.top + dy)) + 'px';
      panel.style.right = panel.style.bottom = 'auto';
      ui.moved = true;
    });
  });
  ui = { layer, panel, hand: layer.querySelector('.co-hand'), ring: layer.querySelector('.co-ring'), moved: false };
  return ui;
}

export function formatSay(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]/g, (m, k) => k.split('+').map(x => `<kbd>${x.trim()}</kbd>`).join(' + ')).replace(/\n/g, '<br>');
}

function rectOf(t) {
  if (!t) return null;
  if (t instanceof Element) return visible(t) ? t.getBoundingClientRect() : null;
  if (typeof t === 'string') { const el = find.q(t); return el ? el.getBoundingClientRect() : null; }
  if (typeof t.x === 'number') return { left: t.x, top: t.y, width: t.w || 1, height: t.h || 1, right: t.x + (t.w || 1), bottom: t.y + (t.h || 1) };
  return null;
}
const resolve = (spec, ctx) => { try { return typeof spec === 'function' ? spec(ctx) : spec; } catch { return null; } };

let dragAnim = null;
function showHand(target, dragTo) {
  const { hand, ring } = ui;
  const r = rectOf(target);
  if (!r) { hideHand(); return null; }
  const cx = r.left + Math.min(r.width / 2, 60), cy = r.top + r.height / 2;
  ring.classList.remove('hidden');
  Object.assign(ring.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
  hand.classList.remove('hidden');
  const r2 = dragTo ? rectOf(dragTo) : null;
  if (r2) {
    hand.classList.add('dragging');
    hand.classList.remove('up');
    const tx = r2.left + r2.width / 2, ty = r2.top + r2.height / 2;
    if (!dragAnim) dragAnim = { t0: performance.now() };
    dragAnim.from = [cx, cy]; dragAnim.to = [tx, ty];
    if (!dragAnim.raf) {
      const step = now => {
        if (!dragAnim) return;
        const p = ((now - dragAnim.t0) % 2600) / 2600;
        const k = p < 0.15 ? 0 : p > 0.8 ? 1 : (p - 0.15) / 0.65;
        const e = k * k * (3 - 2 * k);
        hand.style.transform = `translate(${dragAnim.from[0] + (dragAnim.to[0] - dragAnim.from[0]) * e - 8}px, ${dragAnim.from[1] + (dragAnim.to[1] - dragAnim.from[1]) * e - 2}px)`;
        hand.classList.toggle('press', p > 0.1 && p < 0.85);
        dragAnim.raf = requestAnimationFrame(step);
      };
      dragAnim.raf = requestAnimationFrame(step);
    }
    return { left: Math.min(r.left, r2.left), top: Math.min(r.top, r2.top), right: Math.max(r.right, r2.right), bottom: Math.max(r.bottom, r2.bottom) };
  }
  stopDrag();
  hand.classList.remove('dragging');
  hand.classList.toggle('up', cy > innerHeight - 90); // near the bottom: point down from above
  hand.style.transform = `translate(${cx - 8}px, ${cy - 2}px)`;
  return r;
}
function stopDrag() { if (dragAnim?.raf) cancelAnimationFrame(dragAnim.raf); dragAnim = null; ui?.hand.classList.remove('press'); }
function hideHand() { if (!ui) return; stopDrag(); ui.hand.classList.add('hidden'); ui.ring.classList.add('hidden'); }

const overlap = (a, b, pad = 16) => a && b && !(a.right + pad < b.left || a.left - pad > b.right || a.bottom + pad < b.top || a.top - pad > b.bottom);
function placePanel(avoid) {
  const p = ui.panel;
  const pr = p.getBoundingClientRect();
  if (ui.moved && !overlap(pr, avoid)) return;
  const tb = 52, m = 12, W = pr.width, H = pr.height;
  const spots = [
    { left: innerWidth - W - m, top: innerHeight - tb - H - m },
    { left: innerWidth - W - m, top: m + 40 },
    { left: m, top: innerHeight - tb - H - m },
    { left: m, top: m + 40 },
    { left: (innerWidth - W) / 2, top: m },
  ];
  const cur = { left: pr.left, top: pr.top };
  const fits = s => !overlap({ left: s.left, top: s.top, right: s.left + W, bottom: s.top + H }, avoid);
  if (!avoid && !ui.moved && p.dataset.placed) return;
  if (fits(cur) && p.dataset.placed) return;
  const s = spots.find(fits) || spots[0];
  Object.assign(p.style, { left: s.left + 'px', top: Math.max(0, s.top) + 'px', right: 'auto', bottom: 'auto' });
  p.dataset.placed = '1';
  ui.moved = false;
}

/* ---------------- Running an activity ---------------- */
// help: 1 = hand always shows; 2 = hand after a short wait or on "Show me"; 3 = only on "Show me".
export let running = null;

export function runActivity(act, { help = 1, ctx = {}, onPause, title } = {}) {
  buildUI();
  return new Promise(resolveAct => {
    const c = Object.assign(ctx, { fs, data: ctx.data || {}, help });
    const st = { helps: 0, skips: 0, mistakes: 0, i: 0, started: performance.now(), stepStart: performance.now(), showHand: help === 1, done: false, celebrating: false, nextPressed: false, lastSay: '', evDone: new Set() };
    try { act.setup?.(c); } catch (e) { console.error('setup failed', e); }
    const steps = (typeof act.steps === 'function' ? act.steps(c) : act.steps).filter(Boolean);
    const goalsMode = act.mode === 'goals';
    const P = ui.panel;
    P.classList.remove('hidden', 'celebrate');
    P.classList.toggle('goals', goalsMode);
    P.querySelector('.co-title').textContent = title || act.title;
    P.dataset.placed = '';
    let noteTimer = null;
    const note = (text, ms = 6000) => {
      const n = P.querySelector('.co-note');
      n.innerHTML = formatSay(text);
      n.classList.remove('hidden');
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => n.classList.add('hidden'), ms);
    };
    c.note = note;

    const stepDone = (s, idx) => {
      if (st.evDone.has(idx)) return true;
      if (s.until && safe(() => s.until(c))) { st.evDone.add(idx); return true; } // done stays done
      return false;
    };
    const unmetNeed = s => (s.need || []).find(n => { try { return !n.test(c); } catch { return false; } });

    const offAll = bus.on('*', ev => {
      if (st.done || ev.type.startsWith('coach:')) return;
      if (goalsMode) {
        steps.forEach((s, idx) => { if (s.on && [].concat(s.on).includes(ev.type) && (!s.check || safe(() => s.check(ev, c)))) st.evDone.add(idx); });
      } else {
        const s = steps[st.i];
        // Quick learners act while "Well done!" still shows: then the event counts for the next step.
        const wasDone = st.celebrating || (s && (s.until || s.on) && stepDone(s, st.i));
        if (s && s.on && [].concat(s.on).includes(ev.type) && (!s.check || safe(() => s.check(ev, c)))) st.evDone.add(st.i);
        const nx = steps[st.i + 1];
        if (nx && nx.on && wasDone &&[].concat(nx.on).includes(ev.type) && (!nx.check || safe(() => nx.check(ev, c)))) st.evDone.add(st.i + 1);
        for (const o of (s?.oops || [])) if ([].concat(o.on).includes(ev.type) && (!o.check || safe(() => o.check(ev, c)))) { st.mistakes++; note(typeof o.say === 'function' ? o.say(c, ev) : o.say); }
      }
      if (ev.type === 'fs:delete' && !ev.node?.name?.startsWith('New ') && !(steps[st.i]?.allowDelete)) note('No problem! Deleted things go to the **Recycle Bin**, and you can always get them back from there.');
      queueMicrotask(tick);
    });
    const safe = f => { try { return f(); } catch { return false; } };

    function enterStep() {
      const s = steps[st.i];
      st.stepStart = performance.now();
      st.showHand = help === 1;
      st.nextPressed = false;
      st.hinted = false;
      st.lastSay = '';
      hideHand();
      safe(() => s.enter?.(c));
      bus.emit('coach:step', { activity: act.id, step: st.i });
      tick();
    }

    function renderGoals() {
      P.querySelector('.co-goals').innerHTML = steps.map((s, idx) => `<div class="co-goal ${stepDone(s, idx) ? 'done' : ''}"><span class="co-box">${stepDone(s, idx) ? '✔' : ''}</span>${formatSay(resolve(s.goal || s.say, c) || '')}</div>`).join('');
    }

    function tick() {
      if (st.done || st.celebrating || st.paused) return;
      if (goalsMode) {
        renderGoals();
        const left = steps.findIndex((s, idx) => !stepDone(s, idx));
        if (left < 0) return finish();
        P.querySelector('.co-say').innerHTML = formatSay(resolve(act.goalsSay, c) || 'Do these in any order. Each one gets a tick when it is done.');
        P.querySelector('.co-count').textContent = `${steps.filter((s, idx) => stepDone(s, idx)).length} of ${steps.length} done`;
        P.querySelector('.co-tip').innerHTML = '';
        P.querySelector('.co-next').classList.add('hidden');
        const s = steps[left];
        let avoid = null;
        if (st.showHand) avoid = showHand(resolve(s.point, c), resolve(s.drag, c)); else hideHand();
        placePanel(avoid);
        return;
      }
      const s = steps[st.i];
      if (!s) return finish();
      const isInfo = !s.until && !s.on;
      if ((isInfo && st.nextPressed) || (!isInfo && stepDone(s, st.i))) return advance(s);
      const need = !isInfo && unmetNeed(s);
      const say = need ? resolve(need.say, c) : resolve(s.say, c);
      const tip = need ? '' : resolve(s.tip, c) || '';
      const key = say + '|' + tip;
      if (key !== st.lastSay) {
        st.lastSay = key;
        P.querySelector('.co-say').innerHTML = formatSay(say || '');
        P.querySelector('.co-tip').innerHTML = tip ? formatSay(tip) : '';
        P.classList.remove('flash'); void P.offsetWidth; P.classList.add('flash');
      }
      P.querySelector('.co-count').textContent = `Step ${st.i + 1} of ${steps.length}`;
      P.querySelector('.co-next').classList.toggle('hidden', !isInfo);
      P.querySelector('.co-help').classList.toggle('hidden', isInfo && !s.point);
      // Hand: always (help 1), after 15 s (help 2), or after "Show me".
      if (help === 2 && performance.now() - st.stepStart > 15000) st.showHand = true;
      if (help === 3 && performance.now() - st.stepStart > 40000 && !st.hinted) { st.hinted = true; note('Need a hand? Press **Show me**.', 8000); }
      let avoid = null;
      if (st.showHand || isInfo) {
        const tgt = need ? resolve(need.point, c) : resolve(s.point, c);
        const dr = need ? null : resolve(s.drag, c);
        avoid = tgt ? showHand(tgt, dr) : (hideHand(), null);
      } else hideHand();
      placePanel(avoid);
    }

    function advance(s) {
      st.celebrating = true;
      hideHand();
      closeMenusIfAsked(s);
      const praise = resolve(s.praise, c) || PRAISE[Math.floor(Math.random() * PRAISE.length)];
      P.querySelector('.co-say').innerHTML = `<span class="co-ok">✔</span> ${formatSay(praise)}`;
      P.querySelector('.co-tip').innerHTML = '';
      P.classList.add('celebrate');
      setTimeout(() => {
        P.classList.remove('celebrate');
        st.celebrating = false;
        st.i++;
        if (st.i >= steps.length) finish(); else enterStep();
      }, s.until || s.on ? 1100 : 150);
    }
    function closeMenusIfAsked(s) { if (s.closeMenus) closeMenus(); }

    function finish() {
      if (st.done) return;
      st.done = true;
      cleanup();
      const stars = Math.max(1, 3 - (help === 1 ? 0 : Math.min(2, st.helps)) - Math.min(2, st.skips * 2));
      resolveAct({ stars, helps: st.helps, skips: st.skips, mistakes: st.mistakes, secs: Math.round((performance.now() - st.started) / 1000), finished: true });
    }
    function cleanup() {
      clearInterval(timer);
      offAll();
      hideHand();
      P.classList.add('hidden');
      P.querySelector('.co-note').classList.add('hidden');
      safe(() => act.cleanup?.(c));
      running = null;
    }

    P.querySelector('.co-help').onclick = () => {
      if (!st.showHand && help > 1) st.helps++;
      st.showHand = true;
      tick();
      const s = steps[st.i];
      if (!goalsMode && s?.helpSay) note(resolve(s.helpSay, c));
      bus.emit('coach:help', { activity: act.id, step: st.i });
    };
    P.querySelector('.co-next').onclick = () => { st.nextPressed = true; tick(); };
    P.querySelector('.co-pause').onclick = async () => {
      st.paused = true;
      hideHand();
      const choice = await (onPause ? onPause({ canSkip: !goalsMode }) : Promise.resolve('continue'));
      st.paused = false;
      if (choice === 'skip' && !goalsMode) { st.skips++; st.evDone.add(st.i); }
      if (choice === 'skipall') { st.skips += 2; st.done = true; cleanup(); resolveAct({ stars: 1, helps: st.helps, skips: st.skips, mistakes: st.mistakes, secs: 0, finished: true, skipped: true }); return; }
      if (choice === 'leave') { st.done = true; cleanup(); resolveAct({ finished: false, left: true }); return; }
      if (choice === 'restart') { st.done = true; cleanup(); resolveAct({ finished: false, restart: true }); return; }
      tick();
    };

    const timer = setInterval(tick, 300);
    running = { act, st, stop: () => { if (!st.done) { st.done = true; cleanup(); resolveAct({ finished: false, left: true }); } } };
    if (goalsMode) tick(); else enterStep();
  });
}

const PRAISE = ['Well done!', 'Great job!', 'Perfect!', 'You did it!', 'Excellent!', 'Nicely done!', 'That\'s right!', 'Wonderful!'];

export function hideCoach() { if (ui) { ui.panel.classList.add('hidden'); hideHand(); } }
export function stopRunning() { running?.stop(); }
