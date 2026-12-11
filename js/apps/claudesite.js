// The practice Claude at claude.ai inside PC Academy's Firefox. Answers come from claudebrain.js.
import { bus, clipboard, fs } from '../os/core.js';
import { textMenu } from '../os/edit.js';
import { esc, h } from '../util.js';
import { respond, mdToHtml, mdToPlain } from './claudebrain.js';

const chats = []; // { id, title, msgs: [{ role, text, intent }] }
let current = null;
let n = 0;
export function resetClaude() { chats.length = 0; current = null; }
export const claudeChats = () => chats;

const SUGGEST = ['Give me a recipe for pancakes', 'Write a birthday card for my sister', 'What is a folder?', 'Make a shopping list with prices'];

function greeting() {
  const hr = new Date().getHours();
  const part = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  return `${part}, ${esc(fs.user || 'friend')}`;
}

export function mountClaude(root, { win }) {
  root.innerHTML = `<div class="cl-app" data-app="claude">
    <aside class="cl-side"><div class="cl-brand"><span class="cl-spark">✳</span> Claude</div>
      <button class="cl-new">＋ New chat</button><div class="cl-rh">Recents</div><div class="cl-recents"></div></aside>
    <main class="cl-main">
      <div class="cl-scroll"><div class="cl-thread"></div></div>
      <div class="cl-bottom">
        <div class="cl-composer"><textarea class="cl-input" rows="1" placeholder="How can I help you today?" spellcheck="false" autocorrect="off" autocapitalize="off"></textarea>
          <button class="cl-send" title="Send message" disabled>↑</button></div>
        <div class="cl-note">Practice Claude: the answers are pre-written for learning.</div>
      </div>
    </main></div>`;
  const $ = s => root.querySelector(s);
  const thread = $('.cl-thread'), input = $('.cl-input'), send = $('.cl-send'), main = $('.cl-main');
  let busy = false;

  const chat = () => chats.find(c => c.id === current);
  const renderRecents = () => {
    $('.cl-recents').innerHTML = chats.slice().reverse().map(c => `<div class="cl-recent ${c.id === current ? 'sel' : ''}" data-id="${c.id}">${esc(c.title)}</div>`).join('');
  };
  const msgHtml = (m, i) => m.role === 'user'
    ? `<div class="cl-msg user"><div class="cl-avatar">${esc((fs.user || 'U')[0])}</div><div class="cl-bubble">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`
    : `<div class="cl-msg bot" data-i="${i}"><div class="cl-md">${mdToHtml(m.text)}</div>
        <div class="cl-actions"><button class="cl-copy" data-i="${i}" title="Copy">⧉ Copy</button></div></div>`;
  const render = () => {
    const c = chat();
    main.classList.toggle('empty', !c);
    if (!c) {
      thread.innerHTML = `<div class="cl-hello"><span class="cl-spark big">✳</span> ${greeting()}</div>
        <div class="cl-chips">${SUGGEST.map(s => `<button class="cl-chip">${esc(s)}</button>`).join('')}</div>`;
    } else {
      thread.innerHTML = c.msgs.map(msgHtml).join('');
    }
    renderRecents();
    scrollDown();
  };
  const scrollDown = () => { const s = $('.cl-scroll'); s.scrollTop = s.scrollHeight; };
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(220, input.scrollHeight) + 'px'; send.disabled = !input.value.trim() || busy; };

  async function ask(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    if (!chat()) { const c = { id: 'c' + (++n), title: text.split('\n')[0].slice(0, 34), msgs: [] }; chats.push(c); current = c.id; }
    const c = chat();
    c.msgs.push({ role: 'user', text });
    input.value = '';
    grow();
    render();
    const r = respond(text);
    bus.emit('claude:ask', { prompt: text, intent: r.intent, pasted: text.includes('\n') || text.length > 140 });
    thread.insertAdjacentHTML('beforeend', '<div class="cl-msg bot thinking"><div class="cl-dots"><i></i><i></i><i></i></div></div>');
    scrollDown();
    await new Promise(res => setTimeout(res, 900));
    c.msgs.push({ role: 'bot', text: r.text, intent: r.intent });
    if (current !== c.id || !root.isConnected) { busy = false; return; }
    thread.querySelector('.thinking')?.remove();
    const el = h(msgHtml(c.msgs[c.msgs.length - 1], c.msgs.length - 1));
    const blocks = [...el.querySelector('.cl-md').children];
    blocks.forEach(b => b.classList.add('cl-hide'));
    el.querySelector('.cl-actions').classList.add('cl-hide');
    thread.appendChild(el);
    for (const b of blocks) { b.classList.remove('cl-hide'); scrollDown(); await new Promise(res => setTimeout(res, 220)); }
    el.querySelector('.cl-actions').classList.remove('cl-hide');
    scrollDown();
    busy = false;
    grow();
    bus.emit('claude:answer', { intent: r.intent, text: r.text });
  }

  send.onclick = () => ask(input.value);
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(input.value); }
  });
  input.addEventListener('contextmenu', e => { e.stopPropagation(); textMenu(e, input, 'claude'); });
  thread.addEventListener('click', e => {
    const chip = e.target.closest('.cl-chip');
    if (chip) { input.value = chip.textContent; grow(); input.focus(); bus.emit('claude:chip', { text: chip.textContent }); return; }
    const cp = e.target.closest('.cl-copy');
    if (cp) {
      const m = chat()?.msgs[+cp.dataset.i];
      if (!m) return;
      clipboard.setText(mdToPlain(m.text), mdToHtml(m.text), 'claude');
      bus.emit('claude:copy', { intent: m.intent, text: m.text });
      cp.textContent = '✓ Copied';
      cp.classList.add('done');
      setTimeout(() => { cp.textContent = '⧉ Copy'; cp.classList.remove('done'); }, 2000);
    }
  });
  $('.cl-new').onclick = () => { current = null; render(); input.focus(); bus.emit('claude:new', {}); };
  $('.cl-recents').addEventListener('click', e => {
    const it = e.target.closest('.cl-recent');
    if (it) { current = it.dataset.id; render(); bus.emit('claude:chat', { id: current }); }
  });

  render();
  grow();
  setTimeout(() => { if (!win.blockedBy) input.focus(); }, 60);
  root.claudeInput = input;
  return { input, ask };
}
