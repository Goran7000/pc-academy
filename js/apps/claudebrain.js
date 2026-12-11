// The practice Claude's "brain": ready-made, friendly answers for the lessons.
// Answers use simple markdown: paragraphs, "- " bullets, "1. " steps, **bold**, and | tables |.

const FIXES = {
  recieve: 'receive', teh: 'the', freind: 'friend', freinds: 'friends', tommorow: 'tomorrow', tomorow: 'tomorrow', wich: 'which', beleive: 'believe',
  untill: 'until', alot: 'a lot', definately: 'definitely', seperate: 'separate', occured: 'occurred', goverment: 'government', wierd: 'weird',
  thier: 'their', becuase: 'because', becasue: 'because', grammer: 'grammar', adress: 'address', appointmant: 'appointment', docter: 'doctor', calender: 'calendar',
  nieghbor: 'neighbor', neighbour: 'neighbor', garantee: 'guarantee', accomodate: 'accommodate', buisness: 'business', enviroment: 'environment', familar: 'familiar',
  finaly: 'finally', happend: 'happened', knowlege: 'knowledge', libary: 'library', neccessary: 'necessary', necesary: 'necessary', peice: 'piece', realy: 'really',
  sincerly: 'sincerely', suprise: 'surprise', truely: 'truly', wensday: 'Wednesday', wendsday: 'Wednesday', febuary: 'February', beutiful: 'beautiful', beatiful: 'beautiful',
  chiken: 'chicken', potatos: 'potatoes', tomatos: 'tomatoes', brocoli: 'broccoli', bannana: 'banana', bananna: 'banana', choclate: 'chocolate', chocolat: 'chocolate',
  vegtables: 'vegetables', vegetabels: 'vegetables', medecine: 'medicine', pharmacie: 'pharmacy', birthay: 'birthday', brithday: 'birthday', hapy: 'happy',
  grandaughter: 'granddaughter', grandmther: 'grandmother', resturant: 'restaurant', restaraunt: 'restaurant', wether: 'weather', excercise: 'exercise',
  thankyou: 'thank you', pleese: 'please', plese: 'please', vist: 'visit', visting: 'visiting', togather: 'together', allways: 'always', evry: 'every',
  dinnner: 'dinner', diner: 'dinner', breakfest: 'breakfast', delicous: 'delicious', delicios: 'delicious', recipie: 'recipe', reciept: 'receipt', cofee: 'coffee',
  shoping: 'shopping', bred: 'bread', milc: 'milk', eggz: 'eggs', aples: 'apples', ornges: 'oranges', cheeze: 'cheese', yogurth: 'yogurt',
  im: "I'm", dont: "don't", cant: "can't", wont: "won't", didnt: "didn't", isnt: "isn't", its_: "it's",
};

function fixSpelling(text) {
  let changes = 0;
  let out = text.replace(/[A-Za-z']+/g, w => {
    const low = w.toLowerCase();
    if (low === 'i') { if (w !== 'I') changes++; return 'I'; }
    const f = FIXES[low];
    if (!f) return w;
    changes++;
    return w[0] === w[0].toUpperCase() && w[0] !== w[0].toLowerCase() ? f[0].toUpperCase() + f.slice(1) : f;
  });
  // Capital letter at the start of each sentence.
  out = out.replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, a, b) => { changes++; return a + b.toUpperCase(); });
  out = out.replace(/ {2,}/g, ' ');
  return { text: out, changes };
}

function sentences(text) {
  return text.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
}

export const RECIPES = {
  pancake: { title: 'Fluffy Pancakes', serves: 4, ing: ['1 1/2 cups flour', '3 1/2 teaspoons baking powder', '1 tablespoon sugar', '1/4 teaspoon salt', '1 1/4 cups milk', '1 egg', '3 tablespoons melted butter'], steps: ['Mix the flour, baking powder, sugar and salt in a big bowl.', 'Make a well in the middle and pour in the milk, egg and melted butter.', 'Stir until smooth.', 'Heat a lightly oiled pan over medium heat.', 'Pour about 1/4 cup of batter for each pancake.', 'Cook until bubbles form, then flip and cook the other side until golden.'] },
  soup: { title: 'Easy Chicken Soup', serves: 6, ing: ['2 chicken breasts', '8 cups chicken broth', '3 carrots, sliced', '2 celery sticks, sliced', '1 onion, chopped', '1 cup small noodles', 'Salt and pepper'], steps: ['Put the chicken, broth, carrots, celery and onion in a large pot.', 'Bring to a boil, then simmer for 25 minutes.', 'Take out the chicken, shred it with two forks and put it back.', 'Add the noodles and cook for 8 more minutes.', 'Add salt and pepper to taste.'] },
  cake: { title: 'Simple Chocolate Cake', serves: 10, ing: ['2 cups flour', '2 cups sugar', '3/4 cup cocoa powder', '2 teaspoons baking soda', '1 teaspoon salt', '2 eggs', '1 cup milk', '1/2 cup oil', '1 cup hot coffee'], steps: ['Heat the oven to 350°F (175°C) and grease a cake pan.', 'Mix all the dry ingredients in a bowl.', 'Add the eggs, milk and oil and mix well.', 'Stir in the hot coffee. The batter will be thin.', 'Pour into the pan and bake for 35 minutes.', 'Let it cool before adding frosting.'] },
  pie: { title: 'Apple Pie', serves: 8, ing: ['2 pie crusts', '6 apples, peeled and sliced', '3/4 cup sugar', '2 tablespoons flour', '1 teaspoon cinnamon', '1 tablespoon lemon juice', '2 tablespoons butter'], steps: ['Heat the oven to 425°F (220°C).', 'Mix the apples with sugar, flour, cinnamon and lemon juice.', 'Put one crust in a pie dish and add the apples.', 'Dot with butter and cover with the second crust.', 'Cut a few small slits on top.', 'Bake for 45 minutes until golden.'] },
  cookie: { title: 'Chocolate Chip Cookies', serves: 24, ing: ['1 cup soft butter', '1 cup brown sugar', '1/2 cup white sugar', '2 eggs', '2 teaspoons vanilla', '2 1/4 cups flour', '1 teaspoon baking soda', '2 cups chocolate chips'], steps: ['Heat the oven to 375°F (190°C).', 'Beat the butter and sugars until creamy.', 'Add the eggs and vanilla.', 'Mix in the flour and baking soda.', 'Stir in the chocolate chips.', 'Drop spoonfuls on a baking sheet and bake 9 to 11 minutes.'] },
  salad: { title: 'Greek Salad', serves: 4, ing: ['2 tomatoes', '1 cucumber', '1 green pepper', '1/2 red onion', '1 cup feta cheese', 'A handful of olives', '3 tablespoons olive oil', '1 teaspoon oregano'], steps: ['Chop the tomatoes, cucumber, pepper and onion.', 'Put everything in a big bowl.', 'Add the olives and crumble the feta on top.', 'Drizzle with olive oil and sprinkle oregano.', 'Toss gently and serve.'] },
  bread: { title: 'Banana Bread', serves: 10, ing: ['3 ripe bananas', '1/3 cup melted butter', '3/4 cup sugar', '1 egg', '1 teaspoon vanilla', '1 teaspoon baking soda', '1 1/2 cups flour', 'A pinch of salt'], steps: ['Heat the oven to 350°F (175°C).', 'Mash the bananas in a bowl.', 'Mix in the butter, sugar, egg and vanilla.', 'Add the baking soda, salt and flour and stir.', 'Pour into a loaf pan and bake for 60 minutes.'] },
  sarma: { title: 'Sarma (Cabbage Rolls)', serves: 6, ing: ['1 sour cabbage head', '1 lb ground beef', '1/2 lb ground pork', '1/2 cup rice', '1 onion, chopped', '2 cloves garlic', 'Salt, pepper and paprika', '2 bay leaves', 'Smoked ribs (optional)'], steps: ['Separate the cabbage leaves and rinse them.', 'Mix the meat, rice, onion, garlic and spices.', 'Put a spoonful of filling on each leaf and roll it up.', 'Layer the rolls in a big pot with the bay leaves and ribs.', 'Cover with water and simmer gently for 2 to 3 hours.'] },
  omelet: { title: 'Cheese Omelet', serves: 1, ing: ['2 eggs', '2 tablespoons milk', 'Salt and pepper', '1 tablespoon butter', '1/4 cup grated cheese'], steps: ['Beat the eggs with the milk, salt and pepper.', 'Melt the butter in a small pan.', 'Pour in the eggs and let them set a little.', 'Sprinkle the cheese on one half.', 'Fold the omelet in half and slide it onto a plate.'] },
};
const RECIPE_KEYS = { pancake: 'pancake', crepe: 'pancake', soup: 'soup', cake: 'cake', pie: 'pie', apple: 'pie', cookie: 'cookie', biscuit: 'cookie', salad: 'salad', bread: 'bread', banana: 'bread', sarma: 'sarma', cabbage: 'sarma', omelet: 'omelet', omelette: 'omelet', egg: 'omelet' };

export const GLOSSARY = {
  folder: 'A **folder** is like a paper folder in a filing cabinet. It holds files (and even other folders) so you can keep things organized. On Windows, folders look like little yellow envelopes.',
  file: 'A **file** is one saved thing on your computer: a letter, a photo, a spreadsheet. Every file has a name and lives inside a folder.',
  'copy and paste': '**Copy and paste** makes a duplicate of something and puts it somewhere else.\n\n1. Select the text or file.\n2. Press **Ctrl + C** to copy.\n3. Click where you want it.\n4. Press **Ctrl + V** to paste.',
  copy: '**Copy** (Ctrl + C) makes a duplicate of what you selected and keeps it on the clipboard, ready to paste with **Ctrl + V**. The original stays where it was.',
  paste: '**Paste** (Ctrl + V) puts whatever you last copied or cut into the place where your cursor is.',
  cut: '**Cut** (Ctrl + X) removes what you selected and keeps it on the clipboard so you can paste it somewhere else. It is how you *move* things.',
  printer: 'A **printer** puts what is on your screen onto paper. In most programs you choose **File > Print**, pick your printer from the list, choose how many copies, and click **Print**.',
  scanner: 'A **scanner** takes a picture of a paper document or photo and saves it on your computer. You place the paper face down on the glass, open a scanning app, and click **Scan**.',
  internet: 'The **internet** connects computers all over the world. You use a **web browser** like Firefox to visit websites on it.',
  browser: 'A **web browser** is the program you use to visit websites. Firefox is a browser. You type a website address at the top and press Enter.',
  email: '**Email** is like a letter that travels instantly through the internet. You need an email address, like name@example.com.',
  password: 'A **password** is a secret word that protects your accounts. Good passwords are long, hard to guess, and different for each website. Never share them.',
  wifi: '**Wi-Fi** connects your computer to the internet without a cable, using radio signals from a small box called a router.',
  mouse: 'The **mouse** moves the pointer on the screen. **Click** with the left button to select, **double-click** to open, and **right-click** to see a menu of options.',
  'right-click': 'A **right-click** (pressing the right mouse button) opens a small menu with options for whatever you clicked on, like Copy, Paste, Rename or Delete.',
  'double-click': 'A **double-click** means clicking the left mouse button twice quickly. It opens things: folders, files and programs.',
  keyboard: 'The **keyboard** is for typing. Useful keys: **Enter** (new line), **Backspace** (delete to the left), **Shift** (capital letters), and **Ctrl** for shortcuts like Ctrl + C (copy).',
  desktop: 'The **desktop** is the main screen you see when the computer starts. It has icons, a background picture, and the taskbar at the bottom.',
  'recycle bin': 'The **Recycle Bin** holds files you deleted. You can open it and **Restore** something you deleted by mistake. Emptying it deletes them forever.',
  download: 'To **download** means to save a file from a website onto your computer. Downloads usually go into the **Downloads** folder.',
  pdf: 'A **PDF** is a file that looks exactly the same on every computer, like a printed page. Forms and bills often come as PDFs.',
  word: '**Word** is a program for writing documents like letters, invitations and stories. You can change fonts, colors and add pictures.',
  excel: '**Excel** is a program for tables and numbers. It is made of cells in rows and columns, and it can add up numbers for you with formulas like =SUM(B2:B6).',
  notepad: '**Notepad** is a very simple writing program for plain text, with no fonts or pictures. It is great for quick notes and lists.',
  formula: 'In Excel, a **formula** starts with an equals sign. For example **=B2+B3** adds two cells, and **=SUM(B2:B10)** adds a whole column.',
  taskbar: 'The **taskbar** is the bar at the bottom of the screen. It has the Start button, your open programs, and the clock.',
  claude: "I'm **Claude**, an AI assistant made by Anthropic. You can ask me questions, ask me to write things, or paste text and ask me to fix or shorten it.",
  ai: '**AI** (artificial intelligence) means computer programs that can understand questions and write answers, like me. Always double-check important facts.',
  shortcut: 'A **keyboard shortcut** is a key combination that does something quickly. Popular ones: **Ctrl + C** copy, **Ctrl + V** paste, **Ctrl + Z** undo, **Ctrl + S** save.',
  save: 'To **save** means to keep your work as a file so you can open it later. Press **Ctrl + S**, choose a folder, type a name and click **Save**.',
  screenshot: 'A **screenshot** is a picture of your screen. On Windows, press the **Windows key + Shift + S** and drag around the part you want.',
};

const TRIPS = {
  croatia: ['**Day 1 - Zagreb:** Walk the Upper Town, visit St. Mark\'s Church and the Dolac market.', '**Day 2 - Plitvice Lakes:** Spend the day walking the wooden paths around the waterfalls.', '**Day 3 - Split:** Explore Diocletian\'s Palace and the seaside promenade.', '**Day 4 - Hvar or Brač:** Take a ferry to an island for beaches and seafood.', '**Day 5 - Dubrovnik:** Walk the old city walls at sunset.'],
  banff: ['**Day 1:** Drive from Calgary to Banff (about 1.5 hours) and walk Banff Avenue.', '**Day 2:** Ride the Banff Gondola and relax in the hot springs.', '**Day 3:** Visit Lake Louise and walk to the tea house.', '**Day 4:** See Moraine Lake early in the morning.'],
  calgary: ['**Morning:** Visit the Calgary Tower for the view.', '**Midday:** Walk along the Bow River and Prince\'s Island Park.', '**Afternoon:** See the animals at the Calgary Zoo.', '**Evening:** Dinner on Stephen Avenue.'],
  paris: ['**Day 1:** The Eiffel Tower and a boat on the Seine.', '**Day 2:** The Louvre museum and the Tuileries garden.', '**Day 3:** Montmartre and Sacré-Cœur.'],
};

const JOKES = ['Why did the computer go to the doctor? Because it had a **virus**!', 'Why was the computer cold? It left its **Windows** open!', 'What do you call a computer that sings? A **Dell**!', 'Why did the mouse go to the party? To meet the **click**!'];
const FACTS = ['Honey never spoils. Jars of honey thousands of years old have been found still good to eat.', 'Octopuses have three hearts.', 'The first computer mouse, made in 1964, was made of wood.', 'Banff, Canada\'s first national park, was created in 1885.'];

function letter(kind, who) {
  const name = who || 'friend';
  const L = {
    birthday: `Dear ${name},\n\nHappy birthday! I hope your day is full of laughter, cake and people you love. Thank you for being such a wonderful part of my life.\n\nWishing you a happy and healthy year ahead.\n\nWith love,\n[Your name]`,
    thanks: `Dear ${name},\n\nThank you so much for your kindness. It really meant a lot to me, and I am very grateful.\n\nI hope to see you again soon.\n\nWarm regards,\n[Your name]`,
    landlord: `Dear ${who || 'Landlord'},\n\nI am writing to let you know that the kitchen faucet in my apartment is leaking. Could you please arrange for someone to repair it this week?\n\nI am usually home in the mornings. Thank you for your help.\n\nSincerely,\n[Your name]\n[Apartment number]`,
    doctor: `Dear ${who || 'Doctor'},\n\nI would like to book an appointment for a regular check-up. I am available on weekday mornings. Please let me know which times are open.\n\nThank you,\n[Your name]\n[Phone number]`,
    sorry: `Dear ${name},\n\nI am sorry I missed your call and our visit last week. I hope you can forgive me. Could we find another day to meet? I would really like that.\n\nWith love,\n[Your name]`,
    invitation: `You're invited!\n\nPlease join us for a family dinner on Saturday at 6:00 pm.\nPlace: Our house\nPlease bring your appetite and good stories!\n\nRSVP by Thursday.`,
  };
  return L[kind] || L.thanks;
}

const md = {
  table(rows) { return rows.map(r => `| ${r.join(' | ')} |`).join('\n'); },
};

export function respond(raw) {
  const prompt = raw.trim();
  const p = prompt.toLowerCase();
  const lines = prompt.split('\n');
  // Text pasted after the instruction: everything after the first line (or after a colon).
  let instr = lines[0], pasted = lines.slice(1).join('\n').trim();
  if (!pasted && prompt.length > 140 && prompt.includes(':')) { instr = prompt.slice(0, prompt.indexOf(':')); pasted = prompt.slice(prompt.indexOf(':') + 1).trim(); }
  const il = instr.toLowerCase();
  const has = (...w) => w.some(x => il.includes(x));
  const hasP = (...w) => w.some(x => p.includes(x));

  if (pasted) {
    if (has('spell', 'fix', 'correct', 'mistake', 'grammar', 'check')) {
      const r = fixSpelling(pasted);
      return { intent: 'fix', text: `Here is your text with the mistakes fixed:\n\n${r.text}\n\nI made ${r.changes} small correction${r.changes === 1 ? '' : 's'} (spelling and capital letters).` };
    }
    if (has('summar', 'short', 'brief', 'main point')) {
      const s = sentences(pasted);
      const pick = s.length <= 2 ? s : [s[0], s[Math.floor(s.length / 2)], s[s.length - 1]].filter((x, i, a) => a.indexOf(x) === i);
      return { intent: 'summary', text: `Here is a short summary:\n\n${pick.join(' ')}` };
    }
    if (has('table', 'excel', 'spreadsheet', 'columns')) {
      const rows = pasted.split('\n').map(l => l.replace(/^[-•*\d.)\s]+/, '').trim()).filter(Boolean).map(l => {
        const m = /^(.*?)[\s:–-]+\$?(\d+(?:\.\d+)?)\s*$/.exec(l);
        return m ? [m[1].trim(), m[2]] : [l, ''];
      });
      return { intent: 'table', text: `Here it is as a table:\n\n${md.table([['Item', 'Amount'], ...rows])}` };
    }
    if (has('list', 'bullet', 'points')) {
      const items = (pasted.includes('\n') ? pasted.split('\n') : pasted.split(/,|(?<=[.!?])\s+/)).map(s => s.replace(/^[-•*\d.)\s]+/, '').replace(/[.]$/, '').trim()).filter(Boolean);
      return { intent: 'list', text: `Here is your list:\n\n${items.map(i => '- ' + i[0].toUpperCase() + i.slice(1)).join('\n')}` };
    }
    if (has('add', 'total', 'sum', 'how much')) {
      const nums = (pasted.match(/\d+(?:\.\d+)?/g) || []).map(Number);
      const tot = nums.reduce((a, b) => a + b, 0);
      return { intent: 'total', text: `I found ${nums.length} numbers. Added together they make **${+tot.toFixed(2)}**.\n\n${nums.join(' + ')} = ${+tot.toFixed(2)}` };
    }
    if (has('polite', 'nicer', 'friendly', 'rewrite', 'better', 'improve', 'formal')) {
      const r = fixSpelling(pasted);
      return { intent: 'rewrite', text: `Here is a friendlier version:\n\nHello,\n\nI hope you are doing well. ${r.text}\n\nThank you very much for your time.\n\nKind regards,\n[Your name]` };
    }
    if (has('translate', 'croatian', 'hrvatski')) {
      return { intent: 'translate', text: 'In this practice version I can only translate a few words. Here are some useful ones:\n\n| English | Croatian |\n| Hello | Bok |\n| Thank you | Hvala |\n| Good morning | Dobro jutro |\n| Grandma | Baka |\n| Love | Ljubav |' };
    }
    return { intent: 'pasted', text: `Thanks for sharing this text! It has ${sentences(pasted).length} sentence(s) and ${(pasted.match(/\S+/g) || []).length} words.\n\nYou can ask me to **fix the spelling**, **make it shorter**, **turn it into a list**, or **make it more polite**.` };
  }

  const recipeKey = Object.keys(RECIPE_KEYS).find(k => p.includes(k));
  if ((hasP('recipe', 'how do i make', 'how to make', 'how to cook', 'cook') && recipeKey) || (recipeKey && hasP('recipe'))) {
    const r = RECIPES[RECIPE_KEYS[recipeKey]];
    return { intent: 'recipe', text: `**${r.title}** (serves ${r.serves})\n\n**Ingredients:**\n${r.ing.map(i => '- ' + i).join('\n')}\n\n**Steps:**\n${r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\nEnjoy!` };
  }
  if (hasP('recipe')) {
    const r = RECIPES.soup;
    return { intent: 'recipe', text: `Here is a simple, cozy recipe:\n\n**${r.title}**\n\n**Ingredients:**\n${r.ing.map(i => '- ' + i).join('\n')}\n\n**Steps:**\n${r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}` };
  }
  if (hasP('shopping', 'grocery', 'groceries')) {
    const items = [['Milk', '1 carton', '4.29'], ['Bread', '1 loaf', '3.49'], ['Eggs', '1 dozen', '4.99'], ['Apples', '6', '3.99'], ['Chicken', '1 kg', '12.50'], ['Rice', '1 bag', '5.79'], ['Carrots', '1 bag', '2.49'], ['Coffee', '1 bag', '9.99']];
    if (hasP('table', 'price', 'cost', 'excel')) return { intent: 'shopping-table', text: `Here is a shopping list with prices:\n\n${md.table([['Item', 'Quantity', 'Price'], ...items])}\n\nTip: paste this into Excel and use AutoSum to get the total.` };
    return { intent: 'shopping', text: `Here is a simple weekly shopping list:\n\n${items.map(i => `- ${i[0]} (${i[1]})`).join('\n')}` };
  }
  if (hasP('budget', 'expenses', 'spending')) {
    return { intent: 'budget', text: `Here is a simple monthly budget you can copy into Excel:\n\n${md.table([['Category', 'Amount'], ['Rent', '1200'], ['Groceries', '450'], ['Electricity', '85'], ['Phone', '55'], ['Transportation', '120'], ['Fun', '100'], ['Savings', '200']])}\n\nUse **=SUM()** to add up the total.` };
  }
  if (hasP('invitation', 'invite')) return { intent: 'invitation', text: letter('invitation') };
  if (hasP('letter', 'note', 'card', 'email', 'message', 'write')) {
    const who = (/to (my )?([a-z]+)/i.exec(prompt) || [])[2];
    const W = who ? who[0].toUpperCase() + who.slice(1) : '';
    const kind = hasP('birthday') ? 'birthday' : hasP('landlord', 'repair', 'leak') ? 'landlord' : hasP('doctor', 'appointment') ? 'doctor' : hasP('sorry', 'apolog') ? 'sorry' : 'thanks';
    return { intent: 'letter', text: `Here is a ${kind === 'thanks' ? 'thank-you' : kind} note you can use:\n\n${letter(kind, ['My', 'The', 'A'].includes(W) ? '' : W)}` };
  }
  if (hasP('trip', 'visit', 'travel', 'itinerary', 'vacation', 'holiday') || Object.keys(TRIPS).some(k => p.includes(k) && hasP('plan', 'see', 'do in'))) {
    const k = Object.keys(TRIPS).find(x => p.includes(x)) || 'banff';
    return { intent: 'trip', text: `Here is a simple plan for ${k[0].toUpperCase() + k.slice(1)}:\n\n${TRIPS[k].map(x => '- ' + x).join('\n')}\n\nHave a wonderful trip!` };
  }
  const gKey = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length).find(k => p.includes(k));
  if (gKey && hasP('what', 'how', 'explain', 'mean', 'tell me', 'why', '?')) return { intent: 'explain', text: GLOSSARY[gKey] };
  if (hasP('joke', 'funny')) return { intent: 'joke', text: JOKES[prompt.length % JOKES.length] };
  if (hasP('fact', 'interesting')) return { intent: 'fact', text: `Here's a fun fact: ${FACTS[prompt.length % FACTS.length]}` };
  if (hasP('poem')) return { intent: 'poem', text: 'Here is a short poem:\n\nThe kettle sings, the morning\'s new,\nThe sky outside is soft and blue.\nA cup of tea, a happy start,\nA little time to rest the heart.' };
  if (hasP('weather', 'temperature', 'forecast')) return { intent: 'weather', text: "I can't look up live weather in this practice version. Try the website **weathernow.ca** in a new tab: type it in the address bar and press Enter." };
  if (/^(hi|hello|hey|good (morning|afternoon|evening))\b/.test(p)) return { intent: 'hello', text: 'Hello! It\'s nice to meet you. What would you like help with today? You can ask me a question, ask for a recipe, or ask me to write a note.' };
  if (hasP('thank')) return { intent: 'thanks', text: "You're very welcome! I'm happy to help any time." };
  if (gKey) return { intent: 'explain', text: GLOSSARY[gKey] };
  return { intent: 'other', text: `That's a good question! In this practice version of Claude I know about recipes, letters, shopping lists, budgets, trips and computer words.\n\nTry asking:\n- Give me a recipe for pancakes\n- Write a birthday card for my sister\n- What is a folder?\n- Make a shopping list with prices` };
}

// Markdown-lite to HTML (for display and for pasting into Word).
export function mdToHtml(text) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const blocks = text.split(/\n{2,}/);
  return blocks.map(b => {
    const ls = b.split('\n');
    if (ls.every(l => /^\|.*\|$/.test(l.trim()))) {
      const rows = ls.map(l => l.trim().slice(1, -1).split('|').map(c => c.trim()));
      return `<table class="wd-table"><tr>${rows[0].map(c => `<th>${inline(c)}</th>`).join('')}</tr>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table>`;
    }
    if (ls.every(l => /^- /.test(l))) return `<ul>${ls.map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (ls.every(l => /^\d+\. /.test(l))) return `<ol>${ls.map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    if (/^- /.test(ls[ls.length - 1]) && !/^- /.test(ls[0])) return `<p>${inline(ls[0])}</p><ul>${ls.slice(1).map(l => `<li>${inline(l.replace(/^- /, ''))}</li>`).join('')}</ul>`;
    if (/^\d+\. /.test(ls[ls.length - 1]) && !/^\d+\. /.test(ls[0])) return `<p>${inline(ls[0])}</p><ol>${ls.slice(1).map(l => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
    return `<p>${ls.map(inline).join('<br>')}</p>`;
  }).join('');
}

// Plain text for pasting into Notepad or Excel: tables become tab-separated rows.
export function mdToPlain(text) {
  return text.split('\n').map(l => {
    const t = l.trim();
    if (/^\|.*\|$/.test(t)) return t.slice(1, -1).split('|').map(c => c.trim()).join('\t');
    return l.replace(/\*\*(.+?)\*\*/g, '$1');
  }).join('\n');
}
