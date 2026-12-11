// Text editing that behaves like Windows on any device: Ctrl+C/X/V/A/Z/Y and the right-click menu.
// iPads use Cmd for these by default, so the game handles Ctrl itself with its own clipboard.
import { bus, clipboard } from './core.js';
import { showMenu } from './ui.js';

export const isEditable = el => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|url|number|password|)$/i.test(el.type)) || el.isContentEditable);

export function selectedText(el) {
  if (!el) return { text: '', html: '' };
  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
    return { text: el.value.substring(el.selectionStart, el.selectionEnd), html: '' };
  }
  const sel = window.getSelection();
  if (!sel.rangeCount || sel.isCollapsed) return { text: '', html: '' };
  const div = document.createElement('div');
  div.appendChild(sel.getRangeAt(0).cloneContents());
  return { text: sel.toString(), html: div.innerHTML };
}

function insertText(el, text) {
  el.focus();
  let ok = false;
  try { ok = document.execCommand('insertText', false, text); } catch {}
  if (!ok && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) {
    el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

export function copy(el, from, cut = false) {
  const { text, html } = selectedText(el);
  if (!text) return false;
  clipboard.setText(text, html, from);
  if (cut) {
    el.focus();
    let ok = false;
    try { ok = document.execCommand('delete'); } catch {}
    if (!ok && (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')) {
      el.setRangeText('', el.selectionStart, el.selectionEnd, 'end');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    bus.emit('clip:cut', { text, from });
  }
  return true;
}

export function paste(el, from, { rich = false } = {}) {
  const d = clipboard.data;
  if (!d || d.kind !== 'text') return false;
  if (rich && el.isContentEditable && d.html) {
    el.focus();
    document.execCommand('insertHTML', false, d.html);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    insertText(el, el.tagName === 'INPUT' ? d.text.replace(/\s*\n\s*/g, ' ') : d.text);
  }
  bus.emit('clip:paste', { text: d.text, to: from, src: d.from });
  return true;
}

export function selectAll(el) {
  el.focus();
  if (el.select) el.select();
  else document.execCommand('selectAll');
  bus.emit('edit:selectall', {});
}

export function undo(el) { el?.focus(); document.execCommand('undo'); bus.emit('edit:undo', {}); }
export function redo(el) { el?.focus(); document.execCommand('redo'); bus.emit('edit:redo', {}); }

// Standard editing keys for a text area. Returns true when handled.
export function handleEditKeys(e, el, from, opts = {}) {
  if (!el || !(e.ctrlKey || e.metaKey) || e.altKey) return false;
  const k = e.key.toLowerCase();
  if (k === 'c') { copy(el, from); return true; }
  if (k === 'x') { copy(el, from, true); return true; }
  if (k === 'v') { paste(el, from, opts); return true; }
  if (k === 'a') { selectAll(el); return true; }
  if (k === 'z' && !e.shiftKey) { undo(el); return true; }
  if (k === 'y' || (k === 'z' && e.shiftKey)) { redo(el); return true; }
  return false;
}

// Right-click menu for a text area (Undo, Cut, Copy, Paste, Delete, Select All).
export function textMenu(e, el, from, opts = {}) {
  e.preventDefault();
  const has = !!selectedText(el).text;
  const canPaste = clipboard.data?.kind === 'text';
  showMenu(e.clientX, e.clientY, [
    { id: 'undo', label: 'Undo', shortcut: 'Ctrl+Z', action: () => undo(el) },
    '-',
    { id: 'cut', label: 'Cut', shortcut: 'Ctrl+X', disabled: !has, action: () => copy(el, from, true) },
    { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C', disabled: !has, action: () => copy(el, from) },
    { id: 'paste', label: 'Paste', shortcut: 'Ctrl+V', disabled: !canPaste, action: () => paste(el, from, opts) },
    { id: 'delete', label: 'Delete', shortcut: 'Del', disabled: !has, action: () => { el.focus(); document.execCommand('delete'); } },
    '-',
    { id: 'selectall', label: 'Select All', shortcut: 'Ctrl+A', action: () => selectAll(el) },
    ...(opts.extra || []),
  ], { kind: 'text:' + from });
}

// Native copy/paste (e.g. the iPad's own edit menu) keeps working with the game clipboard.
export function installNativeClipboardBridge() {
  document.addEventListener('copy', e => {
    const el = document.activeElement;
    const { text, html } = selectedText(isEditable(el) ? el : document.body);
    const t = text || window.getSelection().toString();
    if (t) clipboard.setText(t, html, el?.closest?.('[data-app]')?.dataset.app || 'page');
  });
  document.addEventListener('cut', e => {
    const el = document.activeElement;
    const { text, html } = selectedText(el);
    if (text) clipboard.setText(text, html, el?.closest?.('[data-app]')?.dataset.app || 'page');
  });
  document.addEventListener('paste', e => {
    const el = document.activeElement;
    if (!isEditable(el) || clipboard.data?.kind !== 'text') return;
    e.preventDefault();
    paste(el, el.closest('[data-app]')?.dataset.app || 'page', { rich: el.isContentEditable && el.dataset.rich === '1' });
  });
}
