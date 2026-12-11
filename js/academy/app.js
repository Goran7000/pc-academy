// PC Academy screens: sign-in, the 180-day journey map, running a day, pausing, results.
import { bus, fs } from '../os/core.js';
import { closeAll } from '../os/wm.js';
import { closeMenus } from '../os/ui.js';
import { shell } from '../os/shell.js';
import { toggleDesk } from '../os/desk.js';
import { applyTextSize, TEXT_SIZES } from '../apps/settings.js';
import { h, esc, rng, todayStr, daysBetween } from '../util.js';
import { PROFILES, cloud, onSync, restoreSession, signIn, signOut, loadProgress, saveProgress } from './store.js';
import { CHAPTERS, TOTAL_DAYS, planDay, planReview, chapterOf, checkPlan } from './curriculum.js';
import { A } from './activities.js';
import { playGame } from './games.js';
import { runActivity, stopRunning, coachFace, formatSay } from './coach.js';
import { setupComputer } from './lib.js';

let progress = null;
let profile = null;
const screen = () => document.getElementById('academy');
const stars = n => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));

/* ---------------- Start ---------------- */
export async function startAcademy() {
  if (location.search.includes('check')) console.log('Missing activities:', checkPlan());
  onSync(s => { const el = document.querySelector('.ac-sync'); if (el) el.textContent = { saving: 'Saving…', saved: '✓ Saved online', offline: '⚠ Saved on this device only', local: '✓ Saved on this device' }[s] || ''; });
  bus.on('settings:textsize', e => { if (progress && progress.textSize !== e.size) { progress.textSize = e.size; saveProgress(progress); } });
  setInterval(tickTime, 10000);
  showLoading('Opening PC Academy…');
  let id = null;
  try { id = await restoreSession(); } catch (e) { console.warn(e); }
  if (id && PROFILES.some(p => p.id === id)) await enter(id);
  else showLogin();
}

function showLoading(text) {
  document.body.classList.remove('in-os');
  screen().innerHTML = `<div class="ac-loading"><div class="ac-spin"></div><p>${esc(text)}</p></div>`;
}

/* ---------------- Sign in ---------------- */
function showLogin(err) {
  document.body.classList.remove('in-os');
  applyTextSize(125);
  screen().innerHTML = `<div class="ac-login">
    <div class="ac-logo"><span class="ac-logo-win"><i></i><i></i><i></i><i></i></span><div><h1>PC Academy</h1><p>From your first click to computer expert, 10 minutes a day.</p></div></div>
    <h2>Who is learning today?</h2>
    <div class="ac-profiles">${PROFILES.map(p => `<button class="ac-prof" data-id="${p.id}"><span class="ac-av" style="background:${p.color}">${p.name[0]}</span><b>${p.name}</b></button>`).join('')}</div>
    <div class="ac-pass hidden"><label>Password for <b class="ac-who"></b></label>
      <div class="ac-passrow"><input type="password" class="ac-pw" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false"><button class="ac-btn primary ac-go">Open</button></div>
      <label class="ac-show"><input type="checkbox" class="ac-showpw"> Show password</label>
      <div class="ac-err">${err ? esc(err) : ''}</div></div>
    ${cloud ? '' : '<p class="ac-note">Progress is saved on this device.</p>'}</div>`;
  let who = null;
  const pass = screen().querySelector('.ac-pass'), pw = screen().querySelector('.ac-pw');
  screen().querySelectorAll('.ac-prof').forEach(b => b.onclick = () => {
    who = b.dataset.id;
    screen().querySelectorAll('.ac-prof').forEach(x => x.classList.toggle('sel', x === b));
    pass.classList.remove('hidden');
    screen().querySelector('.ac-who').textContent = PROFILES.find(p => p.id === who).name;
    pw.value = ''; pw.focus();
  });
  screen().querySelector('.ac-showpw').onchange = e => { pw.type = e.target.checked ? 'text' : 'password'; };
  const go = async () => {
    if (!who || !pw.value) return;
    const btn = screen().querySelector('.ac-go');
    btn.disabled = true; btn.textContent = 'Opening…';
    try { await signIn(who, pw.value.trim()); await enter(who); }
    catch (e) { btn.disabled = false; btn.textContent = 'Open'; screen().querySelector('.ac-err').textContent = e.message === 'Wrong password' ? 'That password is not right. Please try again.' : e.message; pw.select(); }
  };
  screen().querySelector('.ac-go').onclick = go;
  pw.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}

async function enter(id) {
  showLoading('Loading your progress…');
  profile = PROFILES.find(p => p.id === id);
  progress = await loadProgress(id);
  applyTextSize(progress.textSize || 125);
  showMap();
}

/* ---------------- Time ---------------- */
function tickTime() {
  if (!progress || !document.body.classList.contains('in-os') || document.hidden) return;
  const t = todayStr();
  progress.secs[t] = (progress.secs[t] || 0) + 10;
  progress.totalSec = (progress.totalSec || 0) + 10;
}
const minutesToday = () => Math.floor((progress.secs[todayStr()] || 0) / 60);
const needsReview = () => progress.done > 0 && progress.lastDate && daysBetween(progress.lastDate, todayStr()) >= 3 && progress.reviewedOn !== todayStr();
const nextDay = () => Math.min(TOTAL_DAYS, progress.done + 1);
const totalStars = () => Object.values(progress.days).reduce((a, d) => a + (d.stars || 0), 0);

/* ---------------- Journey map ---------------- */
function showMap() {
  document.body.classList.remove('in-os');
  const nd = nextDay();
  const finished = progress.done >= TOTAL_DAYS;
  const review = needsReview();
  const plan = review ? planReview(progress.done) : planDay(nd);
  const resume = progress.resume && !progress.resume.replay && ((review && progress.resume.review) || (!review && progress.resume.day === nd && !progress.resume.review)) ? progress.resume : null;
  const mins = minutesToday();
  screen().innerHTML = `<div class="ac-map">
    <header class="ac-top"><span class="ac-logo-win small"><i></i><i></i><i></i><i></i></span><b class="ac-brand">PC Academy</b>
      <span class="ac-hello">Hello, <b>${esc(profile.name)}</b>!</span><span class="ac-sp"></span>
      <span class="ac-stat">★ ${totalStars()}</span><span class="ac-stat">Day ${Math.min(progress.done, TOTAL_DAYS)} of ${TOTAL_DAYS}</span>
      <span class="ac-size" title="Text size">${TEXT_SIZES.slice(0, 3).map((s, i) => `<button class="ac-tsz ${progress.textSize === s ? 'sel' : ''}" data-s="${s}" style="font-size:${0.85 + i * 0.2}em">A</button>`).join('')}</span>
      <span class="ac-sync"></span><button class="ac-btn ghost ac-out">Sign out</button></header>
    <section class="ac-today">
      <div class="ac-face">${coachFace}</div>
      <div class="ac-tinfo">${finished ? `<h2>You finished all ${TOTAL_DAYS} days! 🏆</h2><p>You are a computer expert. Pick any day below to practise again.</p>`
        : `<div class="ac-kicker">${review ? 'Welcome back! It has been a few days.' : `Chapter ${plan.chapter.n}: ${esc(plan.chapter.name)}`}</div>
        <h2>${review ? 'A quick review first' : `Day ${nd}: ${esc(plan.title)}`}</h2>
        <ol class="ac-plan">${plan.items.map((it, i) => `<li class="${resume && i < resume.idx ? 'done' : ''}"><span class="ac-lbl">${esc(it.label)}</span>${esc(it.title)}</li>`).join('')}</ol>
        <div class="ac-mins"><div class="ac-bar"><i style="width:${Math.min(100, mins * 10)}%"></i></div><span>${mins >= 10 ? `${mins} minutes today. Wonderful!` : `${mins} of 10 minutes today`}</span></div>
        <div class="ac-actions"><button class="ac-btn primary big ac-start">${resume ? '▶ Continue' : '▶ Start'}</button></div>`}</div>
    </section>
    <section class="ac-journey">${CHAPTERS.map(ch => `<div class="ac-ch ${nd >= ch.from ? '' : 'locked'}" style="--c:${ch.color}">
        <div class="ac-chhead"><span class="ac-chicon">${ch.icon}</span><div><b>Chapter ${ch.n}: ${esc(ch.name)}</b><small>${esc(ch.sub)} · Days ${ch.from}–${ch.to}</small></div></div>
        <div class="ac-days">${Array.from({ length: ch.to - ch.from + 1 }, (_, i) => { const d = ch.from + i; const st = progress.days[d]; const cls = st ? 'done' : d === nd && !finished ? 'now' : 'locked';
          return `<button class="ac-day ${cls} ${d % 6 === 0 || d === 180 ? 'mission' : ''}" data-d="${d}" ${cls === 'locked' ? 'disabled' : ''} title="Day ${d}"><span>${d}</span>${st ? `<i>${stars(st.stars)}</i>` : d === nd && !finished ? '<i>Today</i>' : ''}</button>`; }).join('')}</div></div>`).join('')}</section>
  </div>`;
  const s = screen();
  s.querySelector('.ac-out').onclick = async () => { await saveProgress(progress); await signOut(); progress = null; showLogin(); };
  s.querySelectorAll('.ac-tsz').forEach(b => b.onclick = () => { progress.textSize = +b.dataset.s; applyTextSize(progress.textSize); saveProgress(progress); showMap(); });
  s.querySelector('.ac-start')?.addEventListener('click', () => runDay(plan, resume ? resume.idx : 0));
  s.querySelectorAll('.ac-day.done, .ac-day.now').forEach(b => b.onclick = () => {
    const d = +b.dataset.d;
    if (d === nd && !finished) return runDay(plan, resume ? resume.idx : 0);
    confirmBox(`Practise Day ${d} again?`, 'This won\'t change your progress. It\'s just for practice.', ['Practise', 'Cancel']).then(a => { if (a === 'Practise') runDay(planDay(d), 0, { replay: true }); });
  });
  s.scrollTop = 0;
  saveProgress(progress);
}

function confirmBox(title, text, buttons) {
  return new Promise(res => {
    const ov = h(`<div class="ac-modal"><div class="ac-card"><div class="ac-face">${coachFace}</div><h2>${esc(title)}</h2><p>${formatSay(text)}</p><div class="ac-actions">${buttons.map((b, i) => `<button class="ac-btn ${i === 0 ? 'primary' : ''}" data-b="${esc(b)}">${esc(b)}</button>`).join('')}</div></div></div>`);
    document.body.appendChild(ov);
    ov.querySelectorAll('button').forEach(b => b.onclick = () => { ov.remove(); res(b.dataset.b); });
  });
}

/* ---------------- Running a day ---------------- */
function enterOS() { document.body.classList.add('in-os'); screen().innerHTML = ''; }

function pauseMenu({ canSkip }) {
  return new Promise(res => {
    closeMenus();
    const ov = h(`<div class="ac-modal pause"><div class="ac-card"><div class="ac-face">${coachFace}</div><h2>Paused</h2><p>Take your time. What would you like to do?</p>
      <div class="ac-vbtns"><button class="ac-btn primary big" data-c="continue">▶ Continue</button>
      ${canSkip ? '<button class="ac-btn" data-c="skip">Skip this step</button>' : '<button class="ac-btn" data-c="skipall">Skip this part</button>'}
      <button class="ac-btn" data-c="restart">↺ Start this part again</button>
      <button class="ac-btn" data-c="leave">🚪 Leave for now (your place is saved)</button></div></div></div>`);
    document.body.appendChild(ov);
    shell.locked = true;
    ov.querySelectorAll('button').forEach(b => b.onclick = () => { ov.remove(); shell.locked = !!document.getElementById('game'); res(b.dataset.c); });
  });
}

function introCard(it, i, plan) {
  return new Promise(res => {
    const ov = h(`<div class="ac-modal intro"><div class="ac-card">
      <div class="ac-kicker">${plan.review ? 'Review' : `Day ${plan.day}`} · Part ${i + 1} of ${plan.items.length} · ${esc(it.label)}</div>
      <div class="ac-face">${coachFace}</div><h2>${esc(it.title)}</h2><p>${formatSay(it.intro || '')}</p>
      ${it.type === 'act' && A[it.id]?.mode === 'goals' ? '<p class="ac-small">This time you get a list of goals. Do them in any order. Press <b>Show me</b> if you need help.</p>' : it.help === 3 && it.type === 'act' ? '<p class="ac-small">You know a lot now, so the pointing hand will only come when you press <b>Show me</b>.</p>' : ''}
      <div class="ac-actions"><button class="ac-btn primary big" data-c="start">Start</button><button class="ac-btn ghost" data-c="leave">Leave for now</button></div></div></div>`);
    document.body.appendChild(ov);
    shell.locked = true;
    ov.querySelectorAll('button').forEach(b => b.onclick = () => { ov.remove(); shell.locked = false; res(b.dataset.c); });
    setTimeout(() => ov.querySelector('[data-c="start"]').focus(), 50);
  });
}

function partDone(res) {
  return new Promise(r => {
    const ov = h(`<div class="ac-toast-big"><span class="ac-stars">${stars(res.stars || 1)}</span><b>${res.skipped ? 'Skipped. That\'s okay!' : 'Well done!'}</b></div>`);
    document.body.appendChild(ov);
    setTimeout(() => { ov.remove(); r(); }, 1700);
  });
}

async function runDay(plan, startIdx = 0, { replay = false } = {}) {
  enterOS();
  const results = (!replay && progress.resume?.day === plan.day && progress.resume?.stars) ? [...progress.resume.stars] : [];
  for (let i = startIdx; i < plan.items.length; i++) {
    const it = plan.items[i];
    if (!replay) { progress.resume = { day: plan.day, idx: i, review: !!plan.review, stars: results }; saveProgress(progress); }
    const go = await introCard(it, i, plan);
    if (go === 'leave') return leave();
    setupComputer(profile.name);
    toggleDesk(false);
    let res;
    if (it.type === 'game') res = await playGame(it.id, it.level, { seed: it.seed, onPause: pauseMenu });
    else res = await runActivity(A[it.id], { help: it.help, ctx: { r: rng(it.seed), user: profile.name, help: it.help }, onPause: pauseMenu, title: `${it.label}: ${it.title}` });
    if (res.restart) { i--; continue; }
    if (!res.finished) return leave();
    results.push(res.stars || 1);
    await partDone(res);
  }
  closeAll();
  toggleDesk(false);
  const avg = Math.max(1, Math.round(results.reduce((a, b) => a + b, 0) / Math.max(1, results.length)));
  if (!replay) {
    if (plan.review) progress.reviewedOn = todayStr();
    else {
      progress.done = Math.max(progress.done, plan.day);
      progress.days[plan.day] = { stars: Math.max(avg, progress.days[plan.day]?.stars || 0), at: Date.now() };
    }
    progress.lastDate = todayStr();
    progress.resume = null;
    await saveProgress(progress);
  }
  showResult(plan, avg, replay);
}

function leave() {
  stopRunning();
  closeAll();
  toggleDesk(false);
  document.getElementById('game')?.remove();
  shell.locked = false;
  progress.lastDate = todayStr();
  saveProgress(progress);
  showMap();
}

function showResult(plan, avg, replay) {
  document.body.classList.remove('in-os');
  const final = !replay && !plan.review && plan.day === TOTAL_DAYS;
  const mins = minutesToday();
  screen().innerHTML = final ? `<div class="ac-result final"><div class="ac-cert"><div class="ac-big">🏆</div><h1>Certificate of Achievement</h1><p>This certifies that</p><h2>${esc(profile.name)}</h2>
      <p>completed all 180 days of <b>PC Academy</b> and is now a <b>computer expert</b>.</p><p class="ac-date">${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p></div>
      <div class="ac-actions"><button class="ac-btn primary big ac-back">Back to my journey</button></div></div>`
    : `<div class="ac-result"><div class="ac-face big">${coachFace}</div><div class="ac-stars big">${stars(avg)}</div>
      <h1>${plan.review ? 'Review done. Welcome back!' : replay ? `Day ${plan.day} practised!` : `Day ${plan.day} complete!`}</h1>
      <p>${mins >= 10 ? `You practised ${mins} minutes today. Wonderful!` : `You practised ${Math.max(1, mins)} minute${Math.max(1, mins) === 1 ? '' : 's'} today.`}</p>
      ${!replay && !plan.review && plan.day < TOTAL_DAYS ? `<p class="ac-small">Next time: <b>Day ${plan.day + 1}: ${esc(planDay(plan.day + 1).title)}</b></p>` : ''}
      <div class="ac-actions"><button class="ac-btn primary big ac-back">Back to my journey</button>
      ${!replay && progress.done < TOTAL_DAYS ? `<button class="ac-btn ac-more">Keep going: Day ${nextDay()}</button>` : ''}</div></div>`;
  screen().querySelector('.ac-back').onclick = showMap;
  screen().querySelector('.ac-more')?.addEventListener('click', () => runDay(planDay(nextDay())));
}
