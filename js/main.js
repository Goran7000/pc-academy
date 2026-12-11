// Boot: build the pretend Windows 10 computer, register the apps, then open PC Academy.
import { bootShell } from './os/shell.js';
import { initDesk } from './os/desk.js';
import { installLongPress } from './util.js';
import { installNativeClipboardBridge } from './os/edit.js';
import './apps/explorer.js';
import './apps/notepad.js';
import './apps/word.js';
import './apps/excel.js';
import './apps/firefox.js';
import './apps/photos.js';
import './apps/scan.js';
import './apps/settings.js';
import './apps/calculator.js';
import { startAcademy } from './academy/app.js';

bootShell(document.getElementById('os'));
initDesk();
installLongPress();
installNativeClipboardBridge();

const inOS = () => document.body.classList.contains('in-os');
// Inside the pretend computer, the browser's own menus and shortcuts stay out of the way.
document.addEventListener('contextmenu', e => { if (inOS()) e.preventDefault(); });
document.addEventListener('keydown', e => {
  if (!inOS()) return;
  if ((e.ctrlKey || e.metaKey) && /^[sopnfdjlgh]$/i.test(e.key)) e.preventDefault();
  if (e.key === 'F5' || (e.key === 'Backspace' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName) && !document.activeElement?.isContentEditable)) e.preventDefault();
});
document.addEventListener('dragstart', e => { if (inOS() && e.target.tagName === 'IMG') e.preventDefault(); });
document.addEventListener('gesturestart', e => e.preventDefault()); // no pinch-zoom on iPad

startAcademy();
