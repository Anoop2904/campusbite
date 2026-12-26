// CampusBite scripted engine: reads a request in English or Hinglish, applies hard rules
// (diet, all-in budget, arrival time, hostel gate, open hours), ranks the rest and explains the picks.
(function (g) {
  const D = g.CB_DATA;
  const PLATFORM = 12, GST = 0.05, FREE_DELIVERY_FROM = 99;

  const has = (q, words) => words.some((w) => new RegExp('(^|[^a-z])' + w + '([^a-z]|$)').test(q));
  const fmtTime = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; let h = Math.floor(m / 60), mm = m % 60; const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + (mm ? ':' + String(mm).padStart(2, '0') : '') + ' ' + ap; };

  const MOODS = {
    sweet: ['sweet', 'meetha', 'mitha', 'meethi', 'dessert', 'desserts', 'mithai', 'cake', 'ice cream', 'icecream', 'kuch meetha'],
    spicy: ['spicy', 'teekha', 'tikha', 'chatpata', 'chatpati', 'masaledar', 'tangy'],
    filling: ['filling', 'pet bhar', 'peth bhar', 'pet bhar ke', 'heavy', 'bhookh', 'bhook', 'bhukh', 'hungry', 'full meal', 'proper meal', 'proper khana', 'starving'],
    light: ['light', 'halka', 'halki', 'not heavy', 'something light'],
    healthy: ['healthy', 'protein', 'gym', 'fit', 'high protein', 'diet food', 'clean'],
    comfort: ['comfort', 'ghar jaisa', 'ghar ka', 'homestyle', 'home style', 'home food', 'sick', 'bimar', 'unwell', 'fever', 'sad', 'maa', 'mom'],
  };
  const CATS = {
    biryani: ['biryani', 'biriyani', 'biryaani'], momos: ['momos', 'momo'], maggi: ['maggi', 'maggie'], pizza: ['pizza', 'pizzas'],
    burger: ['burger', 'burgers'], roll: ['roll', 'rolls', 'wrap', 'kathi', 'frankie'], paratha: ['paratha', 'parathe', 'parantha', 'parathas'],
    thali: ['thali', 'roti sabzi', 'dal roti'], chinese: ['chinese', 'fried rice', 'manchurian', 'hakka', 'schezwan', 'noodles', 'chowmein'],
    south: ['dosa', 'idli', 'south indian', 'uttapam', 'sambar'], khichdi: ['khichdi', 'khichri'], drink: ['chai', 'tea', 'coffee', 'lassi', 'shake', 'milkshake', 'drink'],
    snack: ['snack', 'snacks', 'samosa', 'kachori', 'fries', 'poha'], rice: ['rice', 'chawal', 'rajma chawal', 'curry rice'], bowl: ['bowl', 'rice bowl'],
    dessert: ['gulab jamun', 'rasgulla', 'jalebi', 'brownie', 'falooda', 'kulfi'],
  };

  // Small typo fixer: "bryani" -> "biryani", "parata" -> "paratha".
  const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const VOCAB = [...new Set([...Object.values(MOODS), ...Object.values(CATS)].flat().filter((w) => !w.includes(' ') && w.length >= 4).concat(['under', 'filling', 'paneer', 'chicken', 'lecture', 'dessert', 'coffee', 'night', 'late', 'right', 'mess', 'class', 'with', 'that', 'this', 'have', 'want', 'some', 'what', 'khana', 'hostel', 'tonight', 'kuch', 'chahiye', 'lunch', 'dinner', 'breakfast', 'friends', 'people', 'order', 'cheap', 'sasta', 'jaldi', 'meetha', 'thoda', 'abhi', 'aaj']))];
  const fixTypos = (q) => q.replace(/[a-z]{4,}/g, (w) => { if (VOCAB.includes(w) || ABSENT[w] || SAME[w]) return w; let best = null, bd = 9; for (const v of VOCAB) { if (Math.abs(v.length - w.length) > 2) continue; const k = lev(w, v); if (k < bd) { bd = k; best = v; } } return bd <= (w.length >= 6 ? 2 : 1) ? best : w; });
  const INGR = { paneer: ['paneer'], chicken: ['chicken'], egg: ['egg', 'eggs', 'anda', 'omelette'], aloo: ['aloo', 'potato'], rajma: ['rajma'], chole: ['chole', 'chana'], dal: ['dal', 'daal'],
    cheese: ['cheese'], fish: ['fish'], gobhi: ['gobhi', 'gobi'], mango: ['mango'], chocolate: ['chocolate', 'choco'], oreo: ['oreo'] };
  const GENERIC = ['food', 'khana', 'eat', 'hungry', 'meal', 'something', 'anything', 'kuch', 'order', 'craving', 'bhook', 'bhookh', 'surprise', 'recommend', 'suggest', 'pick'];
  const STOP = new Set(['kuch', 'some', 'something', 'want', 'chahiye', 'under', 'with', 'and', 'the', 'for', 'hai', 'khana', 'food', 'order', 'please', 'mujhe', 'mein', 'ke', 'andar', 'tak', 'before', 'class', 'lab']);

  // Words that mean a group of dishes. Based on dish names only, so it is a preference filter, not an allergy check.
  const GROUPS = { milk: /milk|lassi|shake|doi|curd|raita|kulfi|falooda|rabri|ice cream|coffee|chai|rasgulla|gulab|paneer|cheese|pizza|margherita|farmhouse|pepperoni|makhani|butter|cake|brownie|kadhi|thali/i,
    meat: /chicken|fish|mutton/i, egg: /egg|omelette|anda|cake|brownie/i, chicken: /chicken|pepperoni/i, potato: /aloo|potato|fries|samosa|masala dosa/i, rice: /rice|chawal|biryani|khichdi|idli/i, maida: /pizza|margherita|farmhouse|pepperoni|burger|momos|bhature|luchi|roll|samosa|bread|cake/i };
  const SAME = { doodh: 'milk', dairy: 'milk', lassi: 'lassi', murga: 'chicken', murgi: 'chicken', aloo: 'potato', aaloo: 'potato', anda: 'egg', eggs: 'egg', chawal: 'rice', panner: 'paneer' };
  const NEG_SKIP = new Set(['kuch', 'mujhe', 'mera', 'aaj', 'abhi', 'bhi', 'main', 'mein', 'hai', 'wala', 'wali', 'khana', 'food', 'mess', 'order', 'please', 'but', 'time', 'aur', 'and', 'zyada', 'jyada', 'bahut', 'bilkul', 'ekdum', 'ghar', 'pata', 'mann', 'class']);
  // Foods students ask for that no demo kitchen sells, with the nearest thing that is on a menu.
  const ABSENT = { sandwich: 'roll', sandwiches: 'roll', pasta: 'noodles', shawarma: 'roll', kebab: 'roll', kebabs: 'roll', sushi: 'rice', tacos: 'roll', taco: 'roll', salad: 'bowl', soup: 'khichdi', dhokla: 'poha', steak: 'thali', waffle: 'dessert', waffles: 'dessert', pancake: 'dessert', pancakes: 'dessert', donut: 'dessert', donuts: 'dessert', kheer: 'dessert', halwa: 'dessert', nuggets: 'momos', haleem: 'biryani', nachos: 'snack', ramen: 'noodles' };

  function parse(text, ctx) {
    let q = ' ' + fixTypos(text.toLowerCase().replace(/\bnahin\b|\bnahii\b|\bnai\b|\bnhi\b/g, 'nahi')).replace(/₹/g, ' ₹').replace(/(^|\s)rs\.?\s*(?=\d)|(\d)\s*rs\b/g, ' ').replace(/\s+/g, ' ') + ' ';
    const p = { text, excl: [], ingr: [], mild: false, allergy: false, moods: [], cats: [], budget: null, deadline: null, deadlineWhy: null, quick: false, diet: null, vrat: false, group: 1, cheap: false, novel: false, usual: false, late: false, notes: [] };
    // allergies: the demo cannot verify ingredients, so it stops instead of guessing
    if (/allerg|intoleran|celiac|coeliac|gluten|peanut|tree nut|nut[- ]free|lactose|anaphyla/.test(q)) p.allergy = true;
    // Hinglish puts the "no" after the food: "paneer nahi chahiye", "chicken mat dena", "pyaaz ke bina"
    const drop = (w) => {
      w = SAME[w] || w;
      if (['spicy', 'teekha', 'tikha', 'spice', 'chilli', 'mirchi', 'mirch', 'masaledar'].includes(w)) p.mild = true;
      else if (['sweet', 'sweets', 'meetha', 'mitha', 'meethi', 'dessert', 'mithai', 'cheeni'].includes(w)) p.excl.push('sweet');
      else if (['pyaaz', 'onion', 'garlic', 'lehsun'].includes(w)) p.diet0 = 'jain';
      else if (['heavy', 'bhari', 'bhook', 'bhookh', 'bhukh'].includes(w)) p.moods0 = ['light'];
      else if (!p.excl.includes(w)) p.excl.push(w.length > 4 ? w.replace(/s$/, '') : w);
    };
    q = q.replace(/([a-z]+)((?:\s+(?:aur|ya|or|and)\s+[a-z]+)?)\s+(?:nahi|mat|bilkul nahi|zyada nahi)(?=\s|[,.!?]|$)(?:\s+(?:chahiye|chaiye|dena|do|khana|khaana|khate|khata|khati|lana|daalna|dalna|chalega|pasand|hona|ho|hai|karna))*/g, (all, w, more) => {
      const ws = [w].concat((more.match(/[a-z]+/g) || []).filter((x) => !['aur', 'ya', 'or', 'and'].includes(x)));
      if (ws.some((x) => ['paise', 'paisa'].includes(x))) return ' paise nahi ';
      const keep = ws.filter((x) => x.length > 2 && !NEG_SKIP.has(x)); if (!keep.length) return all; keep.forEach(drop); return ' ';
    });
    q = q.replace(/([a-z]{3,})\s+(?:ke bina|chhod ke|chhodke|chod ke|hata ke|hatao|ke alawa)(?=\s|[,.!?]|$)/g, (all, w) => { if (NEG_SKIP.has(w)) return all; drop(w); return ' '; });
    // exclusions first: "nothing sweet", "not spicy", "no chicken", "without paneer"
    q = q.replace(/(^|\s)(?:no|not|nothing|without|avoid|except|zero|bina|dont want|don't want|do not want)\s+(?:too\s+|very\s+|more\s+|any\s+)?([a-z]+)/g, (all, pre, w) => {
      if (['heavy', 'onion', 'garlic', 'pyaaz', 'veg'].includes(w)) return all;
      if (['spicy', 'teekha', 'tikha', 'spice', 'chilli', 'mirchi'].includes(w)) { p.mild = true; return ' '; }
      if (['sweet', 'sweets', 'meetha', 'dessert', 'desserts', 'sugar', 'mithai'].includes(w)) { p.excl.push('sweet'); return ' '; }
      if (NEG_SKIP.has(w)) return all;
      if (w.length >= 3) { drop(w); return ' '; }
      return all;
    });
    if (has(q, ['mild', 'not too spicy', 'less spicy', 'kam teekha'])) p.mild = true;
    // durations: "in 30 min", "30 min mein"
    let m = q.match(/(?:in|within|under)?\s*(\d{1,3})\s*(?:min|mins|minute|minutes)\b/);
    if (m) { p.deadline = ctx.now + +m[1]; p.deadlineWhy = 'within ' + m[1] + ' min'; p.deadlineHi = m[1] + ' min ke andar'; q = q.replace(m[0], ' '); }
    // clock times: "at 2", "2 pm", "11 baje", "3:30", "before 11"
    const tm = q.match(/(?:at|by|before|@|till|until)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)?(?=[^\d]|$)/g) || [];
    for (const raw of tm) {
      const t = raw.match(/(at|by|before|@|till|until)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|baje)?/);
      const h = +t[2], min = t[3] ? +t[3] : 0;
      const timey = t[1] || t[3] || t[4];
      if (!timey || h > 23) continue;
      let v = (t[4] === 'pm' && h < 12 ? h + 12 : t[4] === 'am' && h === 12 ? 0 : h) * 60 + min;
      const cls = /class|lecture|lab|exam|quiz|tutorial|meeting/.test(q);
      if (cls && !t[4]) {
        // classes run 8 am to 8 pm, so "class at 2" means 2 pm; one that already started today is no deadline now
        v = (h < 8 ? h + 12 : h) * 60 + min;
        if (v <= ctx.now) { q = q.replace(raw, ' '); break; }
      } else if (!t[4] || t[4] === 'baje') { while (v <= ctx.now) v += 720; }
      else if (v <= ctx.now) v += 1440;
      p.deadline = cls ? v - 10 : v; const word = cls ? q.match(/class|lecture|lab|exam|quiz|tutorial|meeting/)[0] : null;
      p.deadlineWhy = (cls ? 'before your ' + word + ' at ' : 'by ') + fmtTime(v); p.deadlineHi = cls ? fmtTime(v) + ' ki ' + word + ' se pehle' : fmtTime(v) + ' tak'; p.classy = cls; if (cls) { p.classAt = v; p.classWord = word; }
      q = q.replace(raw, ' ');
      break;
    }
    if (p.deadline == null && /class|lecture|lab|exam|quiz/.test(q)) {
      const nc = (ctx.timetable || []).filter((c) => c.day === ctx.weekday && c.start > ctx.now).sort((a, b) => a.start - b.start)[0];
      if (nc) { p.deadline = nc.start - 10; p.deadlineWhy = 'before your ' + nc.name + ' at ' + fmtTime(nc.start); p.deadlineHi = fmtTime(nc.start) + ' ki ' + nc.name + ' se pehle'; p.classy = true; p.classAt = nc.start; p.classWord = 'class'; }
    }
    if (has(q, ['jaldi', 'quick', 'quickly', 'asap', 'urgent', 'fast delivery', 'jaldi se', 'turant', 'hurry'])) { p.quick = true; if (p.deadline == null) { p.deadline = ctx.now + 30; p.deadlineWhy = 'within 30 min'; p.deadlineHi = '30 min ke andar'; } }
    // group: "for 3", "3 log", "4 of us"
    m = q.match(/(?:for|hum)\s*(\d)\s*(?:people|log|friends|of us|logon|jan)?|(\d)\s*(?:log|people|friends|of us|logon)\b/);
    if (m) { p.group = Math.min(8, +(m[1] || m[2])); q = q.replace(m[0], ' '); }
    else if (has(q, ['group', 'dosto', 'friends', 'roommates', 'wing'])) p.group = 3;
    // money: remaining numbers
    m = q.match(/(\d{2,4})/);
    if (m && +m[1] >= 20) p.budget = +m[1];
    if (has(q, ['each', 'per person', 'per head', 'apiece', 'har ek'])) p.budgetEach = true;
    if (has(q, ['total', 'in all', 'altogether', 'overall', 'for all', 'combined'])) p.budgetTotal = true;
    m = q.match(/\b(breakfast|lunch|dinner|snacks?)\b/); if (m) p.meal = m[1].replace(/s$/, '');
    if (has(q, ['sasta', 'sasti', 'cheap', 'cheapest', 'kam paise', 'broke', 'month end', 'month-end', 'kanjoos', 'paise nahi', 'low budget', 'budget'])) p.cheap = true;
    // diet
    if (has(q, ['jain', 'no onion', 'no garlic', 'bina pyaaz', 'without onion'])) p.diet = 'jain';
    else if (has(q, ['chicken', 'non veg', 'nonveg', 'non-veg', 'mutton', 'fish', 'meat'])) p.diet = 'n';
    else if (has(q, ['egg', 'anda', 'eggs', 'omelette'])) p.diet = 'e';
    else if (has(q, ['veg', 'vegetarian', 'shakahari'])) p.diet = 'v';
    if (p.diet0 && !p.diet) p.diet = p.diet0; if (p.moods0) p.moods.push(...p.moods0);
    if (has(q, ['vrat', 'fasting', 'navratri', 'upvas', 'ekadashi', 'fast hai', 'fast rakha'])) p.vrat = true;
    for (const [k, ws] of Object.entries(MOODS)) if (has(q, ws)) p.moods.push(k);
    for (const [k, ws] of Object.entries(CATS)) if (has(q, ws)) p.cats.push(k);
    if (p.cats.includes('dessert') && !p.moods.includes('sweet')) p.moods.push('sweet');
    if (has(q, ['different', 'new', 'naya', 'kuch naya', 'something else', 'surprise', 'bored'])) p.novel = true;
    if (has(q, ['usual', 'same as last', 'phir se', 'again', 'regular'])) p.usual = true;
    if (has(q, ['late night', 'raat', 'midnight', 'night'])) p.late = true;
    // named ingredients must appear in the dish: "paneer under 100" never becomes poha
    for (const [w, al] of Object.entries(INGR)) if (has(q, al) && !p.excl.includes(w)) p.ingr.push(w);
    p.absent = Object.keys(ABSENT).find((w) => has(q, [w])) || null; if (p.absent) p.near = ABSENT[p.absent];
    p.words = (q.match(/[a-z]{3,}/g) || []).filter((w) => !STOP.has(w));
    // does the request say anything the demo understands?
    const named = p.words.some((w) => w.length >= 4 && D.dishes.some((d) => d.name.toLowerCase().includes(w)));
    p.unknown = !!text.trim() && !(p.absent || p.moods.length || p.cats.length || p.ingr.length || p.excl.length || p.mild || p.allergy || p.budget || p.deadline != null || p.group > 1 || p.cheap || p.novel || p.usual || p.late || p.quick || p.vrat || p.diet || p.meal || named || has(q, GENERIC));
    return p;
  }

  const absNow = (m) => (m < 300 ? m + 1440 : m);
  function eta(r) { return Math.round((r.prep + r.km * 4 + 6) * 1.15); } // an estimate with some slack, not the best case
  function price(d, r, n = 1) {
    const food = d.price * n, pack = r.pack * n, delivery = food >= FREE_DELIVERY_FROM ? 0 : r.fee, gst = Math.round(food * GST);
    return { food, pack, delivery, deliveryWas: r.fee, platform: PLATFORM, gst, total: food + pack + delivery + PLATFORM + gst };
  }
  function month(ctx) {
    const spent = ctx.history.filter((h) => h.day <= ctx.day).reduce((s, h) => s + h.paid, 0);
    const left = ctx.budgetMonth - spent, daysLeft = ctx.daysInMonth - ctx.day + 1;
    const perDay = Math.max(0, Math.round(left / daysLeft));
    const avgSoFar = spent / Math.max(1, ctx.day - 1);
    const runsOutDay = avgSoFar > 0 ? Math.min(ctx.daysInMonth + 1, ctx.day + Math.floor(left / avgSoFar)) : ctx.daysInMonth + 1;
    return { spent, left, daysLeft, perDay, avgSoFar: Math.round(avgSoFar), runsOutDay };
  }
  const isSkip = (txt) => { const low = (txt || '').toLowerCase(), main = low.split(/[,/]/)[0]; return D.skipWords.some((w) => low.includes(w)) && !D.likeWords.some((w) => main.includes(w)); };
  function messNow(ctx) {
    const menu = ctx.mess && ctx.mess[ctx.weekday]; if (!menu) return null;
    const order = ['breakfast', 'lunch', 'snacks', 'dinner'];
    for (const meal of order) {
      const [a, b] = D.messTimes[meal];
      if (ctx.now < b) {
        const dish = menu[meal] || ''; const low = dish.toLowerCase();
        const skip = isSkip(dish);
        return { meal, dish, start: a, end: b, skip, main: dish.split(/[,/]/)[0].trim() };
      }
    }
    return null;
  }
  const isSweet = (d) => d.tags.includes('sweet') || d.cat === 'dessert' || /lassi|shake|doi|jalebi|gulab|rasgulla|kulfi|rabri|brownie|cake|falooda/i.test(d.name);
  const isSpicy = (d) => d.tags.includes('spicy') || /chilli|schezwan|peri|65|mysore|spicy/i.test(d.name);
  const ratings = (r) => Math.round(r.campus * 24 + r.km * 17 + r.prep * 2); // sample rating count
  function dietOk(d, diet, vrat) {
    if (vrat && !d.vrat) return false;
    if (diet === 'jain') return d.jain;
    if (diet === 'v') return d.diet === 'v';
    if (diet === 'e') return d.diet !== 'n';
    return true;
  }

  function recommend(text, ctx, opts = {}) {
    const p = opts.parsed || parse(text, ctx);
    const mo = month(ctx), mess = messNow(ctx), nowA = absNow(ctx.now);
    const notes = [];
    // Diet is a hard rule from the profile. A request can narrow it, never widen it.
    const rank = { jain: 0, v: 1, e: 2, n: 3 };
    let diet = ctx.diet;
    if (p.diet && rank[p.diet] < rank[diet]) diet = p.diet;
    if (p.diet && rank[p.diet] > rank[ctx.diet]) notes.push('Your profile is set to ' + ({ jain: 'Jain', v: 'veg', e: 'egg + veg' })[ctx.diet] + ', so these picks follow it. Change it in Profile.');
    const vrat = p.vrat || ctx.vrat;
    const n = p.group, base = { p, picks: [], mo, mess, notes, filters: [], facts: [] };
    if (p.allergy) return { ...base, reason: 'This demo cannot verify ingredients or cross-contact.', facts: [['alert', 'Please check allergens with the restaurant before you order.'], ['alert', 'CampusBite never labels a dish allergy-safe.']], chips: [], blocked: 'allergy' };
    if (p.unknown) return { ...base, reason: 'What would you like to eat?', facts: [['spark', 'Try a dish, a budget, a time or a mood, like \u201cfilling under \u20B9150 before class\u201d.']], chips: [['Try a dish', 'Paratha'], ['Set a budget', 'Something filling under \u20B9150'], ['Surprise me', 'Surprise me']], blocked: 'unknown' };
    if (p.absent && !p.cats.length) {
      const cap2 = p.budget ? ' under \u20B9' + p.budget : '', nm = p.absent.replace(/(?<!s)s$/, '');
      return { ...base, reason: 'No ' + nm + ' on the menus near you.', facts: [['spark', 'None of the ' + Object.keys(D.restaurants).length + ' demo kitchens sells it. The closest is ' + ({ roll: 'a roll', noodles: 'noodles', rice: 'a rice dish', bowl: 'a bowl', khichdi: 'khichdi', poha: 'poha', thali: 'a thali', dessert: 'a dessert', momos: 'momos', biryani: 'biryani', snack: 'a snack' })[p.near] + '.']], chips: [['Show ' + ({ roll: 'rolls', bowl: 'bowls', dessert: 'desserts', snack: 'snacks' }[p.near] || p.near) + cap2, p.near + cap2], ['Anything' + (cap2 || ' filling'), 'something filling' + cap2], ['Edit request', '__edit']], blocked: 'absent' };
    }
    if (n > 1 && p.budget && !p.budgetEach && !p.budgetTotal) {
      const t = text.trim();
      return { ...base, reason: '\u20B9' + p.budget + ' total or per person?', facts: [['wallet', 'For ' + n + ' people. Pick one and the prices update.']], chips: [['\u20B9' + p.budget + ' total', t + ' total'], ['\u20B9' + p.budget + ' each', t + ' each']], blocked: 'group' };
    }
    // Budget: an asked figure is per person, all-in. Otherwise, near month-end, today's allowance applies.
    let budget = p.budget ? (p.budgetTotal && n > 1 ? Math.floor(p.budget / n) : p.budget) : null, budgetWhy = p.budget ? 'asked' : null;
    if (!budget && (p.cheap || mo.perDay < 120)) { budget = Math.max(60, Math.min(mo.perDay, p.cheap ? 130 : mo.perDay)); budgetWhy = 'allowance'; }
    // Arrival: asked deadline, else the hostel gate when it is the evening.
    let deadline = p.deadline, deadlineWhy = p.deadlineWhy, deadlineHi = p.deadlineHi;
    const gateA = ctx.gate < 300 ? ctx.gate + 1440 : ctx.gate;
    if (nowA >= gateA) return { ...base, reason: 'Your hostel gate closed at ' + fmtTime(ctx.gate) + ', so no delivery can reach you now. It opens again at 6 am.', chips: ['Plan tomorrow\u2019s breakfast'], blocked: 'gate' };
    if (deadline == null || absNow(deadline) > gateA) { if (nowA + 120 > gateA) { deadline = ctx.gate; deadlineWhy = 'before the hostel gate shuts at ' + fmtTime(ctx.gate); deadlineHi = 'gate band hone (' + fmtTime(ctx.gate) + ') se pehle'; } }

    const all = D.dishes.map((d) => { const r = D.restaurants[d.rid]; const pr = price(d, r, n); return { d, r, pr, per: Math.round(pr.total / n), eta: eta(r) }; });
    const hist = new Set(ctx.history.map((h) => h.dish)), histCats = new Set(ctx.history.map((h) => D.dishes.find((x) => x.id === h.dish)?.cat));
    const checks = [
      ['open', (x) => nowA >= x.r.open[0] * 60 && nowA + x.eta <= x.r.open[1] * 60 + 30],
      ['diet', (x) => dietOk(x.d, diet, vrat)],
      ['cat', (x) => !p.cats.length || p.cats.includes(x.d.cat) || (p.cats.includes('drink') && x.d.cat === 'dessert' && /shake|lassi/i.test(x.d.name)) || (p.cats.includes('rice') && x.d.cat === 'bowl')],
      ['sweet', (x) => !p.moods.includes('sweet') || x.d.tags.includes('sweet')],
      ['spicy', (x) => !p.moods.includes('spicy') || (isSpicy(x.d) && !isSweet(x.d))],
      ['main', (x) => p.cats.length || p.moods.includes('sweet') || p.ingr.length || (vrat && x.d.cat !== 'drink') || !['drink', 'side', 'dessert'].includes(x.d.cat)],
      ['ingr', (x) => p.ingr.every((w) => INGR[w].some((a) => x.d.name.toLowerCase().includes(a)))],
      ['excl', (x) => !p.excl.some((w) => (w === 'sweet' ? isSweet(x.d) : GROUPS[w] ? GROUPS[w].test(x.d.name) || (w === 'milk' && x.d.cat === 'pizza') : x.d.name.toLowerCase().includes(w) || x.d.tags.includes(w) || x.d.cat === w))],
      ['mild', (x) => !p.mild || !isSpicy(x.d)],
      ['fill', (x) => !p.moods.includes('filling') || x.d.fill >= 4],
      ['seen', (x) => !(opts.exclude || []).includes(x.d.id)],
      ['budget', (x) => !budget || x.per <= budget],
      ['time', (x) => deadline == null || nowA + x.eta <= absNow(deadline)],
    ];
    const pass = (x, skip) => checks.every(([k, f]) => k === skip || f(x));
    let ok = all.filter((x) => pass(x)), tight = false;
    // The daily guide is advice. When nothing fits it, show the cheapest real meals and say so.
    if (!ok.length && budgetWhy === 'allowance') { const rest = all.filter((x) => pass(x, 'budget')); if (rest.length) { ok = rest; tight = true; budget = null; budgetWhy = null; } }
    // the request in plain words, shown above the results and kept through follow-ups
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const filters = [({ jain: 'Jain', v: 'Vegetarian', e: 'Veg and egg', n: 'Any diet' })[diet] + (vrat ? ', vrat' : '')];
    p.ingr.forEach((w) => filters.push(cap(w))); p.cats.forEach((c) => filters.push(CAT_LABEL[c] || c));
    if (p.meal) filters.push(cap(p.meal)); p.moods.forEach((m) => filters.push(cap(m)));
    if (p.mild) filters.push('Mild only'); p.excl.forEach((w) => filters.push(w === 'sweet' ? 'No sweets' : 'No ' + w));
    if (budget) filters.push((budgetWhy === 'allowance' ? 'Up to today\u2019s \u20B9' : 'Up to \u20B9') + budget + (n > 1 ? ' each' : ''));
    if (n > 1) filters.push('For ' + n);
    if (deadline != null) filters.push('At the gate by ' + fmtTime(deadline));
    base.filters = filters;

    const wantFill = p.moods.includes('filling') || (!p.moods.length && !p.cats.length && mess && mess.skip);
    const score = (x) => {
      let s = x.r.campus * 2;
      const nm = x.d.name.toLowerCase();
      for (const w of p.words || []) if (nm.includes(w)) s += 4;
      for (const m of p.moods) if (x.d.tags.includes(m) || (m === 'comfort' && x.d.tags.includes('homestyle'))) s += 3;
      if (wantFill) s += x.d.fill * 1.4;
      if (p.moods.includes('light')) s += (6 - x.d.fill) * 0.9;
      if (p.moods.includes('healthy') && x.d.tags.includes('protein')) s += 1.5;
      if (budget || p.cheap) s += (x.d.fill / x.per) * 180;
      if (p.quick) s += (40 - x.eta) / 6;
      if (p.late && x.d.tags.includes('late')) s += 2;
      if (hist.has(x.d.id)) s += p.novel ? -6 : p.usual ? 6 : 1;
      else if (histCats.has(x.d.cat)) s += p.novel ? -2 : 1;
      if (!budget && x.per > mo.perDay * 1.5) s -= 2;
      s += Math.max(-3, Math.min(3, (ctx.likes || {})[x.d.cat] || 0)) * 2 + ((ctx.dislikes || {})[x.d.id] ? -8 : 0);
      return s;
    };
    ok.forEach((x) => (x.s = score(x)));
    ok.sort((a, b) => (tight ? a.per - b.per || b.s - a.s : b.s - a.s));
    const picks = [], used = new Set();
    for (const x of ok) { if (used.has(x.r.id)) continue; used.add(x.r.id); picks.push(x); if (picks.length === 3) break; }

    if (!picks.length) {
      // Say which rule blocked everything, in the student's own terms, and the closest option.
      const fill = p.moods.includes('filling') ? 'filling ' : '';
      const what = p.ingr.length ? p.ingr[0] + ' dishes' : p.cats.length ? (CAT_LABEL[p.cats[0]] || p.cats[0]).toLowerCase() : fill + (p.meal || (p.classAt ? (mess ? mess.meal : 'meal') : 'meal'));
      const fits = p.ingr.length || /s$/.test(what) ? 'fit' : 'fits';
      const by = deadline != null ? ' by ' + fmtTime(deadline) : '';
      const order = (p.diet && rank[p.diet] > rank[ctx.diet]) ? ['diet'] : [];
      for (const k of order.concat(['budget', 'time', 'ingr', 'cat', 'sweet', 'spicy', 'mild', 'excl', 'fill', 'seen', 'open'])) {
        const near = all.filter((x) => pass(x, k)).sort((a, b) => (k === 'time' ? a.eta - b.eta : a.per - b.per))[0];
        if (!near && k !== 'diet') continue;
        const t = text.trim();
        if (k === 'diet') return { ...base, reason: 'Your profile is set to ' + ({ jain: 'Jain', v: 'vegetarian', e: 'veg and egg' })[ctx.diet] + ', so ' + (p.ingr[0] || 'non-veg') + ' dishes are hidden.', facts: [['alert', 'CampusBite never switches your diet by itself. Change it in your profile if you want to.']], chips: [['Edit diet', '__profile'], ['Veg options instead', 'something filling']], blocked: k };
        if (k === 'budget') return { ...base, reason: 'No ' + what + ' ' + fits + ' \u20B9' + budget + (n > 1 ? ' each' : '') + by + '.', facts: [['wallet', 'Cheapest match: ' + near.d.name + ' at \u20B9' + near.per + (n > 1 ? ' each' : '')]], chips: [['Edit budget', '__edit']].concat(p.ingr.length ? [['Lowest-priced ' + p.ingr[0], p.ingr[0]], ['Other meals under \u20B9' + budget, 'something under \u20B9' + budget]] : [['See lighter options', cap(/filling|heavy/i.test(t) ? t.replace(/\b(filling|heavy)\b/gi, 'light') : 'light ' + t)], ['Raise to \u20B9' + Math.ceil(near.per / 10) * 10, withBudget(t, Math.ceil(near.per / 10) * 10)]]), blocked: k, near };
        if (k === 'time') return { ...base, reason: 'Nothing can reach your gate ' + (deadlineWhy || 'in time') + '.', facts: [['clock', 'Fastest match: ' + near.d.name + ', about ' + near.eta + ' min']], chips: [['Edit time', '__edit'], ['Show the fastest', t.replace(/before.*$|by\s+\d.*$/i, '').trim() + ' jaldi']], blocked: k, near };
        if (k === 'mild') return { ...base, reason: 'No mild ' + what + ' can be confirmed right now.', facts: [['alert', 'This demo only knows spice from dish names and tags.']], chips: [['Show all ' + what, t.replace(/not|no|without|mild|spicy/gi, ' ').replace(/\s+/g, ' ').trim()]], blocked: k, near };
        if (k === 'seen') return { ...base, reason: 'That\u2019s every ' + what + ' that fits.', facts: [['wallet', budget ? 'Your \u20B9' + budget + ' cap' + (deadline != null ? ' and the ' + fmtTime(deadline) + ' arrival' : '') + ' limit the options.' : 'Your time and diet limit the options.']], chips: [['Edit request', '__edit']], blocked: k, near };
        const label = { ingr: p.ingr[0] + ' dish', cat: what, sweet: 'sweet', spicy: 'spicy dish', excl: 'option', fill: 'filling ' + (p.cats[0] ? (CAT_LABEL[p.cats[0]] || '').toLowerCase() : 'meal'), open: 'kitchen' }[k];
        if (k === 'open') return { ...base, reason: 'Those kitchens are closed now.', facts: [['clock', near.r.name + ' opens at ' + fmtTime(near.r.open[0] * 60)]], chips: [], blocked: k, near };
        return { ...base, reason: 'No ' + label + ' fits your diet, budget and time right now.', facts: [['spark', 'Closest: ' + near.d.name + ' at \u20B9' + near.per]], chips: [['Edit request', '__edit']], blocked: k, near };
      }
      return { ...base, reason: 'Nothing matches all of that right now.', facts: [['spark', 'Try removing one condition.']], chips: [['Edit request', '__edit']], blocked: 'all' };
    }

    picks.forEach((x) => {
      x.why = whyTags(x, { budget, budgetWhy, deadline, deadlineWhy, diet, vrat, hist, n, nowA, mo, wantFill });
      x.arrive = nowA + x.eta; x.ratings = ratings(x.r);
      x.line = p.classAt ? 'At your gate ' + (p.classAt - x.arrive) + ' min before ' + (p.classWord || 'class') : deadline != null ? 'At your gate by ' + fmtTime(x.arrive) + ', ' + (absNow(deadline) - x.arrive) + ' min to spare' : 'At your gate around ' + fmtTime(x.arrive);
      x.above = !p.budget && x.per > mo.perDay;
      const w = [['clock', x.line + ' (estimate)']];
      if (budget) w.push(['wallet', '\u20B9' + (budget - x.per) + ' below your \u20B9' + budget + ' cap' + (n > 1 ? ' each' : '')]);
      else if (x.above) w.push(['wallet', 'Above today\u2019s \u20B9' + mo.perDay + ' guide']);
      else w.push(['wallet', 'Within today\u2019s \u20B9' + mo.perDay + ' guide']);
      if (mess && mess.skip && wantFill) w.push(['mess', 'Mess ' + mess.meal + ' is ' + mess.main.toLowerCase()]);
      if (x.d.fill >= 4 && wantFill) w.push(['spark', x.d.fill >= 5 ? 'Very filling' : 'Filling']);
      if (hist.has(x.d.id)) w.push(['heart', 'You ordered this before']);
      if (((ctx.likes || {})[x.d.cat] || 0) > 0) w.push(['heart', 'You liked ' + (CAT_LABEL[x.d.cat] || x.d.cat).toLowerCase() + ' picks']);
      x.whyThis = w;
    });
    if (tight) return { ...base, picks, tight, budget: null, budgetWhy: null, deadline, deadlineWhy, diet, vrat, count: ok.length, kitchens: new Set(ok.map((x) => x.r.id)).size, total: all.length, notes,
      reason: 'Money is tight. These are the ' + (p.moods.includes('filling') ? 'cheapest filling meals' : 'cheapest options') + ' right now.',
      facts: [['wallet', mo.left < 0 ? 'You are \u20B9' + -mo.left + ' over this month\u2019s budget' : '\u20B9' + mo.left + ' left for ' + mo.daysLeft + ' days, about \u20B9' + mo.perDay + ' a day'], ['spark', 'Lowest all-in price first, from \u20B9' + picks[0].per]].concat(mess ? [['mess', 'Mess ' + mess.meal + ' is already paid for: ' + mess.main.toLowerCase()]] : []), chips: chipsFor(p, null, picks[0], mess) };
    return { ...base, p, picks, mo, mess, budget, budgetWhy, deadline, deadlineWhy, diet, vrat, count: ok.length, kitchens: new Set(ok.map((x) => x.r.id)).size, total: all.length, notes, ...(() => { const o = { p, mess, mo, budget, budgetWhy, deadlineWhy, deadlineHi, hist, wantFill, ctx, n }; return { reason: reasonLine(picks[0], o), facts: o.facts }; })(), chips: chipsFor(p, budget, picks[0], mess) };
  }

  function whyTags(x, o) {
    const t = [];
    t.push({ k: 'price', label: '\u20B9' + x.per + ' all-in' + (o.n > 1 ? ' each' : '') });
    t.push({ k: 'time', label: o.deadline != null ? 'Arrives by ' + fmtTime(o.nowA + x.eta) : x.eta + ' min' });
    if (o.wantFill || x.d.fill >= 5) t.push({ k: 'fill', label: x.d.fill >= 5 ? 'Very filling' : x.d.fill >= 4 ? 'Filling' : 'Light' });
    t.push({ k: 'trust', label: x.r.campus.toFixed(1) + '\u2605 from students on campus' });
    if (o.vrat) t.push({ k: 'diet', label: 'Vrat-safe' }); else if (o.diet === 'jain') t.push({ k: 'diet', label: 'Jain-safe' });
    if (o.hist.has(x.d.id)) t.push({ k: 'memory', label: 'You ordered this before' });
    if (o.budgetWhy === 'allowance') t.push({ k: 'budget', label: 'Within today\u2019s \u20B9' + o.mo.perDay });
    return t;
  }

  const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  const CAT_LABEL = { biryani: 'Biryani', momos: 'Momos', maggi: 'Maggi', pizza: 'Pizza', burger: 'Burger', roll: 'Roll', paratha: 'Paratha', thali: 'Thali', chinese: 'Chinese', south: 'South Indian', khichdi: 'Khichdi', drink: 'Drinks', snack: 'Snacks', rice: 'Rice', bowl: 'Bowl', dessert: 'Dessert', north: 'North Indian', side: 'Sides' };
  // The reply: one short English headline, plus up to three plain reasons. The card itself shows dish, price and time.
  function reasonLine(x, o) {
    const { p, mess, mo } = o;
    const skipMess = mess && mess.skip && o.wantFill && !p.cats.length && !p.ingr.length && !p.moods.includes('sweet');
    const cat = p.cats.length ? (CAT_LABEL[p.cats[0]] || p.cats[0]) : '';
    let head;
    if (skipMess) head = 'Skip the ' + mess.main.toLowerCase() + '. Here\u2019s something filling.';
    else if (p.classAt) head = cap1(p.meal || (mess && o.ctx.now >= mess.start - 60 ? mess.meal : 'food')) + ' before your ' + fmtTime(p.classAt) + ' ' + (p.classWord || 'class');
    else if (p.ingr.length && !cat) head = cap1(p.ingr[0]) + ' picks' + (p.budget ? ' under \u20B9' + p.budget : '') + '.';
    else if (p.mild) head = 'Mild ' + (cat ? cat.toLowerCase() : 'picks') + '.';
    else if (p.excl.includes('sweet')) head = 'Nothing sweet, as asked.';
    else if (p.excl.length && !p.moods.length && !cat) head = 'No ' + p.excl.join(' or ') + ', as asked.';
    else if (p.moods.includes('sweet') && !p.excl.includes('sweet')) head = (p.late || o.ctx.now >= 21 * 60 ? 'Late-night' : 'Something') + ' sweet, sorted.';
    else if (o.budgetWhy === 'allowance') head = 'Month-end value picks.';
    else if (p.vrat) head = 'Vrat-safe picks for today.';
    else if (p.moods.includes('comfort')) head = 'Warm, home-style food.';
    else if (p.moods.includes('healthy')) head = 'High-protein picks.';
    else if (p.group > 1) head = 'Picks for ' + p.group + ' of you, from one kitchen.';
    else if (cat) head = 'Best ' + (/^[A-Z][a-z]/.test(cat) && !/Indian|Chinese/.test(cat) ? cat.toLowerCase() : cat) + ' picks' + (p.budget ? ' under \u20B9' + p.budget : '') + '.';
    else if (p.moods.includes('filling')) head = 'Filling meals' + (p.budget ? ' under \u20B9' + p.budget : '') + '.';
    else if (p.moods.includes('light')) head = 'Something light' + (p.classy ? ' before class' : '') + '.';
    else if (p.moods.includes('spicy')) head = 'Spicy picks.';
    else if (p.classy) head = 'Food that lands before class.';
    else if (p.quick) head = 'The fastest picks right now.';
    else if (p.novel) head = 'Something new to try.';
    else if (p.usual) head = 'Your usual.';
    else head = 'Top picks for right now.';
    const f = [];
    if (skipMess) f.push(['mess', 'Mess ' + mess.meal + ' is ' + mess.main.toLowerCase()]);
    if (o.deadlineWhy) f.push(['clock', 'Arrives ' + o.deadlineWhy]);
    if (o.budgetWhy === 'allowance') f.push(['wallet', '\u20B9' + mo.left + ' left for ' + mo.daysLeft + ' days, so under \u20B9' + o.budget]);
    else if (p.budget) f.push(['wallet', 'Under \u20B9' + p.budget + (p.budgetTotal && o.n > 1 ? ' total for ' + o.n : ' all-in' + (o.n > 1 ? ' per person' : '')) + ', fees included']);
    if (o.hist.has(x.d.id) && f.length < 3) f.push(['heart', 'You\u2019ve ordered the top pick before']);
    if (f.length < 2) f.push(['star', 'Rated ' + x.r.campus.toFixed(1) + '\u2605 by students on campus']);
    o.facts = f.slice(0, 3);
    return head;
  }

  function chipsFor(p, budget, top, mess) {
    const c = [];
    if (budget) c.push('Under \u20B9' + Math.max(60, budget - 40)); else c.push('Under \u20B9150');
    if (!p.moods.includes('filling')) c.push('Something filling');
    if (!p.moods.includes('sweet')) c.push('Add something sweet');
    if (top) c.push('More ' + (CAT_LABEL[top.d.cat] || top.d.cat).toLowerCase() + ' options');
    if (!p.novel) c.push('Something different');
    return c.slice(0, 4);
  }

  // The mess-time nudge: before a meal students usually skip, suggest one filling pick that arrives on time.
  function nudge(ctx, meal) {
    const menu = ctx.mess && ctx.mess[ctx.weekday]; if (!menu) return null;
    const meals = meal ? [meal] : ['lunch', 'dinner', 'breakfast'];
    for (const m of meals) {
      const dish = menu[m] || '', low = dish.toLowerCase(), main = dish.split(/[,/]/)[0].trim();
      const skip = isSkip(dish);
      if (!skip && !meal) continue;
      if (!meal && ctx.now > D.messTimes[m][0]) continue;
      const start = D.messTimes[m][0];
      const c2 = { ...ctx, now: Math.max(ctx.now, start - 30) };
      const tryB = (b) => recommend('', c2, { parsed: { ...parse('filling', c2), budget: b, deadline: start + 15, deadlineWhy: 'by mess time' } });
      let res = tryB(Math.min(150, month(ctx).perDay + 40)); if (!res.picks.length) res = tryB(150);
      if (!res.picks.length) continue;
      const x = res.picks[0];
      return { meal: m, main, skip, pick: x, res, title: cap1(main) + ' in the mess for ' + m + ' \uD83D\uDE2C', body: 'Get ' + x.d.name + ' for \u20B9' + x.per + ' all-in, here in ' + x.eta + ' min. Tap to order', at: start - 30 };
    }
    return null;
  }

  // one bill for several dishes from one kitchen, n portions of each
  function bill(ids, n = 1) {
    const ds = ids.map((id) => D.dishes.find((x) => x.id === id)), r = D.restaurants[ds[0].rid];
    const food = ds.reduce((s, d) => s + d.price, 0) * n, pack = r.pack * ds.length * n, delivery = food >= FREE_DELIVERY_FROM ? 0 : r.fee, gst = Math.round(food * GST);
    return { food, pack, delivery, deliveryWas: r.fee, platform: PLATFORM, gst, total: food + pack + delivery + PLATFORM + gst };
  }
  // rewrite the money part of a request and keep everything else the student said
  function withBudget(text, b) {
    const t = text.replace(/\s*(?:(?:under|upto|up to|below|within|max|less than|budget)\s*)?(?:\u20B9|rs\.?)\s*\d{2,4}(?:\s*(?:total|each))?|\s*(?:under|upto|up to|below|within|max|less than)\s+\d{2,4}(?:\s*(?:total|each))?(?!\s*(?:min|am|pm|baje|:|\d))/gi, '').replace(/\s+/g, ' ').trim();
    return t + ' under \u20B9' + b + (/\btotal\b/i.test(text) ? ' total' : /\beach\b/i.test(text) ? ' each' : '');
  }
  // sweets from the same kitchen, with the whole bill recalculated
  function addOn(id, o) {
    const d = D.dishes.find((x) => x.id === id), r = D.restaurants[d.rid], n = o.n || 1, before = bill([id], n).total;
    const opts = D.dishes.filter((x) => x.rid === d.rid && x.id !== id && isSweet(x) && dietOk(x, o.diet, o.vrat))
      .map((x) => { const total = bill([id, x.id], n).total; return { x, total, add: total - before }; }).sort((a, b) => a.add - b.add);
    return { d, r, before, opts };
  }
  g.CB = { CAT_LABEL, isSkip, isSweet, addOn, bill, withBudget, ratings, parse, recommend, nudge, month, messNow, price, eta, fmtTime, dietOk };
})(typeof window !== 'undefined' ? window : globalThis);
