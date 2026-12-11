// Calm warm-up games (no timers): mouse clicking, double-clicking, dragging, right-clicking,
// scrolling, selecting text, letters on the keyboard, typing and keyboard shortcuts.
import { shell } from '../os/shell.js';
import { h, esc, rng, dragTrack } from '../util.js';
import { art, PHOTO_ARTS, ICONS } from '../icons.js';
import { formatSay, coachFace } from './coach.js';

export const GAMES = {
  balloons: { title: 'Balloon Pop', skill: 'Clicking', intro: 'Point at a balloon with the mouse and **click** (press the left button once) to pop it.' },
  gifts: { title: 'Open the Presents', skill: 'Double-clicking', intro: '**Double-click** a present to open it: click the left button twice, quickly, without moving the mouse.' },
  sort: { title: 'Sort It Out', skill: 'Dragging', intro: 'Press and **hold** the left button on a thing, **move** it into the right basket, then **let go**.' },
  rightclick: { title: 'Secret Menus', skill: 'Right-clicking', intro: '**Right-click** a thing (press the right mouse button) to open its menu, then click the option asked for.' },
  letters: { title: 'Find the Key', skill: 'Keyboard', intro: 'Find the letter on your keyboard and press it.' },
  typeline: { title: 'Little Notes', skill: 'Typing', intro: 'Type the words exactly as shown. Use [Backspace] to fix mistakes and [Shift] for capital letters.' },
  shortcuts: { title: 'Shortcut Practice', skill: 'Keyboard shortcuts', intro: 'Hold down the first key, then tap the second key.' },
  scroll: { title: 'Scroll and Find', skill: 'Scrolling', intro: 'Roll the **mouse wheel** (or drag the scroll bar on the right) to move down the page. Click the picture you are asked to find.' },
  select: { title: 'Highlight It', skill: 'Selecting text', intro: '**Double-click** a word to highlight it, or press and drag across words to highlight several.' },
};

/* ---------------- The game screen ---------------- */
export function playGame(id, level = 1, { seed = 1, onPause } = {}) {
  const g = GAMES[id];
  const r = rng(seed);
  return new Promise(resolve => {
    const ov = h(`<div id="game"><div class="gm-head"><span class="gm-face">${coachFace}</span>
        <div class="gm-titles"><b>${esc(g.title)}</b><span class="gm-say">${formatSay(g.intro)}</span></div>
        <div class="gm-count"></div><button class="gm-pause">⏸ Pause</button></div>
      <div class="gm-area"></div></div>`);
    document.body.appendChild(ov);
    shell.locked = true;
    const area = ov.querySelector('.gm-area');
    const say = t => { ov.querySelector('.gm-say').innerHTML = formatSay(t); };
    const count = (a, b) => { ov.querySelector('.gm-count').textContent = `${a} of ${b}`; };
    let misses = 0, done = false, paused = false;
    const keyHandlers = [];
    const onKey = fn => { keyHandlers.push(fn); };
    const kd = e => {
      if (done || paused) return;
      if (e.key === 'Tab') e.preventDefault();
      for (const fn of keyHandlers) fn(e);
    };
    document.addEventListener('keydown', kd, true);
    const cleanups = [];
    const finish = (extra = {}) => {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', kd, true);
      cleanups.forEach(f => f());
      const goal = extra.goal || 10;
      const stars = misses <= goal / 3 ? 3 : misses <= goal ? 2 : 1;
      ov.querySelector('.gm-area').insertAdjacentHTML('beforeend', `<div class="gm-done"><div class="gm-big">🎉</div><b>Well done!</b><span>${esc(extra.msg || 'You finished the game.')}</span></div>`);
      setTimeout(() => { ov.remove(); shell.locked = false; resolve({ stars, misses, finished: true }); }, 1800);
    };
    ov.querySelector('.gm-pause').addEventListener('click', async () => {
      paused = true;
      const c = onPause ? await onPause({ canSkip: true }) : 'continue';
      paused = false;
      if (c === 'leave' || c === 'restart') { done = true; document.removeEventListener('keydown', kd, true); cleanups.forEach(f => f()); ov.remove(); shell.locked = false; resolve({ finished: false, left: c === 'leave', restart: c === 'restart' }); }
      if (c === 'skip' || c === 'skipall') { misses += 99; finish({ msg: 'Skipped for today.' }); }
    });
    const api = { area, say, count, finish, miss: () => misses++, onKey, r, level, cleanup: f => cleanups.push(f), isPaused: () => paused };
    RUN[id](api);
  });
}

/* ---------------- The games ---------------- */
const COLORS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac'];
const RUN = {
  balloons({ area, count, finish, miss, r, level, cleanup, isPaused }) {
    const goal = 8 + level;
    const size = Math.max(54, 120 - level * 7);
    const speed = 18 + level * 5;
    let popped = 0, last = performance.now(), raf;
    const W = () => area.clientWidth, H = () => area.clientHeight;
    const bs = [];
    const add = (first = false) => {
      const b = h(`<div class="gm-balloon" style="width:${size}px;height:${size * 1.2}px;background:${r.pick(COLORS)}"><i></i></div>`);
      const o = { el: b, x: r.int(10, Math.max(20, W() - size - 10)), y: first ? r.int(Math.round(H() * 0.25), Math.max(Math.round(H() * 0.25) + 1, H() - size * 1.3)) : H() + r.int(0, 40), sp: speed * (0.8 + r.next() * 0.5) };
      b.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.stopPropagation();
        popped++;
        count(popped, goal);
        b.classList.add('pop');
        setTimeout(() => b.remove(), 250);
        bs.splice(bs.indexOf(o), 1);
        if (popped >= goal) finish({ goal, msg: `You popped ${goal} balloons!` });
        else if (bs.length < Math.min(5, goal - popped)) add();
      });
      area.appendChild(b);
      bs.push(o);
    };
    area.addEventListener('pointerdown', e => { if (e.button === 0 && e.target === area) miss(); });
    for (let i = 0; i < Math.min(5, goal); i++) add(true);
    count(0, goal);
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!isPaused()) bs.forEach(o => { o.y -= o.sp * dt; if (o.y < -size * 1.4) { o.y = H() + 20; o.x = r.int(10, Math.max(20, W() - size - 10)); } o.el.style.transform = `translate(${o.x}px, ${o.y}px)`; });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    cleanup(() => cancelAnimationFrame(raf));
  },

  gifts({ area, say, count, finish, miss, r, level }) {
    const goal = 5 + Math.ceil(level / 2);
    const size = Math.max(70, 150 - level * 8);
    let opened = 0;
    area.innerHTML = `<div class="gm-gifts"></div>`;
    const grid = area.firstChild;
    const pics = r.sample(PHOTO_ARTS, goal);
    for (let i = 0; i < goal; i++) {
      const g = h(`<div class="gm-gift" style="width:${size}px;height:${size}px"><div class="gm-box" style="background:${COLORS[i % COLORS.length]}"><span>🎀</span></div></div>`);
      let lastClick = 0, lx = 0, ly = 0;
      g.addEventListener('click', e => {
        if (g.classList.contains('open')) return;
        const now = performance.now();
        if (now - lastClick < 500 && Math.hypot(e.clientX - lx, e.clientY - ly) < 12) {
          g.classList.add('open');
          g.innerHTML = `<div class="gm-pic">${art(pics[i], size, size, true)}</div>`;
          opened++;
          count(opened, goal);
          say(opened < goal ? 'Lovely! Double-click another present.' : 'All open!');
          if (opened >= goal) finish({ goal, msg: 'You opened every present!' });
          lastClick = 0;
        } else {
          lastClick = now; lx = e.clientX; ly = e.clientY;
          g.classList.remove('wiggle'); void g.offsetWidth; g.classList.add('wiggle');
          setTimeout(() => { if (lastClick && performance.now() - lastClick >= 500 && !g.classList.contains('open')) { miss(); say('Almost! Click **twice quickly**, and keep the mouse still.'); } }, 520);
        }
      });
      grid.appendChild(g);
    }
    count(0, goal);
  },

  sort({ area, say, count, finish, miss, r, level }) {
    const SETS = level <= 3
      ? [{ name: 'Fruit', icon: '🧺', items: ['🍎', '🍌', '🍇', '🍐', '🍊', '🍓', '🍒'] }, { name: 'Vegetables', icon: '🧺', items: ['🥕', '🥦', '🥔', '🌽', '🧅', '🥒', '🍅'] }]
      : level <= 6
        ? [{ name: 'Clothes', icon: '🧺', items: ['👕', '👖', '🧦', '🧣', '👗'] }, { name: 'Kitchen', icon: '🧺', items: ['🍳', '🥄', '🍴', '🫖', '🥣'] }, { name: 'Garden', icon: '🧺', items: ['🌷', '🌻', '🪴', '🌱', '🌳'] }]
        : [{ name: 'Pictures', folder: true, items: ['jpg'] }, { name: 'Documents', folder: true, items: ['docx', 'txt', 'xlsx'] }, { name: 'Downloads', folder: true, items: ['pdf'] }];
    const goal = 6 + level;
    let placed = 0;
    area.innerHTML = `<div class="gm-baskets">${SETS.map((s, i) => `<div class="gm-basket" data-i="${i}">${s.folder ? ICONS.folder : `<span class="gm-bicon">${s.icon}</span>`}<b>${s.name}</b><div class="gm-in"></div></div>`).join('')}</div><div class="gm-pile"></div>`;
    const pile = area.querySelector('.gm-pile');
    const NAMES = { jpg: ['Beach', 'Cat', 'Garden', 'Family'], docx: ['Letter', 'Invitation'], txt: ['Shopping list', 'Notes'], xlsx: ['Budget'], pdf: ['Bus schedule', 'Form'] };
    const make = () => {
      const si = r.int(0, SETS.length - 1), s = SETS[si];
      const it = r.pick(s.items);
      const label = s.folder ? `${ICONS[it === 'jpg' ? 'img' : it]}<small>${r.pick(NAMES[it])}.${it}</small>` : `<span>${it}</span>`;
      const el = h(`<div class="gm-thing ${s.folder ? 'file' : ''}" data-i="${si}">${label}</div>`);
      el.style.left = r.int(5, 80) + '%';
      el.style.top = r.int(10, 60) + '%';
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        const pr = pile.getBoundingClientRect(), er = el.getBoundingClientRect();
        const ox = e.clientX - er.left, oy = e.clientY - er.top;
        el.classList.add('drag');
        document.body.appendChild(el);
        el.style.position = 'fixed';
        el.style.left = er.left + 'px'; el.style.top = er.top + 'px';
        dragTrack(e, (dx, dy, ev) => {
          el.style.left = ev.clientX - ox + 'px'; el.style.top = ev.clientY - oy + 'px';
          area.querySelectorAll('.gm-basket').forEach(b => { const br = b.getBoundingClientRect(); b.classList.toggle('hover', ev.clientX > br.left && ev.clientX < br.right && ev.clientY > br.top && ev.clientY < br.bottom); });
        }, ev => {
          el.classList.remove('drag');
          const b = [...area.querySelectorAll('.gm-basket')].find(x => { const br = x.getBoundingClientRect(); return ev.clientX > br.left && ev.clientX < br.right && ev.clientY > br.top && ev.clientY < br.bottom; });
          area.querySelectorAll('.gm-basket').forEach(x => x.classList.remove('hover'));
          if (b && b.dataset.i === el.dataset.i) {
            el.removeAttribute('style'); el.classList.add('in');
            b.querySelector('.gm-in').appendChild(el);
            placed++;
            count(placed, goal);
            say(placed < goal ? 'Yes! Now the next one.' : 'All sorted!');
            if (placed >= goal) finish({ goal, msg: 'Everything is in the right place!' });
            else make();
          } else {
            if (b) { miss(); say(`Hmm, that one doesn't belong in **${SETS[b.dataset.i].name}**. Try another basket.`); }
            el.style.position = ''; el.style.left = (er.left - pr.left) / pr.width * 100 + '%'; el.style.top = (er.top - pr.top) / pr.height * 100 + '%';
            pile.appendChild(el);
          }
        }, 0);
      });
      pile.appendChild(el);
    };
    make();
    if (level > 3) make();
    count(0, goal);
  },

  rightclick({ area, say, count, finish, miss, r, level }) {
    const goal = 5 + Math.ceil(level / 2);
    const THINGS = [
      { e: '🎁', name: 'present', opts: ['Open', 'Unwrap', 'Shake', 'Wrap again'] },
      { e: '✉️', name: 'letter', opts: ['Open', 'Read', 'Reply', 'Put away'] },
      { e: '📦', name: 'box', opts: ['Open', 'Look inside', 'Tape shut', 'Move'] },
      { e: '🧸', name: 'teddy bear', opts: ['Hug', 'Wash', 'Give away', 'Name it'] },
      { e: '🌼', name: 'flower', opts: ['Smell', 'Water', 'Pick', 'Plant'] },
    ];
    let n = 0, want = null;
    area.innerHTML = '<div class="gm-rc"></div>';
    const wrap = area.firstChild;
    const next = () => {
      const t = r.pick(THINGS);
      want = r.pick(t.opts);
      wrap.innerHTML = `<div class="gm-rthing">${t.e}</div>`;
      say(`**Right-click** the ${t.name} and choose **${want}**.`);
      const el = wrap.firstChild;
      el.addEventListener('contextmenu', e => {
        e.preventDefault();
        wrap.querySelector('.gm-menu')?.remove();
        const m = h(`<div class="gm-menu">${t.opts.map(o => `<div class="mitem">${o}</div>`).join('')}</div>`);
        const ar = wrap.getBoundingClientRect();
        m.style.left = e.clientX - ar.left + 'px'; m.style.top = e.clientY - ar.top + 'px';
        wrap.appendChild(m);
        m.addEventListener('click', ev => {
          const it = ev.target.closest('.mitem');
          if (!it) return;
          m.remove();
          if (it.textContent === want) { n++; count(n, goal); if (n >= goal) finish({ goal, msg: 'You are a right-click expert!' }); else { say('Yes!'); setTimeout(next, 600); } }
          else { miss(); say(`That was **${it.textContent}**. Right-click again and choose **${want}**.`); }
        });
      });
      el.addEventListener('click', () => { miss(); say(`That was a left-click. Use the **right** button on the mouse, then choose **${want}**.`); });
    };
    wrap.addEventListener('pointerdown', e => { if (!e.target.closest('.gm-menu')) wrap.querySelector('.gm-menu')?.remove(); });
    next();
    count(0, goal);
  },

  letters({ area, say, count, finish, miss, r, level, onKey }) {
    const pools = ['asdfjkl', 'asdfghjkl', 'qwertyuiopasdfghjkl', 'abcdefghijklmnopqrstuvwxyz', 'abcdefghijklmnopqrstuvwxyz0123456789', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz.,?!@'];
    const pool = pools[Math.min(pools.length - 1, level - 1)];
    const goal = 10 + level * 2;
    let n = 0, cur = '';
    area.innerHTML = '<div class="gm-key"><div class="gm-cap"></div><div class="gm-hint"></div></div>';
    const next = () => {
      cur = r.pick([...pool]);
      area.querySelector('.gm-cap').textContent = cur === ' ' ? 'Space' : cur;
      area.querySelector('.gm-hint').innerHTML = /[A-Z]/.test(cur) ? formatSay('A capital letter: hold [Shift] and press the letter.') : /[@!?]/.test(cur) ? formatSay('Hold [Shift] and press the key with this sign on top.') : '';
    };
    onKey(e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      e.preventDefault();
      if (e.key === cur) {
        n++; count(n, goal);
        const c = area.querySelector('.gm-cap'); c.classList.remove('good'); void c.offsetWidth; c.classList.add('good');
        if (n >= goal) finish({ goal, msg: `You found ${goal} keys!` }); else next();
      } else {
        miss();
        if (e.key.toLowerCase() === cur.toLowerCase()) say('Right letter! For a capital, hold [Shift] while you press it.');
        else say(`That was **${e.key}**. Look for **${cur}**.`);
      }
    });
    next();
    count(0, goal);
  },

  typeline({ area, say, count, finish, miss, r, level, onKey }) {
    const LINES = [
      ['milk', 'bread', 'eggs', 'tea', 'jam', 'cat', 'sun', 'hello'],
      ['buy milk', 'call Ana', 'see you soon', 'good morning', 'thank you'],
      ['Buy bread and milk.', 'Call the doctor on Monday.', 'Water the flowers.', 'Happy birthday, Marko!'],
      ['Dinner is at 6:00 on Sunday.', 'The bus leaves at 7:15 tomorrow.', 'Please bring 2 bags of apples.', 'My phone number is 555-0123.'],
    ];
    const set = LINES[Math.min(LINES.length - 1, Math.floor((level - 1) / 2))];
    const goal = 4 + Math.min(4, level);
    let n = 0, target = '', typed = '';
    area.innerHTML = '<div class="gm-type"><div class="gm-target"></div><div class="gm-typed"></div></div>';
    const render = () => {
      area.querySelector('.gm-target').innerHTML = [...target].map((ch, i) => `<span class="${i < typed.length ? (typed[i] === ch ? 'ok' : 'bad') : i === typed.length ? 'cur' : ''}">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('');
      area.querySelector('.gm-typed').innerHTML = esc(typed) + '<i class="gm-caret"></i>';
    };
    const next = () => { target = r.pick(set); typed = ''; render(); };
    onKey(e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') { e.preventDefault(); typed = typed.slice(0, -1); render(); return; }
      if (e.key === 'Enter') { e.preventDefault(); if (typed !== target) say('Not quite yet. Check the red letters and use [Backspace] to fix them.'); return; }
      if (e.key.length !== 1) return;
      e.preventDefault();
      typed += e.key;
      if (typed[typed.length - 1] !== target[typed.length - 1]) { miss(); say('Oops, a red letter! Press [Backspace] to remove it.'); }
      render();
      if (typed === target) {
        n++; count(n, goal);
        if (n >= goal) finish({ goal, msg: 'Lovely typing!' });
        else { say('Perfect! Here is the next one.'); setTimeout(next, 500); }
      }
    });
    next();
    count(0, goal);
  },

  shortcuts({ area, say, count, finish, miss, r, level, onKey }) {
    const ALL = [
      ['c', 'Copy'], ['v', 'Paste'], ['x', 'Cut'], ['z', 'Undo'], ['a', 'Select all'], ['s', 'Save'], ['p', 'Print'], ['y', 'Redo'], ['n', 'New'], ['o', 'Open'], ['f', 'Find'],
    ];
    const pool = ALL.slice(0, Math.min(ALL.length, 3 + level));
    const goal = 6 + Math.min(6, level);
    let n = 0, cur;
    area.innerHTML = '<div class="gm-sc"><div class="gm-scwhat"></div><div class="gm-sckeys"></div></div>';
    const next = () => {
      cur = r.pick(pool);
      area.querySelector('.gm-scwhat').textContent = cur[1];
      area.querySelector('.gm-sckeys').innerHTML = formatSay(`[Ctrl+${cur[0].toUpperCase()}]`);
      say(`Hold down [Ctrl], then tap [${cur[0].toUpperCase()}].`);
    };
    onKey(e => {
      if (['Control', 'Meta', 'Shift', 'Alt'].includes(e.key)) return;
      e.preventDefault();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === cur[0]) {
        n++; count(n, goal);
        if (n >= goal) finish({ goal, msg: 'You know your shortcuts!' }); else next();
      } else if (!(e.ctrlKey || e.metaKey)) { miss(); say(`Remember to **hold** [Ctrl] first, then tap [${cur[0].toUpperCase()}].`); }
      else { miss(); say(`That was [Ctrl+${e.key.toUpperCase()}]. For **${cur[1]}** use [Ctrl+${cur[0].toUpperCase()}].`); }
    });
    next();
    count(0, goal);
  },

  scroll({ area, say, count, finish, miss, r, level }) {
    const goal = Math.min(4, 1 + Math.ceil(level / 3));
    const rows = 14 + level * 4;
    const hidden = r.sample(PHOTO_ARTS, goal);
    const fillers = ['Grocery list', 'Weather', 'Garden tips', 'Recipes', 'Family news', 'Bus times', 'Library hours', 'Birthday ideas', 'Crossword', 'Fun facts', 'Walking routes', 'Tea time'];
    const spots = r.sample([...Array(rows).keys()].slice(5), goal);
    let found = 0, idx = 0;
    area.innerHTML = `<div class="gm-scroll">${Array.from({ length: rows }, (_, i) => spots.includes(i)
      ? `<div class="gm-row pic" data-art="${hidden[spots.indexOf(i)]}">${art(hidden[spots.indexOf(i)], 180, 135)}</div>`
      : `<div class="gm-row"><b>${fillers[i % fillers.length]}</b><span>Keep scrolling down…</span></div>`).join('')}<div class="gm-row end">The end of the page</div></div>`;
    const NAMES = { beach: 'beach', mountains: 'mountains', flowers: 'flowers', cat: 'cat', dog: 'dog', birthday: 'birthday cake', family: 'family', lake: 'lake', garden: 'garden', city: 'city', cake: 'cake', sunset: 'sunset' };
    const ask = () => say(`Scroll down and click the picture of the **${NAMES[hidden[idx]]}**.`);
    area.querySelector('.gm-scroll').addEventListener('click', e => {
      const p = e.target.closest('.gm-row.pic');
      if (!p) return;
      if (p.dataset.art === hidden[idx]) {
        p.classList.add('found');
        found++; idx++; count(found, goal);
        if (found >= goal) finish({ goal: 3, msg: 'You found them all!' });
        else ask();
      } else { miss(); say(`That is a different picture. Keep looking for the **${NAMES[hidden[idx]]}**.`); }
    });
    ask();
    count(0, goal);
  },

  select({ area, say, count, finish, miss, r, level }) {
    const TEXT = 'On Saturday morning we walked to the farmers market. We bought fresh bread, red apples, sweet honey and a bunch of yellow flowers for the kitchen table. Then we had coffee in the sunny garden.';
    const singles = ['Saturday', 'market', 'bread', 'honey', 'flowers', 'kitchen', 'coffee', 'garden'];
    const phrases = ['red apples', 'sweet honey', 'fresh bread', 'yellow flowers', 'sunny garden', 'farmers market'];
    const goal = 4 + Math.min(3, Math.floor(level / 2));
    const targets = r.sample(level <= 3 ? singles : [...singles, ...phrases, ...phrases], goal);
    let n = 0;
    area.innerHTML = `<div class="gm-sel"><p>${TEXT}</p><button class="btn default gm-check">Done</button></div>`;
    const ask = () => say(targets[n].includes(' ') ? `Highlight the words **${targets[n]}**: press and drag across them.` : `Highlight the word **${targets[n]}**: double-click it.`);
    const check = () => {
      const s = window.getSelection().toString().trim().replace(/[.,]$/, '');
      if (!s) return;
      if (s.toLowerCase() === targets[n].toLowerCase()) {
        n++; count(n, goal);
        window.getSelection().removeAllRanges();
        if (n >= goal) finish({ goal, msg: 'Great highlighting!' }); else ask();
      } else if (s.length > 1) { miss(); say(`You highlighted "**${s.slice(0, 30)}**". Try again: **${targets[n]}**.`); }
    };
    area.querySelector('p').addEventListener('mouseup', () => setTimeout(check, 30));
    area.querySelector('p').addEventListener('dblclick', () => setTimeout(check, 30));
    area.querySelector('.gm-check').onclick = check;
    ask();
    count(0, goal);
  },
};
