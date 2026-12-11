// Hand-drawn SVG icons (look-alikes, not copies of real logos) and picture "art".

const S = (body, vb = '0 0 48 48') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

const page = (badge = '') => `
  <path d="M10 4h20l10 10v30H10z" fill="#fff" stroke="#9aa3ad" stroke-width="1.5"/>
  <path d="M30 4v10h10" fill="#e8ebee" stroke="#9aa3ad" stroke-width="1.5"/>${badge}`;
const badge = (color, letter, size = 15) => `
  <rect x="4" y="22" width="22" height="20" rx="2.5" fill="${color}"/>
  <text x="15" y="37" font-family="Segoe UI,Arial" font-weight="700" font-size="${size}" fill="#fff" text-anchor="middle">${letter}</text>`;

export const ICONS = {
  folder: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
             <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/>`),
  folderDocs: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
             <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/><rect x="18" y="22" width="14" height="16" fill="#fff" stroke="#6b8cc7"/><path d="M21 27h8M21 31h8M21 35h5" stroke="#6b8cc7"/>`),
  folderPics: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
             <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/><rect x="15" y="22" width="18" height="15" fill="#5fb1e8" stroke="#2c6aa0"/><path d="M15 37l6-7 4 4 3-3 5 6z" fill="#3b8a3e"/><circle cx="29" cy="26" r="2" fill="#ffe680"/>`),
  folderDown: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
             <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/><path d="M24 21v13M18 29l6 6 6-6" stroke="#1f6fbf" stroke-width="3.5" fill="none" stroke-linecap="round"/>`),
  folderMusic: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
             <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/><path d="M21 35V23l10-2v12" stroke="#2d5ea8" stroke-width="2" fill="none"/><circle cx="19" cy="35" r="3" fill="#2d5ea8"/><circle cx="29" cy="33" r="3" fill="#2d5ea8"/>`),
  folderVideo: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
             <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/><rect x="15" y="23" width="18" height="13" rx="1" fill="#55606e"/><path d="M22 26v7l6-3.5z" fill="#fff"/>`),
  folderDesktop: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
             <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/><rect x="15" y="22" width="18" height="12" fill="#2b7bd6" stroke="#174a85"/><path d="M21 37h6" stroke="#174a85" stroke-width="2"/>`),
  file: S(page()),
  txt: S(page(`<path d="M15 20h20M15 25h20M15 30h20M15 35h14" stroke="#7c8794" stroke-width="2"/>`)),
  docx: S(page(`<path d="M28 20h8M28 25h8M28 30h8M28 35h8" stroke="#9fb8dd" stroke-width="2"/>${badge('#2b579a', 'W')}`)),
  xlsx: S(page(`<path d="M28 18v20M32 18v20M27 22h10M27 27h10M27 32h10" stroke="#9fd1b0" stroke-width="1.5"/>${badge('#217346', 'X')}`)),
  pdf: S(page(`<path d="M28 20h8M28 25h8M28 30h8" stroke="#e6a3a3" stroke-width="2"/>${badge('#c3352f', 'PDF', 8.5)}`)),
  img: S(page(`<rect x="14" y="19" width="22" height="18" fill="#7cc4f2"/><path d="M14 37l7-9 5 6 4-4 6 7z" fill="#3e8e41"/><circle cx="31" cy="24" r="2.5" fill="#ffe680"/>`)),
  thispc: S(`<rect x="5" y="8" width="38" height="25" rx="2" fill="#2f3b4a"/><rect x="8" y="11" width="32" height="19" fill="#3d9ae8"/>
             <path d="M18 33h12l2 6H16z" fill="#8a96a3"/><rect x="13" y="39" width="22" height="3" rx="1" fill="#6d7884"/>`),
  drive: S(`<rect x="5" y="16" width="38" height="16" rx="3" fill="#cfd5dc" stroke="#7d8894"/><rect x="8" y="26" width="32" height="3" fill="#3c8fe0"/><circle cx="37" cy="21" r="1.6" fill="#4caf50"/>`),
  recycle: S(`<path d="M12 14h24l-3 28H15z" fill="#d6e6f5" stroke="#7a95b3" stroke-width="1.5"/><path d="M9 11h30v4H9z" fill="#b8cde3" stroke="#7a95b3"/>
              <path d="M19 19l1 19M24 19v19M29 19l-1 19" stroke="#9db4cc" stroke-width="1.5"/>`),
  recycleFull: S(`<path d="M12 14h24l-3 28H15z" fill="#d6e6f5" stroke="#7a95b3" stroke-width="1.5"/>
              <path d="M13 13l5-6 7 3 6-4 5 7z" fill="#fff" stroke="#9aa3ad"/><rect x="18" y="5" width="10" height="9" fill="#fff8d0" stroke="#c4a94a" transform="rotate(-12 23 9)"/>
              <path d="M9 12h30v4H9z" fill="#b8cde3" stroke="#7a95b3"/>`),
  explorer: S(`<path d="M3 11a3 3 0 0 1 3-3h12l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#e9b53c"/>
              <path d="M3 17h42v22a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" fill="#ffd662"/><rect x="3" y="30" width="42" height="6" fill="#3a8ee6"/>`),
  notepad: S(`<rect x="10" y="6" width="28" height="38" rx="2" fill="#fff" stroke="#5b7fa8" stroke-width="1.5"/><rect x="10" y="6" width="28" height="7" fill="#7fb2e5"/>
              <path d="M15 19h18M15 24h18M15 29h18M15 34h12" stroke="#9aa7b5" stroke-width="1.5"/><path d="M14 4v6M20 4v6M26 4v6M32 4v6" stroke="#555" stroke-width="2"/>`),
  word: S(`<rect x="14" y="6" width="30" height="36" rx="3" fill="#fff" stroke="#2b579a" stroke-width="1.5"/><path d="M28 14h12M28 20h12M28 26h12M28 32h12" stroke="#7ea0d4" stroke-width="2"/>
           <rect x="4" y="12" width="24" height="24" rx="3" fill="#2b579a"/><text x="16" y="30" font-family="Segoe UI,Arial" font-weight="700" font-size="17" fill="#fff" text-anchor="middle">W</text>`),
  excel: S(`<rect x="14" y="6" width="30" height="36" rx="3" fill="#fff" stroke="#217346" stroke-width="1.5"/><path d="M29 6v36M37 6v36M14 15h30M14 24h30M14 33h30" stroke="#8cc9a1" stroke-width="1.3"/>
            <rect x="4" y="12" width="24" height="24" rx="3" fill="#217346"/><text x="16" y="30" font-family="Segoe UI,Arial" font-weight="700" font-size="17" fill="#fff" text-anchor="middle">X</text>`),
  firefox: S(`<defs><linearGradient id="ffg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffbd4f"/><stop offset=".55" stop-color="#ff5a3c"/><stop offset="1" stop-color="#b5007f"/></linearGradient>
             <linearGradient id="ffb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7542e5"/><stop offset="1" stop-color="#3a1f9e"/></linearGradient></defs>
             <circle cx="24" cy="25" r="18" fill="url(#ffb)"/>
             <path d="M24 7c-3 3-4 7-2 10-6-1-11 3-12 9 1-3 4-5 7-5-2 3-1 8 3 10 5 3 12 1 14-5 1 6-3 12-10 13 11 1 19-7 18-17-1-8-8-14-18-15z" fill="url(#ffg)"/>`),
  photos: S(`<rect x="5" y="9" width="38" height="30" rx="3" fill="#1e78d1"/><path d="M5 34l11-12 8 8 6-6 13 12v1a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#9ed36a"/><circle cx="32" cy="18" r="4" fill="#ffe27a"/>`),
  scan: S(`<rect x="5" y="20" width="38" height="16" rx="3" fill="#dfe4ea" stroke="#6f7c8a"/><rect x="5" y="15" width="38" height="7" rx="2" fill="#aeb8c4" stroke="#6f7c8a"/>
           <rect x="9" y="27" width="30" height="3" fill="#3fc1ff"/><circle cx="38" cy="32" r="1.5" fill="#4caf50"/>`),
  settings: S(`<g fill="#5b6774"><circle cx="24" cy="24" r="10"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="21" y="5" width="6" height="9" rx="1.5" transform="rotate(${a} 24 24)"/>`).join('')}</g><circle cx="24" cy="24" r="5" fill="#fff"/>`),
  calculator: S(`<rect x="10" y="5" width="28" height="38" rx="3" fill="#3a3f47"/><rect x="13" y="8" width="22" height="9" rx="1" fill="#cfe8cf"/>
                 ${[0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${13 + c * 5.7}" y="${20 + r * 7.3}" width="4.4" height="5.5" rx="1" fill="${c === 3 ? '#f08a24' : '#8b939e'}"/>`).join('')).join('')}`),
  claude: S(`<rect x="3" y="3" width="42" height="42" rx="10" fill="#d97757"/>${[0, 30, 60, 90, 120, 150].map(a => `<rect x="22.4" y="9" width="3.2" height="30" rx="1.6" fill="#fff" transform="rotate(${a} 24 24)"/>`).join('')}`),
  printer: S(`<rect x="13" y="5" width="22" height="12" fill="#fff" stroke="#7d8894"/><rect x="5" y="16" width="38" height="17" rx="3" fill="#5c6875"/>
              <rect x="13" y="28" width="22" height="15" fill="#fff" stroke="#7d8894"/><path d="M16 33h16M16 37h12" stroke="#9aa3ad"/><circle cx="37" cy="21" r="1.6" fill="#4caf50"/>`),
  pdfPrinter: S(`<rect x="5" y="16" width="38" height="17" rx="3" fill="#5c6875"/><rect x="13" y="26" width="22" height="17" fill="#fff" stroke="#7d8894"/><text x="24" y="38" font-size="8" font-family="Arial" font-weight="700" text-anchor="middle" fill="#c3352f">PDF</text>`),
  start: S(`<path d="M4 9l16-2.2V23H4zM22 6.5L44 3.5V23H22zM4 25h16v16.2L4 39zM22 25h22v19.5l-22-3z" fill="currentColor"/>`),
  search: S(`<circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M28 28l12 12" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`),
  desk: S(`<path d="M16 40V21a3 3 0 0 1 6 0v-6a3 3 0 0 1 6 0v8a3 3 0 0 1 6 0v3a3 3 0 0 1 6 0v8c0 6-4 10-10 10h-6c-4 0-8-2-8-4z" fill="#ffd2a6" stroke="#9c6b3e" stroke-width="1.5"/>`),
  user: S(`<circle cx="24" cy="17" r="9" fill="#cfd8e3"/><path d="M7 43c1-10 8-15 17-15s16 5 17 15z" fill="#cfd8e3"/>`),
  power: S(`<path d="M24 6v16" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M14 12a15 15 0 1 0 20 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`),
  wifi: S(`<path d="M6 19a26 26 0 0 1 36 0M12 25a18 18 0 0 1 24 0M18 31a10 10 0 0 1 12 0" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="37" r="3" fill="currentColor"/>`),
  volume: S(`<path d="M6 18h8l10-8v28l-10-8H6z" fill="currentColor"/><path d="M30 17a10 10 0 0 1 0 14M35 12a17 17 0 0 1 0 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`),
};

export function iconFor(node) {
  if (!node) return ICONS.file;
  if (node.icon && ICONS[node.icon]) return ICONS[node.icon];
  if (node.type === 'folder') return ICONS.folder;
  const ext = (node.ext || '').toLowerCase();
  if (ext === 'txt') return ICONS.txt;
  if (ext === 'docx') return ICONS.docx;
  if (ext === 'xlsx') return ICONS.xlsx;
  if (ext === 'pdf') return ICONS.pdf;
  if (ext === 'jpg' || ext === 'png' || ext === 'jpeg') return node.content?.art ? art(node.content.art, 48, 48, true) : ICONS.img;
  if (ext === 'lnk') return ICONS[node.content?.icon] || ICONS.file;
  return ICONS.file;
}

/* ---------- Picture art: simple illustrated "photos" and scanned papers ---------- */
const ART = {
  beach: `<rect width="160" height="120" fill="#8fd3ff"/><circle cx="125" cy="28" r="14" fill="#ffe066"/><rect y="70" width="160" height="25" fill="#2a8fd4"/>
          <path d="M0 76q20-6 40 0t40 0 40 0 40 0v4H0z" fill="#5db6f0"/><rect y="92" width="160" height="28" fill="#f2d39b"/>
          <path d="M32 92c2-20 4-30 10-38" stroke="#7a4e2a" stroke-width="4" fill="none"/><path d="M42 54c-10-4-20 0-24 6 8-4 16-3 24-6zm0 0c8-8 18-8 24-4-8 0-16 1-24 4zm0 0c-2-9-9-13-16-12 6 3 11 7 16 12z" fill="#2f9e44"/>
          <path d="M100 104h26l-13-18z" fill="#e8590c"/><path d="M113 86v18" stroke="#fff" stroke-width="2"/>`,
  mountains: `<rect width="160" height="120" fill="#bfe3ff"/><path d="M0 95l40-55 25 30 30-45 65 70v25H0z" fill="#6c7a89"/><path d="M40 40l10 14-6-2-4 6-4-6-6 3zM95 25l12 17-7-3-5 7-5-7-7 4z" fill="#fff"/>
              <path d="M0 100q40-12 80 0t80 0v20H0z" fill="#2f9e44"/><path d="M20 100l6-16 6 16zM130 104l6-18 6 18z" fill="#1b5e20"/>`,
  flowers: `<rect width="160" height="120" fill="#e7f5ff"/><rect y="80" width="160" height="40" fill="#69db7c"/>
            ${[[30, 70, '#f06595'], [60, 60, '#ffd43b'], [90, 72, '#cc5de8'], [120, 58, '#ff922b'], [145, 75, '#f03e3e']].map(([x, y, c]) => `<path d="M${x} ${y}v${110 - y}" stroke="#2b8a3e" stroke-width="3"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${x}" cy="${y - 7}" r="6" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="4" fill="#fff3bf"/>`).join('')}`,
  cat: `<rect width="160" height="120" fill="#fff4e6"/><rect y="90" width="160" height="30" fill="#d9a066"/>
        <ellipse cx="85" cy="82" rx="38" ry="22" fill="#f08c00"/><circle cx="58" cy="60" r="20" fill="#f08c00"/><path d="M42 48l4-18 10 12zM74 48l-4-18-10 12z" fill="#f08c00"/>
        <circle cx="51" cy="58" r="3" fill="#222"/><circle cx="65" cy="58" r="3" fill="#222"/><path d="M58 64l-3 3h6z" fill="#e8590c"/><path d="M120 80q20-10 18-30" stroke="#f08c00" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  dog: `<rect width="160" height="120" fill="#e3fafc"/><rect y="88" width="160" height="32" fill="#8ce99a"/>
        <ellipse cx="88" cy="78" rx="34" ry="18" fill="#a0522d"/><circle cx="56" cy="58" r="18" fill="#a0522d"/><ellipse cx="42" cy="58" rx="7" ry="13" fill="#6b3416"/><ellipse cx="70" cy="58" rx="7" ry="13" fill="#6b3416"/>
        <circle cx="50" cy="55" r="2.8" fill="#222"/><circle cx="62" cy="55" r="2.8" fill="#222"/><ellipse cx="56" cy="64" rx="4" ry="3" fill="#222"/><rect x="66" y="88" width="6" height="14" fill="#a0522d"/><rect x="104" y="88" width="6" height="14" fill="#a0522d"/>`,
  birthday: `<rect width="160" height="120" fill="#fff0f6"/><rect x="40" y="60" width="80" height="40" rx="4" fill="#f783ac"/><rect x="40" y="60" width="80" height="10" fill="#fff"/>
             <rect x="50" y="46" width="60" height="16" rx="3" fill="#faa2c1"/>${[60, 80, 100].map(x => `<rect x="${x - 2}" y="30" width="4" height="16" fill="#74c0fc"/><path d="M${x} 22q4 5 0 9-4-4 0-9z" fill="#ffa94d"/>`).join('')}
             <rect y="100" width="160" height="20" fill="#e599f7"/>${[[15, 20, '#ffd43b'], [140, 30, '#4dabf7'], [20, 80, '#69db7c'], [145, 85, '#ff8787']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join('')}`,
  family: `<rect width="160" height="120" fill="#d0ebff"/><rect y="92" width="160" height="28" fill="#94d82d"/><circle cx="135" cy="22" r="12" fill="#ffe066"/>
           ${[[40, '#e64980', 1], [70, '#1c7ed6', 1.1], [100, '#f59f00', .75], [122, '#2f9e44', .65]].map(([x, c, s]) => `<g transform="translate(${x} ${92 - 50 * s}) scale(${s})"><circle cx="0" cy="8" r="8" fill="#f1c8a5"/><path d="M-11 50l3-32h16l3 32z" fill="${c}"/></g>`).join('')}`,
  lake: `<rect width="160" height="120" fill="#ffd8a8"/><circle cx="80" cy="60" r="18" fill="#ff922b"/><path d="M0 62l35-25 30 22 25-18 70 25v10H0z" fill="#5c4033"/>
         <rect y="66" width="160" height="54" fill="#4c6ef5"/><path d="M60 72h40M66 80h28M72 88h16" stroke="#ffc078" stroke-width="2"/>`,
  garden: `<rect width="160" height="120" fill="#e6fcf5"/><rect y="70" width="160" height="50" fill="#8d6e63"/>${[20, 50, 80, 110, 140].map(x => `<path d="M${x} 70q-8-20 0-30 8 10 0 30" fill="#40c057"/><circle cx="${x}" cy="85" r="6" fill="#f03e3e"/>`).join('')}
           <rect x="0" y="100" width="160" height="4" fill="#5d4037"/>`,
  city: `<rect width="160" height="120" fill="#364fc7"/>${[[10, 50, 20], [34, 30, 18], [55, 60, 22], [80, 20, 20], [104, 45, 24], [130, 35, 22]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${120 - y}" fill="#1b2a5a"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${x + 4 + (i % 2) * (w / 2 - 2)}" y="${y + 6 + Math.floor(i / 2) * 12}" width="4" height="5" fill="#ffe066"/>`).join('')}`).join('')}<circle cx="140" cy="16" r="8" fill="#f8f9fa"/>`,
  cake: `<rect width="160" height="120" fill="#fff9db"/><ellipse cx="80" cy="96" rx="58" ry="10" fill="#dee2e6"/><path d="M38 60h84v34H38z" fill="#c2884f"/><path d="M38 60q42-16 84 0" fill="#fff"/>
         <path d="M38 72h84" stroke="#e8590c" stroke-width="4"/>${[55, 80, 105].map(x => `<circle cx="${x}" cy="56" r="5" fill="#e03131"/>`).join('')}`,
  sunset: `<rect width="160" height="120" fill="#ff8787"/><rect y="40" width="160" height="40" fill="#ffa94d"/><circle cx="80" cy="78" r="22" fill="#ffd43b"/><rect y="80" width="160" height="40" fill="#5f3dc4"/>
           <path d="M50 90h60M60 100h40" stroke="#ffd43b" stroke-width="2"/>`,
  // food (recipe pages)
  pancakes: `<rect width="160" height="120" fill="#fff4e6"/><ellipse cx="80" cy="98" rx="60" ry="11" fill="#dee2e6"/>${[86, 76, 66, 56].map(y => `<ellipse cx="80" cy="${y}" rx="44" ry="10" fill="#e8a33d"/><ellipse cx="80" cy="${y - 3}" rx="44" ry="8" fill="#f5c26b"/>`).join('')}
             <rect x="70" y="42" width="18" height="8" rx="2" fill="#fff3bf"/><path d="M60 50q20 10 40 0v10q-20 10-40 0z" fill="#b5651d" opacity=".7"/>`,
  soup: `<rect width="160" height="120" fill="#e7f5ff"/><ellipse cx="80" cy="96" rx="62" ry="10" fill="#ced4da"/><path d="M28 58h104q-4 38-52 38T28 58z" fill="#f8f9fa" stroke="#adb5bd" stroke-width="2"/>
         <ellipse cx="80" cy="58" rx="52" ry="10" fill="#ffd43b"/>${[[62, 56, '#f76707'], [84, 60, '#f76707'], [98, 55, '#2f9e44'], [72, 61, '#fff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`).join('')}
         <path d="M64 40q-6-8 0-16M80 38q-6-8 0-16M96 40q-6-8 0-16" stroke="#adb5bd" stroke-width="2" fill="none"/>`,
  pie: `<rect width="160" height="120" fill="#fff9db"/><ellipse cx="80" cy="84" rx="62" ry="22" fill="#dee2e6"/><ellipse cx="80" cy="78" rx="54" ry="18" fill="#d9a35b"/><ellipse cx="80" cy="74" rx="48" ry="15" fill="#e8b96a"/>
        ${[-30, -10, 10, 30].map(d => `<path d="M${80 + d - 14} 62l28 24" stroke="#c9873d" stroke-width="4"/>`).join('')}`,
  cookies: `<rect width="160" height="120" fill="#f8f0fc"/>${[[50, 50], [100, 46], [76, 80], [124, 82], [34, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="#d9a35b"/>${[[-7, -5], [6, -8], [3, 6], [-5, 8], [9, 3]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="2.6" fill="#5c3a1e"/>`).join('')}`).join('')}`,
  salad: `<rect width="160" height="120" fill="#ebfbee"/><path d="M26 60h108q-6 40-54 40T26 60z" fill="#fff" stroke="#adb5bd" stroke-width="2"/>
          ${[[50, 56, '#40c057'], [70, 50, '#2f9e44'], [92, 52, '#51cf66'], [110, 57, '#37b24d'], [62, 60, '#fa5252'], [98, 60, '#fa5252'], [80, 58, '#fab005']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}"/>`).join('')}`,
  bread: `<rect width="160" height="120" fill="#fff4e6"/><rect x="20" y="88" width="120" height="12" rx="3" fill="#a9744f"/><path d="M34 88V66q0-24 46-24t46 24v22z" fill="#d08c4a"/>
          ${[56, 80, 104].map(x => `<path d="M${x - 8} 52q8 8 16 0" stroke="#a0622d" stroke-width="3" fill="none"/>`).join('')}`,
  rolls: `<rect width="160" height="120" fill="#f4fce3"/><ellipse cx="80" cy="88" rx="66" ry="16" fill="#e9ecef"/>${[[46, 74], [80, 70], [114, 74], [62, 84], [98, 84]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="18" ry="11" fill="#94d82d" stroke="#5c940d" stroke-width="2"/><path d="M${x - 10} ${y}q10 -6 20 0" stroke="#5c940d" stroke-width="1.5" fill="none"/>`).join('')}`,
  omelet: `<rect width="160" height="120" fill="#e3fafc"/><ellipse cx="80" cy="74" rx="64" ry="28" fill="#f8f9fa" stroke="#ced4da" stroke-width="2"/><path d="M36 74q44-34 88 0q-44 18-88 0z" fill="#ffd43b"/>
           ${[[64, 70, '#2f9e44'], [84, 66, '#fa5252'], [96, 72, '#2f9e44']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${c}"/>`).join('')}`,
  // scanned papers
  recipe: `<rect width="160" height="120" fill="#fffdf5"/><rect x="6" y="6" width="148" height="108" fill="none" stroke="#e0c98a" stroke-width="2"/>
           <text x="80" y="24" font-family="Georgia" font-size="12" text-anchor="middle" fill="#7a4a12">Grandma's Apple Pie</text>
           ${[38, 48, 58, 68, 78, 88, 98].map((y, i) => `<path d="M16 ${y}h${i % 3 === 2 ? 80 : 128}" stroke="#8a6d3b" stroke-width="1.6" stroke-dasharray="${i < 3 ? '3 2' : ''}"/>`).join('')}`,
  letter: `<rect width="160" height="120" fill="#fff"/><rect x="14" y="12" width="40" height="8" fill="#1864ab"/><text x="146" y="20" font-family="Arial" font-size="7" text-anchor="end" fill="#555">City Hydro</text>
           ${[34, 42, 50, 62, 70, 78, 86, 94].map((y, i) => `<path d="M16 ${y}h${[90, 120, 70, 128, 128, 110, 128, 60][i]}" stroke="#868e96" stroke-width="1.5"/>`).join('')}<text x="16" y="110" font-family="Arial" font-size="7" fill="#c92a2a">Amount due: $84.20</text>`,
  drawing: `<rect width="160" height="120" fill="#fff"/><path d="M10 100h140" stroke="#40c057" stroke-width="5"/><rect x="30" y="58" width="44" height="42" fill="none" stroke="#e03131" stroke-width="3"/><path d="M26 60l26-24 26 24" fill="none" stroke="#e03131" stroke-width="3"/>
            <circle cx="122" cy="26" r="13" fill="none" stroke="#fab005" stroke-width="3"/><path d="M110 100v-30M110 70q-14-10 0-24 14 14 0 24" stroke="#2b8a3e" stroke-width="3" fill="none"/><text x="80" y="115" font-family="Comic Sans MS,cursive" font-size="9" fill="#1971c2" text-anchor="middle">I love you Baka!</text>`,
  receipt: `<rect width="160" height="120" fill="#f1f3f5"/><rect x="45" y="5" width="70" height="110" fill="#fff" stroke="#ced4da"/><text x="80" y="18" font-family="Courier New" font-size="7" text-anchor="middle">FRESH MARKET</text>
            ${[28, 36, 44, 52, 60, 68].map(y => `<path d="M52 ${y}h36M96 ${y}h12" stroke="#868e96" stroke-width="1.4"/>`).join('')}<text x="80" y="88" font-family="Courier New" font-size="8" text-anchor="middle" font-weight="700">TOTAL $42.17</text>`,
  oldphoto: `<rect width="160" height="120" fill="#e9dcc3"/><rect x="10" y="8" width="140" height="104" fill="#c8b48e"/><circle cx="62" cy="50" r="14" fill="#8a7454"/><path d="M40 112c2-26 10-38 22-38s20 12 22 38z" fill="#6e5a3e"/>
             <circle cx="102" cy="54" r="13" fill="#8a7454"/><path d="M82 112c2-24 9-35 20-35s18 11 20 35z" fill="#7d6748"/><text x="80" y="24" font-family="Georgia" font-size="8" text-anchor="middle" fill="#5a4a32">1975</text>`,
  form: `<rect width="160" height="120" fill="#fff"/><text x="80" y="16" font-family="Arial" font-size="8" text-anchor="middle" font-weight="700">Doctor Appointment Form</text>
         ${[30, 44, 58, 72, 86].map(y => `<text x="14" y="${y}" font-family="Arial" font-size="6" fill="#444">Field</text><rect x="40" y="${y - 7}" width="106" height="9" fill="none" stroke="#adb5bd"/>`).join('')}`,
};
export const ART_NAMES = Object.keys(ART);
export const PHOTO_ARTS = ['beach', 'mountains', 'flowers', 'cat', 'dog', 'birthday', 'family', 'lake', 'garden', 'city', 'cake', 'sunset'];

export function art(name, w = 160, h = 120, thumb = false) {
  const body = ART[name] || ART.beach;
  return `<svg viewBox="0 0 160 120" width="${w}" height="${h}" preserveAspectRatio="${thumb ? 'xMidYMid slice' : 'xMidYMid meet'}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
export function artDataUrl(name) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art(name, 640, 480));
}
