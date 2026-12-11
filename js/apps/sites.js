// The pretend internet inside PC Academy's Firefox. Every site is made up and works offline.
import { esc, rng, todayStr } from '../util.js';
import { artDataUrl, PHOTO_ARTS } from '../icons.js';
import { RECIPES, GLOSSARY } from './claudebrain.js';

const img = (name, alt, cls = '') => `<img class="web-img ${cls}" src="${artDataUrl(name)}" data-art="${name}" data-name="${esc(alt)}" alt="${esc(alt)}" draggable="false">`;
const link = (href, text, cls = '') => `<a class="${cls}" data-href="${esc(href)}">${text}</a>`;
const cap = s => s[0].toUpperCase() + s.slice(1);

export const SITES = {
  'findit.com': { name: 'Findit', fav: ['#1a73e8', 'F'] },
  'homecooking.com': { name: 'Home Cooking', fav: ['#e8590c', 'H'] },
  'weathernow.ca': { name: 'Weather Now', fav: ['#1c7ed6', 'W'] },
  'dailynews.ca': { name: 'Daily News', fav: ['#c92a2a', 'N'] },
  'wikiknow.org': { name: 'WikiKnow', fav: ['#495057', 'W'] },
  'freephotos.com': { name: 'Free Photos', fav: ['#2b8a3e', 'P'] },
  'cityforms.ca': { name: 'City Services', fav: ['#5f3dc4', 'C'] },
  'claude.ai': { name: 'Claude', fav: ['#d97757', '✳'] },
};
export const TOP_SITES = ['findit.com', 'homecooking.com', 'weathernow.ca', 'dailynews.ca', 'wikiknow.org', 'freephotos.com', 'cityforms.ca', 'claude.ai'];

/* ---------------- Content ---------------- */
const RECIPE_ART = { pancake: 'pancakes', soup: 'soup', cake: 'cake', pie: 'pie', cookie: 'cookies', salad: 'salad', bread: 'bread', sarma: 'rolls', omelet: 'omelet' };
const RECIPE_TIME = { pancake: '20 min', soup: '45 min', cake: '50 min', pie: '1 hr 15 min', cookie: '30 min', salad: '10 min', bread: '1 hr 10 min', sarma: '3 hr', omelet: '10 min' };

const PHOTO_NAMES = { beach: 'Sunny beach', mountains: 'Rocky Mountains', flowers: 'Spring flowers', cat: 'Orange cat', dog: 'Happy dog', birthday: 'Birthday cake', family: 'Family picnic', lake: 'Lake at sunset', garden: 'Vegetable garden', city: 'City at night', cake: 'Cherry cake', sunset: 'Ocean sunset' };

const CITIES = ['Calgary', 'Edmonton', 'Vancouver', 'Toronto', 'Zagreb'];
const WX = [['☀️', 'Sunny'], ['⛅', 'Partly cloudy'], ['☁️', 'Cloudy'], ['🌧️', 'Rain'], ['❄️', 'Snow'], ['🌤️', 'Mostly sunny']];

function forecast(city) {
  const r = rng(todayStr() + city);
  const winter = [11, 0, 1, 2].includes(new Date().getMonth());
  const base = { Calgary: winter ? -4 : 18, Edmonton: winter ? -8 : 16, Vancouver: winter ? 6 : 20, Toronto: winter ? -1 : 22, Zagreb: winter ? 3 : 24 }[city];
  const days = [];
  const d = new Date();
  for (let i = 0; i < 5; i++) {
    const w = WX[r.int(0, WX.length - 1)];
    const icon = winter && w[1] === 'Rain' && base < 0 ? WX[4] : !winter && w[1] === 'Snow' ? WX[0] : w;
    const hi = base + r.int(-4, 5);
    days.push({ day: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'long' }), icon: icon[0], text: icon[1], hi, lo: hi - r.int(6, 11) });
    d.setDate(d.getDate() + 1);
  }
  return days;
}

const NEWS = [
  { id: 'library', title: 'Library opens new reading garden', art: 'garden', body: ['The public library opened a new reading garden this week. Visitors can borrow a book and read outside among the flowers.', 'The garden has benches, shade umbrellas and a small fountain. It is open every day from 9 am until 8 pm.', '"We wanted a calm place where people can enjoy a good book," said the head librarian.'] },
  { id: 'market', title: 'Farmers market returns on Saturday', art: 'flowers', body: ['The farmers market is back this Saturday at the town square, with fresh vegetables, honey, bread and flowers.', 'More than forty local farmers will be selling. Bring your own shopping bag.', 'The market runs from 8 am to 1 pm.'] },
  { id: 'bus', title: 'Free bus rides for seniors on Tuesdays', art: 'city', body: ['Starting next month, seniors over 65 can ride city buses for free every Tuesday.', 'Riders only need to show a photo ID to the driver.', 'You can download the new bus schedule from cityforms.ca.'] },
  { id: 'pets', title: 'Animal shelter looking for kind volunteers', art: 'dog', body: ['The animal shelter needs volunteers to walk dogs and cuddle cats.', 'No experience is needed. Volunteers can come for one hour a week.', 'Call the shelter or fill in the form at the front desk.'] },
  { id: 'computer', title: 'Free computer classes at the community centre', art: 'family', body: ['The community centre is offering free computer classes for beginners.', 'Topics include using a mouse, sending email, saving photos and printing.', 'Classes are small and friendly. Coffee and cookies are included!'] },
];

const WIKI_EXTRA = {
  Banff: { art: 'mountains', text: ['**Banff National Park** is Canada\'s oldest national park, created in 1885 in the Rocky Mountains of Alberta.', 'It is famous for turquoise lakes such as Lake Louise and Moraine Lake, hot springs, and wildlife like elk and bears.', 'The town of Banff is about 1.5 hours west of Calgary by car.'] },
  Croatia: { art: 'beach', text: ['**Croatia** is a country in Europe on the Adriatic Sea. Its capital is Zagreb.', 'It is known for its long coast with more than a thousand islands, old stone towns like Dubrovnik and Split, and the Plitvice Lakes waterfalls.', 'The money is the euro, and the language is Croatian.'] },
  Calgary: { art: 'city', text: ['**Calgary** is a city in Alberta, Canada, near the Rocky Mountains.', 'It is famous for the Calgary Stampede, a big rodeo and festival held every July.', 'The Bow River runs through the city.'] },
  Cat: { art: 'cat', text: ['The **cat** is a small furry animal that many people keep as a pet.', 'Cats sleep 12 to 16 hours a day. They purr when they are happy.', 'A group of kittens is called a litter.'] },
  Dog: { art: 'dog', text: ['The **dog** has lived with people for thousands of years and is often called "man\'s best friend".', 'Dogs come in hundreds of breeds, from tiny Chihuahuas to huge Great Danes.', 'Dogs need daily walks, which is good exercise for their owners too.'] },
  Computer: { art: 'city', text: ['A **computer** is a machine that stores information and follows instructions called programs.', 'A home computer usually has a screen, a keyboard and a mouse. Programs like Word, Excel and Firefox help you write, count and visit websites.', 'The first personal computers became popular in the 1980s.'] },
  Honey: { art: 'flowers', text: ['**Honey** is a sweet food made by bees from the nectar of flowers.', 'A bee visits about 100 flowers on every trip. It takes the work of many bees to make one jar.', 'Honey never spoils if it is kept closed.'] },
};
const wikiTitles = () => [...Object.keys(WIKI_EXTRA), ...Object.keys(GLOSSARY).map(k => k.split(' ').map(cap).join(' '))];

function mdInline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>'); }
function mdBlock(s) {
  return s.split('\n\n').map(b => {
    const ls = b.split('\n');
    if (ls.every(l => /^\d+\. /.test(l))) return `<ol>${ls.map(l => `<li>${mdInline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    if (ls.length > 1 && ls.slice(1).every(l => /^\d+\. /.test(l))) return `<p>${mdInline(ls[0])}</p><ol>${ls.slice(1).map(l => `<li>${mdInline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    return `<p>${ls.map(mdInline).join('<br>')}</p>`;
  }).join('');
}

export const FORMS = {
  library: { name: 'Library Card Application', pages: ['<h1>Public Library</h1><h2>Library Card Application</h2><p>Name: ______________________</p><p>Address: ______________________</p><p>Phone: ______________________</p><p>Signature: ______________________</p><p>Bring this form and a photo ID to any library branch.</p>'] },
  bus: { name: 'Bus Schedule - Route 3', pages: ['<h1>City Transit</h1><h2>Route 3 - Downtown / Hospital</h2><table class="pdf-table"><tr><th>Stop</th><th>Morning</th><th>Noon</th><th>Evening</th></tr><tr><td>Main Street</td><td>7:15</td><td>12:15</td><td>5:15</td></tr><tr><td>Library</td><td>7:22</td><td>12:22</td><td>5:22</td></tr><tr><td>Market Square</td><td>7:30</td><td>12:30</td><td>5:30</td></tr><tr><td>Hospital</td><td>7:41</td><td>12:41</td><td>5:41</td></tr></table><p>Seniors ride free on Tuesdays.</p>'] },
  recycling: { name: 'Recycling Calendar', pages: ['<h1>Recycling Calendar</h1><p><b>Blue bin</b> (paper, plastic, cans): every Monday</p><p><b>Green bin</b> (food scraps, yard waste): every Thursday</p><p><b>Black bin</b> (garbage): every second Friday</p><p>Put bins out by 7 am. Please keep bins 1 metre apart.</p>'] },
  patient: { name: 'New Patient Form', pages: ['<h1>Family Health Clinic</h1><h2>New Patient Form</h2><p>Full name: ______________________</p><p>Date of birth: ______________________</p><p>Health card number: ______________________</p><p>Allergies: ______________________</p><p>Medications: ______________________</p><p>Emergency contact: ______________________</p>'] },
  garden: { name: 'Garden Club Newsletter', pages: ['<h1>Garden Club News</h1><h2>Planting Tomatoes</h2><p>Plant tomatoes after the last frost, in a sunny spot. Water them deeply twice a week.</p><h2>Next Meeting</h2><p>Wednesday at 7 pm in the community centre. Bring a plant to swap!</p>'] },
};

/* ---------------- Search ---------------- */
function searchIndex() {
  const idx = [];
  Object.entries(RECIPES).forEach(([k, r]) => idx.push({ url: `homecooking.com/recipe/${k}`, title: `${r.title} Recipe - Home Cooking`, desc: `Easy ${r.title.toLowerCase()} for ${r.serves}. Ready in ${RECIPE_TIME[k]}. Ingredients: ${r.ing.slice(0, 3).join(', ')}…`, kw: `${k} ${r.title} recipe cook make bake food ${r.ing.join(' ')}` }));
  CITIES.forEach(c => idx.push({ url: `weathernow.ca/${c.toLowerCase()}`, title: `${c} Weather Forecast - Weather Now`, desc: `Today's weather in ${c} and the 5-day forecast.`, kw: `${c} weather forecast temperature rain snow sun today` }));
  NEWS.forEach(n => idx.push({ url: `dailynews.ca/article/${n.id}`, title: `${n.title} - Daily News`, desc: n.body[0], kw: `news ${n.title} ${n.body.join(' ')}` }));
  wikiTitles().forEach(t => idx.push({ url: `wikiknow.org/wiki/${encodeURIComponent(t)}`, title: `${t} - WikiKnow`, desc: wikiText(t)[0].replace(/\*\*/g, '').slice(0, 150), kw: `${t} what is wiki meaning explain ${wikiText(t).join(' ')}` }));
  PHOTO_ARTS.forEach(a => idx.push({ url: `freephotos.com/photo/${a}`, title: `${PHOTO_NAMES[a]} - Free Photos`, desc: `A free picture of a ${PHOTO_NAMES[a].toLowerCase()}. Free to download and use.`, kw: `${a} ${PHOTO_NAMES[a]} photo picture image free download` }));
  Object.entries(FORMS).forEach(([k, f]) => idx.push({ url: 'cityforms.ca', title: `${f.name} (PDF) - City Services`, desc: `Download the ${f.name} as a PDF file.`, kw: `${k} ${f.name} form pdf download city` }));
  idx.push({ url: 'claude.ai', title: 'Claude - your AI helper', desc: 'Ask Claude a question, get help writing a letter, a recipe or a shopping list.', kw: 'claude ai assistant chat help question write' });
  idx.push({ url: 'cityforms.ca/book', title: 'Book a Library Room - City Services', desc: 'Fill in the online form to book a free room at the library.', kw: 'book room library form online reserve' });
  return idx;
}

export function search(q) {
  const words = q.toLowerCase().split(/[^a-z0-9']+/).filter(w => w.length > 1 && !['the', 'a', 'an', 'for', 'to', 'of', 'in', 'how', 'and', 'is', 'my', 'me', 'on'].includes(w));
  if (!words.length) return [];
  return searchIndex().map(e => {
    const kw = e.kw.toLowerCase();
    const title = e.title.toLowerCase();
    let s = 0;
    words.forEach(w => { const stem = w.replace(/(es|s)$/, ''); if (title.includes(stem)) s += 3; else if (kw.includes(stem)) s += 1; });
    return { ...e, s };
  }).filter(e => e.s > 0).sort((a, b) => b.s - a.s).slice(0, 8);
}

function wikiText(t) {
  if (WIKI_EXTRA[t]) return WIKI_EXTRA[t].text;
  const g = GLOSSARY[t.toLowerCase()];
  return g ? g.split('\n\n') : null;
}

/* ---------------- Pages ---------------- */
// route(url) → { title, html, site, cls?, mount?(el, ctx) }
export function route(url, ctx) {
  const [hostPath, query = ''] = url.split('?');
  const slash = hostPath.indexOf('/');
  const host = slash < 0 ? hostPath : hostPath.slice(0, slash);
  const path = slash < 0 ? '' : hostPath.slice(slash + 1).replace(/\/$/, '');
  const params = Object.fromEntries(new URLSearchParams(query));
  const fn = PAGES[host];
  if (!fn) return notFound(host);
  const r = fn(path, params, ctx);
  return r ? { site: host, ...r } : notFound(host);
}

function notFound(host) {
  return {
    site: '', title: 'Server Not Found', cls: 'ff-error',
    html: `<div class="ff-errbox"><div class="ff-erricon">⚠</div><h1>Hmm. We're having trouble finding that site.</h1>
      <p>We can't connect to the server at <b>${esc(host)}</b>.</p>
      <p>If you entered the right address, you can:</p><ul><li>Check the spelling of the address.</li><li>Try one of the websites on the New Tab page.</li></ul>
      <button class="ff-btn" data-href="about:newtab">Go to New Tab</button></div>`,
  };
}

export function newTabPage(ctx) {
  return {
    site: 'about:newtab', title: 'New Tab', cls: 'ff-home',
    html: `<div class="nt-wrap"><div class="nt-logo"><span class="ff-logo"></span><b>Firefox</b></div>
      <form class="ff-form nt-search" data-action="findit.com/search?q="><span class="nt-sicon">🔍</span><input class="web-input" name="q" placeholder="Search with Findit or enter address" autocomplete="off"></form>
      <div class="nt-tiles">${TOP_SITES.map(s => `<a class="nt-tile" data-href="${s}"><span class="nt-ticon" style="background:${SITES[s].fav[0]}">${SITES[s].fav[1]}</span><span>${SITES[s].name}</span></a>`).join('')}</div></div>`,
  };
}

const PAGES = {
  'findit.com'(path, p) {
    if (path === 'search' && p.q) {
      const res = search(p.q);
      return {
        title: `${p.q} - Findit Search`, cls: 'site-findit',
        html: `<div class="fi-top"><span class="fi-logo sm">${'Findit'.split('').map((c, i) => `<b class="c${i}">${c}</b>`).join('')}</span>
          <form class="ff-form fi-box" data-action="findit.com/search?q="><input class="web-input" name="q" value="${esc(p.q)}" autocomplete="off"><button class="fi-go">🔍</button></form></div>
          <div class="fi-results"><div class="fi-count">About ${res.length ? res.length * 1234 : 0} results</div>
          ${res.length ? res.map(r => `<div class="fi-res"><div class="fi-url">${esc(r.url)}</div>${link(r.url, esc(r.title), 'fi-title')}<div class="fi-desc">${esc(r.desc)}</div></div>`).join('')
            : `<p>Your search - <b>${esc(p.q)}</b> - did not match any pages.</p><p>Suggestions:</p><ul><li>Make sure all words are spelled correctly.</li><li>Try different or fewer words, like <i>pancakes</i> or <i>weather</i>.</li></ul>`}</div>`,
      };
    }
    return {
      title: 'Findit', cls: 'site-findit',
      html: `<div class="fi-home"><div class="fi-logo">${'Findit'.split('').map((c, i) => `<b class="c${i}">${c}</b>`).join('')}</div>
        <form class="ff-form fi-box big" data-action="findit.com/search?q="><input class="web-input" name="q" autocomplete="off" placeholder="Search the web"><button class="fi-go">🔍</button></form>
        <div class="fi-hint">Try: <a data-href="findit.com/search?q=apple pie recipe">apple pie recipe</a> · <a data-href="findit.com/search?q=calgary weather">Calgary weather</a> · <a data-href="findit.com/search?q=free cat picture">free cat picture</a></div></div>`,
    };
  },

  'homecooking.com'(path) {
    const head = `<div class="hc-head">${link('homecooking.com', '<b>Home Cooking</b>', 'hc-brand')}<span>Simple recipes for every day</span></div>`;
    const m = /^recipe\/(\w+)$/.exec(path);
    if (m && RECIPES[m[1]]) {
      const k = m[1], r = RECIPES[k];
      return {
        title: `${r.title} Recipe - Home Cooking`, cls: 'site-hc',
        html: `${head}<article class="hc-recipe"><h1>${esc(r.title)}</h1><div class="hc-meta">⏱ ${RECIPE_TIME[k]} · 🍽 Serves ${r.serves}</div>
          ${img(RECIPE_ART[k], r.title, 'hc-photo')}
          <h2>Ingredients</h2><ul class="hc-ing">${r.ing.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
          <h2>Steps</h2><ol class="hc-steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
          <button class="ff-btn hc-print" data-cmd="print">🖨 Print this recipe</button></article>`,
      };
    }
    return {
      title: 'Home Cooking - Simple Recipes', cls: 'site-hc',
      html: `${head}<h1 class="hc-h">Today's recipes</h1><div class="hc-grid">${Object.entries(RECIPES).map(([k, r]) => `<a class="hc-card" data-href="homecooking.com/recipe/${k}">${img(RECIPE_ART[k], r.title)}<b>${esc(r.title)}</b><span>⏱ ${RECIPE_TIME[k]}</span></a>`).join('')}</div>`,
    };
  },

  'weathernow.ca'(path) {
    const city = CITIES.find(c => c.toLowerCase() === path.toLowerCase()) || 'Calgary';
    const f = forecast(city);
    return {
      title: `${city} Weather - Weather Now`, cls: 'site-wx',
      html: `<div class="wx-head"><b>Weather Now</b><div class="wx-cities">${CITIES.map(c => link(`weathernow.ca/${c.toLowerCase()}`, c, c === city ? 'sel' : '')).join('')}</div></div>
        <div class="wx-now"><div class="wx-big">${f[0].icon}</div><div><h1>${city}</h1><div class="wx-temp">${f[0].hi}°C</div><div>${f[0].text}. Low tonight ${f[0].lo}°C.</div></div></div>
        <h2 class="wx-h">5-day forecast</h2><table class="wx-table"><tr><th>Day</th><th></th><th>Weather</th><th>High</th><th>Low</th></tr>
        ${f.map(d => `<tr><td>${d.day}</td><td class="wx-i">${d.icon}</td><td>${d.text}</td><td>${d.hi}°</td><td>${d.lo}°</td></tr>`).join('')}</table>`,
    };
  },

  'dailynews.ca'(path) {
    const head = `<div class="nw-head">${link('dailynews.ca', 'The Daily News', 'nw-brand')}<span>${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span></div>`;
    const m = /^article\/(\w+)$/.exec(path);
    const a = m && NEWS.find(n => n.id === m[1]);
    if (a) return { title: `${a.title} - Daily News`, cls: 'site-news', html: `${head}<article class="nw-art"><h1>${esc(a.title)}</h1>${img(a.art, a.title, 'nw-photo')}${a.body.map(b => `<p>${esc(b)}</p>`).join('')}<p>${link('dailynews.ca', '← Back to the front page')}</p></article>` };
    return {
      title: 'The Daily News', cls: 'site-news',
      html: `${head}<div class="nw-grid">${NEWS.map((n, i) => `<a class="nw-card ${i === 0 ? 'lead' : ''}" data-href="dailynews.ca/article/${n.id}">${img(n.art, n.title)}<b>${esc(n.title)}</b><span>${esc(n.body[0])}</span></a>`).join('')}</div>`,
    };
  },

  'wikiknow.org'(path) {
    const head = `<div class="wk-head">${link('wikiknow.org', '<b>WikiKnow</b> <i>The Free Encyclopedia</i>', 'wk-brand')}
      <form class="ff-form wk-search" data-action="wikiknow.org/wiki/"><input class="web-input" name="q" placeholder="Search WikiKnow" autocomplete="off"><button class="ff-btn">Search</button></form></div>`;
    const m = /^wiki\/(.+)$/.exec(path);
    if (m) {
      const want = decodeURIComponent(m[1]).trim();
      const t = wikiTitles().find(x => x.toLowerCase() === want.toLowerCase()) || wikiTitles().find(x => want.toLowerCase().includes(x.toLowerCase()));
      if (!t) return { title: `Search results - WikiKnow`, cls: 'site-wiki', html: `${head}<div class="wk-body"><h1>Search results</h1><p>There is no page called "<b>${esc(want)}</b>".</p><p>Try one of these: ${wikiTitles().slice(0, 12).map(x => link(`wikiknow.org/wiki/${encodeURIComponent(x)}`, esc(x))).join(', ')}</p></div>` };
      const art = WIKI_EXTRA[t]?.art;
      return { title: `${t} - WikiKnow`, cls: 'site-wiki', html: `${head}<div class="wk-body"><h1>${esc(t)}</h1><div class="wk-sub">From WikiKnow, the free encyclopedia</div>${art ? `<figure class="wk-fig">${img(art, t)}<figcaption>${esc(t)}</figcaption></figure>` : ''}${mdBlock(wikiText(t).join('\n\n'))}</div>` };
    }
    return { title: 'WikiKnow, the free encyclopedia', cls: 'site-wiki', html: `${head}<div class="wk-body"><h1>Welcome to WikiKnow</h1><p>The free encyclopedia that anyone can read.</p><h2>Articles</h2><div class="wk-list">${wikiTitles().map(x => link(`wikiknow.org/wiki/${encodeURIComponent(x)}`, esc(x))).join('')}</div></div>` };
  },

  'freephotos.com'(path) {
    const head = `<div class="fp-head">${link('freephotos.com', '<b>Free Photos</b>', 'fp-brand')}<span>Beautiful pictures, free to download</span></div>`;
    const m = /^photo\/(\w+)$/.exec(path);
    if (m && PHOTO_NAMES[m[1]]) {
      const a = m[1];
      return { title: `${PHOTO_NAMES[a]} - Free Photos`, cls: 'site-fp', html: `${head}<div class="fp-one">${img(a, PHOTO_NAMES[a], 'fp-big')}<div class="fp-side"><h1>${PHOTO_NAMES[a]}</h1><p>Free to use. No sign-up needed.</p><button class="ff-btn primary" data-dl="photo:${a}">⬇ Free Download</button><p class="fp-tip">Tip: you can also right-click the picture and choose <b>Save Image As…</b></p><p>${link('freephotos.com', '← More photos')}</p></div></div>` };
    }
    return { title: 'Free Photos - free pictures to download', cls: 'site-fp', html: `${head}<div class="fp-grid">${PHOTO_ARTS.map(a => `<a class="fp-cell" data-href="freephotos.com/photo/${a}">${img(a, PHOTO_NAMES[a])}<span>${PHOTO_NAMES[a]}</span></a>`).join('')}</div>` };
  },

  'cityforms.ca'(path, p) {
    const head = `<div class="cf-head">${link('cityforms.ca', '<b>City Services</b>', 'cf-brand')}<nav>${link('cityforms.ca', 'Forms')} ${link('cityforms.ca/book', 'Book a room')}</nav></div>`;
    if (path === 'book') {
      return {
        title: 'Book a Library Room - City Services', cls: 'site-cf',
        html: `${head}<div class="cf-body"><h1>Book a Library Room</h1><p>Fill in the form and click <b>Send</b>.</p>
          <form class="cf-form" data-form="book">
            <label>Your name <input class="web-input" name="name" autocomplete="off"></label>
            <label>Phone number <input class="web-input" name="phone" autocomplete="off"></label>
            <label>Day <select class="web-input" name="day"><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option></select></label>
            <label>Number of people <input class="web-input" name="people" value="2" autocomplete="off"></label>
            <button class="ff-btn primary" type="submit">Send</button></form></div>`,
      };
    }
    if (path === 'thanks') return { title: 'Thank you - City Services', cls: 'site-cf', html: `${head}<div class="cf-body"><h1>✔ Thank you${p.name ? ', ' + esc(p.name) : ''}!</h1><p>Your room is booked for <b>${esc(p.day || 'Monday')}</b> for ${esc(p.people || '2')} people.</p><p>We will call you at ${esc(p.phone || 'your number')} to confirm.</p></div>` };
    return {
      title: 'City Services - Forms and Downloads', cls: 'site-cf',
      html: `${head}<div class="cf-body"><h1>Forms and downloads</h1><p>Click <b>Download</b> to save a form to your computer. Firefox puts it in your <b>Downloads</b> folder.</p>
        <table class="cf-table">${Object.entries(FORMS).map(([k, f]) => `<tr><td>📄 ${esc(f.name)}</td><td>PDF</td><td><button class="ff-btn" data-dl="form:${k}">⬇ Download</button></td></tr>`).join('')}</table></div>`,
    };
  },

  'claude.ai'(path, p, ctx) {
    return { title: 'Claude', cls: 'site-claude', html: '<div class="cl-root"></div>', mount: el => ctx.mountClaude(el.querySelector('.cl-root')) };
  },
};

// What a [data-dl] button downloads: { name, ext, content }.
export function downloadFor(key) {
  const [kind, id] = key.split(':');
  if (kind === 'photo') return { name: PHOTO_NAMES[id] || id, ext: 'jpg', content: { art: id } };
  if (kind === 'form') { const f = FORMS[id]; return { name: f.name, ext: 'pdf', content: { title: f.name, pages: f.pages } }; }
  return null;
}
