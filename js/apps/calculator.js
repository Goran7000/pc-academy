// Calculator (Standard): mouse or keyboard, Ctrl+C copies the answer, Ctrl+V pastes a number.
import { bus, clipboard } from '../os/core.js';
import { registerApp } from '../os/wm.js';
import { showMenu } from '../os/ui.js';

const KEYS = [
  ['%', 'CE', 'C', '⌫'],
  ['¹/x', 'x²', '√x', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['±', '0', '.', '='],
];
const fmt = n => {
  if (!isFinite(n)) return 'Cannot divide by zero';
  const s = String(+n.toPrecision(12));
  const [a, b] = s.split('.');
  return (+a).toLocaleString('en-US').replace(/^-0$/, '0') + (b ? '.' + b : '') ;
};

registerApp('calculator', {
  title: 'Calculator', icon: 'calculator', width: 340, height: 520, titleClass: 'calcapp', keywords: 'calculator math add numbers',
  create(win) {
    win.el.dataset.app = 'calculator';
    win.body.innerHTML = `<div class="ca-top"><span class="ca-mode">Standard</span></div>
      <div class="ca-expr"></div><div class="ca-disp">0</div>
      <div class="ca-keys">${KEYS.flat().map(k => `<button class="ca-k ${/[0-9.±]/.test(k) && k.length === 1 ? 'num' : ''} ${k === '=' ? 'eq' : ''}" data-k="${k}">${k}</button>`).join('')}</div>`;
    const disp = win.body.querySelector('.ca-disp'), exprEl = win.body.querySelector('.ca-expr');
    let cur = '0', acc = null, op = null, fresh = false, expr = '';
    const val = () => parseFloat(cur.replace(/,/g, '')) || 0;
    const show = () => {
      const s = cur.includes('.') && !fresh ? (+cur.split('.')[0]).toLocaleString('en-US') + '.' + cur.split('.')[1] : fmt(val());
      disp.textContent = cur === 'Error' ? 'Cannot divide by zero' : s;
      disp.style.fontSize = disp.textContent.length > 12 ? '1.4rem' : '';
      exprEl.textContent = expr;
    };
    const calc = (a, b, o) => o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : o === '÷' ? (b === 0 ? Infinity : a / b) : b;
    function press(k) {
      if (cur === 'Error' && k !== 'C' && k !== 'CE') { cur = '0'; acc = null; op = null; expr = ''; }
      if (/^[0-9]$/.test(k)) { if (fresh || cur === '0') { cur = k; fresh = false; } else if (cur.replace(/\D/g, '').length < 16) cur += k; }
      else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
      else if (k === '⌫') { if (!fresh) cur = cur.length > 1 ? cur.slice(0, -1) : '0'; }
      else if (k === 'CE') cur = '0';
      else if (k === 'C') { cur = '0'; acc = null; op = null; expr = ''; }
      else if (k === '±') cur = String(-val());
      else if (k === '%') cur = String(acc != null ? acc * val() / 100 : 0);
      else if (k === '¹/x') cur = val() === 0 ? 'Error' : String(1 / val());
      else if (k === 'x²') cur = String(val() * val());
      else if (k === '√x') cur = String(Math.sqrt(val()));
      else if (['+', '−', '×', '÷'].includes(k)) {
        if (op && !fresh) acc = calc(acc, val(), op); else if (acc == null || !op) acc = val();
        op = k; fresh = true; expr = `${fmt(acc)} ${k}`; cur = String(acc);
      } else if (k === '=') {
        if (op) {
          const b = val();
          const r = calc(acc, b, op);
          expr = `${fmt(acc)} ${op} ${fmt(b)} =`;
          bus.emit('calc:equals', { a: acc, b, op, result: r });
          cur = isFinite(r) ? String(r) : 'Error';
          acc = null; op = null; fresh = true;
        }
      }
      if (cur !== 'Error' && !/^-?[\d.]+(e[-+]?\d+)?$/.test(cur)) cur = '0';
      show();
      bus.emit('calc:key', { key: k, display: disp.textContent });
    }
    win.body.querySelector('.ca-keys').addEventListener('click', e => { const b = e.target.closest('.ca-k'); if (b) press(b.dataset.k); });
    const copyIt = () => { clipboard.setText(disp.textContent.replace(/,/g, ''), null, 'calculator'); bus.emit('calc:copy', { text: disp.textContent }); };
    const pasteIt = () => {
      const n = parseFloat(clipboard.text().replace(/[$,\s]/g, ''));
      if (!isNaN(n)) { cur = String(n); fresh = false; show(); bus.emit('clip:paste', { text: String(n), to: 'calculator', src: clipboard.data?.from }); }
    };
    win.body.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (!e.target.closest('.ca-disp, .ca-expr')) return;
      showMenu(e.clientX, e.clientY, [{ id: 'copy', label: 'Copy', shortcut: 'Ctrl+C', action: copyIt }, { id: 'paste', label: 'Paste', shortcut: 'Ctrl+V', disabled: clipboard.data?.kind !== 'text', action: pasteIt }], { kind: 'calc' });
    });
    win.onKeyDown = e => {
      const ctrl = e.ctrlKey || e.metaKey, k = e.key;
      if (ctrl && k.toLowerCase() === 'c') { copyIt(); return true; }
      if (ctrl && k.toLowerCase() === 'v') { pasteIt(); return true; }
      if (ctrl) return false;
      const map = { '+': '+', '-': '−', '*': '×', 'x': '×', '/': '÷', Enter: '=', '=': '=', Backspace: '⌫', Escape: 'C', Delete: 'CE', '.': '.', ',': '.', '%': '%' };
      const key = /^[0-9]$/.test(k) ? k : map[k];
      if (!key) return false;
      press(key);
      const b = win.body.querySelector(`.ca-k[data-k="${key}"]`);
      if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); }
      return true;
    };
    show();
  },
});
