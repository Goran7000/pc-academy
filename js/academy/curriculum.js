// The 180-day plan: 9 chapters. Each day is about 10 minutes: a warm-up game, a new lesson,
// and practice of something learned before. Every 6th day is a story mission or treasure hunt.
import { rng } from '../util.js';
import { A } from './activities.js';
import { GAMES } from './games.js';

export const CHAPTERS = [
  { n: 1, name: 'First Steps', sub: 'Mouse, desktop and windows', from: 1, to: 20, color: '#4dabf7', icon: '🖱️',
    games: ['balloons', 'gifts', 'sort', 'rightclick', 'letters', 'scroll'],
    lessons: ['click-icons', 'dbl-open', 'win-buttons', 'desk-intro', 'win-move', 'start-apps', 'right-click', 'drag-icons', 'keyboard-notepad', 'two-windows', 'calc-use', 'show-desktop', 'scroll-read'],
    missions: ['m-morning'] },
  { n: 2, name: 'Files & Folders', sub: 'File Explorer, folders, the Recycle Bin', from: 21, to: 40, color: '#ffa94d', icon: '📁',
    games: ['gifts', 'sort', 'rightclick', 'letters', 'select'],
    lessons: ['ex-open', 'ex-into', 'ex-newfolder', 'ex-rename', 'ex-delete-restore', 'ex-views', 'ex-newfolder-ribbon', 'ex-crumbs', 'desk-folder', 'ex-search', 'start-search-file'],
    missions: ['hunt-nested', 'm-album', 'hunt-bin'] },
  { n: 3, name: 'Notes & Copying', sub: 'Notepad, copy, cut, paste, moving files', from: 41, to: 60, color: '#69db7c', icon: '📝',
    games: ['typeline', 'select', 'shortcuts', 'sort'],
    lessons: ['np-write-save', 'np-open', 'txt-select', 'txt-copy-paste', 'np-open-dialog', 'txt-cut-paste', 'txt-undo', 'file-copy', 'file-move', 'file-drag', 'file-multi', 'file-desktop'],
    missions: ['m-recipes', 'hunt-downloads', 'hunt-search'] },
  { n: 4, name: 'The Internet', sub: 'Firefox, websites, downloads', from: 61, to: 80, color: '#ff8787', icon: '🌐',
    games: ['scroll', 'typeline', 'shortcuts', 'select'],
    lessons: ['ff-open-address', 'ff-links-back', 'ff-search', 'ff-tabs', 'ff-bookmark', 'ff-download', 'ff-saveimage', 'ff-copy-text', 'ff-zoom', 'ff-form', 'ff-print'],
    missions: ['m-weekend', 'hunt-downloads', 'm-weekend'] },
  { n: 5, name: 'Meet Claude', sub: 'Asking an AI helper, copying answers', from: 81, to: 100, color: '#d97757', icon: '✳️',
    games: ['typeline', 'shortcuts', 'select'],
    lessons: ['cl-ask', 'cl-copy-notepad', 'cl-newchat', 'cl-select-part', 'cl-fix', 'cl-summary'],
    missions: ['m-trip', 'm-recipes', 'm-trip'] },
  { n: 6, name: 'Writing with Word', sub: 'Letters, cards and invitations', from: 101, to: 125, color: '#4c6ef5', icon: '📄',
    games: ['typeline', 'shortcuts', 'select'],
    lessons: ['wd-type', 'wd-bold', 'wd-size-font', 'wd-align', 'wd-color', 'wd-bullets', 'wd-styles', 'wd-save', 'wd-open', 'wd-picture', 'wd-table', 'wd-claude', 'wd-to-claude', 'wd-print'],
    missions: ['m-invitation', 'm-trip', 'm-invitation', 'hunt-search'] },
  { n: 7, name: 'Numbers with Excel', sub: 'Lists, sums and budgets', from: 126, to: 150, color: '#2f9e44', icon: '📊',
    games: ['typeline', 'shortcuts', 'sort'],
    lessons: ['xl-type', 'xl-sum', 'xl-autosum', 'xl-fill', 'xl-format', 'xl-colwidth', 'xl-save', 'xl-chart', 'xl-claude', 'xl-to-claude', 'xl-print'],
    missions: ['m-budget', 'm-invitation', 'm-budget', 'hunt-nested'] },
  { n: 8, name: 'Printing & Scanning', sub: 'Printers, PDFs, the scanner, photos', from: 151, to: 170, color: '#7950f2', icon: '🖨️',
    games: ['shortcuts', 'select', 'typeline', 'sort'],
    lessons: ['pr-notepad', 'pr-default', 'pr-copies', 'pr-pdf', 'pr-add', 'ph-view', 'sc-first', 'sc-pdf', 'sc-photo', 'sc-rename', 'sc-word', 'bg-set'],
    missions: ['m-recipe-binder', 'm-budget', 'm-recipe-binder'] },
  { n: 9, name: 'Expert', sub: 'Putting it all together', from: 171, to: 180, color: '#e8590c', icon: '🏆',
    games: ['shortcuts', 'typeline', 'select', 'scroll'],
    lessons: [],
    missions: ['m-doctor', 'm-final'] },
];
export const TOTAL_DAYS = 180;
export const chapterOf = d => CHAPTERS.find(c => d >= c.from && d <= c.to) || CHAPTERS[CHAPTERS.length - 1];
export const helpFor = d => (d <= 60 ? 1 : d <= 120 ? 2 : 3);
export const gameLevel = d => Math.min(10, 1 + Math.floor((d - 1) / 18));

// Lessons the learner has met before day d (for practice).
function learnedBefore(d) {
  const out = ['click-icons', 'dbl-open'];
  for (let x = 1; x < d; x++) { const p = basePlan(x); if (p.newLesson) out.push(p.newLesson); }
  return [...new Set(out)];
}

const missionDay = d => d % 6 === 0 || d === 180;
// Which new lesson (if any) a day introduces, by counting the non-mission days in its chapter.
function basePlan(d) {
  if (d === 1) return { newLesson: 'hello' };
  const ch = chapterOf(d);
  if (missionDay(d)) return { mission: true };
  let k = 0;
  for (let x = ch.from; x < d; x++) if (!missionDay(x) && x !== 1) k++;
  return { newLesson: ch.lessons[k] || null };
}

const ITEM_LABEL = { game: 'Warm-up game', new: 'New lesson', practice: 'Practice', mission: 'Story mission', hunt: 'Treasure hunt', review: 'Review' };

export function planDay(d) {
  const ch = chapterOf(d);
  const r = rng(d * 7919);
  const help = helpFor(d);
  const lvl = gameLevel(d);
  const items = [];
  const k = d - ch.from;
  const game = d <= 6 ? ['balloons', 'gifts', 'sort', 'rightclick', 'letters', 'scroll'][d - 1] : ch.games[k % ch.games.length];
  if (d === 1) {
    items.push({ type: 'act', id: 'hello', role: 'new', help: 1 });
    items.push({ type: 'game', id: 'balloons', level: 1, role: 'game' });
    items.push({ type: 'game', id: 'gifts', level: 1, role: 'game' });
    return finalize(d, ch, items);
  }
  items.push({ type: 'game', id: game, level: lvl, role: 'game' });
  if (d === 180) {
    items.push({ type: 'act', id: 'm-final', role: 'mission', help: 3 });
    return finalize(d, ch, items);
  }
  const base = basePlan(d);
  const learned = learnedBefore(d);
  if (base.mission) {
    const nth = Math.floor(k / 6);
    const pool = ch.missions;
    const id = pool[nth % pool.length];
    items.push({ type: 'act', id, role: A[id]?.kind === 'hunt' ? 'hunt' : 'mission', help: Math.min(3, help + (A[id]?.mode === 'goals' ? 0 : 0)) });
    if (d <= 20) items.push({ type: 'act', id: r.pick(learned.filter(x => x !== 'hello')), role: 'practice', help: 1 });
    return finalize(d, ch, items);
  }
  if (base.newLesson) items.push({ type: 'act', id: base.newLesson, role: 'new', help });
  // Practice: something from before, mostly recent, sometimes from much earlier (mixing topics).
  const pick = () => {
    const pool = learned.filter(x => x !== base.newLesson && x !== 'hello');
    if (!pool.length) return null;
    return r.chance(0.6) ? r.pick(pool.slice(-6)) : r.pick(pool);
  };
  const p1 = pick();
  if (p1) items.push({ type: 'act', id: p1, role: 'practice', help: d <= 20 ? 1 : Math.min(3, help + 1) });
  if (!base.newLesson) {
    // Expert days and chapter catch-up days: a second practice or a mission from earlier.
    if (ch.n === 9 || r.chance(0.5)) {
      let earlier = CHAPTERS.filter(c => c.n < ch.n || ch.n === 9).flatMap(c => c.missions).filter(id => id !== 'm-final');
      if (!earlier.length) earlier = ch.missions;
      const m = d === 174 ? 'm-doctor' : r.pick(earlier);
      items.push({ type: 'act', id: m, role: A[m]?.kind === 'hunt' ? 'hunt' : 'mission', help: 3 });
    } else {
      const p2 = pick();
      if (p2 && p2 !== p1) items.push({ type: 'act', id: p2, role: 'practice', help: Math.min(3, help + 1) });
    }
  }
  return finalize(d, ch, items);
}

function finalize(d, ch, items) {
  items.forEach((it, i) => {
    it.seed = d * 100 + i;
    it.label = ITEM_LABEL[it.role] || '';
    it.title = it.type === 'game' ? GAMES[it.id].title : A[it.id]?.title || it.id;
    it.intro = it.type === 'game' ? GAMES[it.id].intro : A[it.id]?.intro || '';
  });
  const nw = items.find(i => i.role === 'new' || i.role === 'mission' || i.role === 'hunt');
  return { day: d, chapter: ch, items, title: nw ? nw.title : 'Practice day' };
}

// After 3+ days away: a gentle review of the last things learned, before moving on.
export function planReview(lastDay) {
  const d = Math.max(1, lastDay);
  const ch = chapterOf(d);
  const learned = learnedBefore(d + 1).filter(x => x !== 'hello');
  const items = [{ type: 'game', id: ch.games[0], level: Math.max(1, gameLevel(d) - 1), role: 'game' }];
  learned.slice(-2).forEach(id => items.push({ type: 'act', id, role: 'review', help: Math.max(1, helpFor(d) - 1) }));
  const plan = finalize(d, ch, items);
  plan.title = 'Welcome back! A quick review';
  plan.review = true;
  return plan;
}

// Sanity check used during development: every planned activity exists.
export function checkPlan() {
  const missing = new Set();
  for (let d = 1; d <= TOTAL_DAYS; d++) planDay(d).items.forEach(it => { if (it.type === 'act' && !A[it.id]) missing.add(it.id); if (it.type === 'game' && !GAMES[it.id]) missing.add('game:' + it.id); });
  return [...missing];
}
