// Functions that many scripts need: comparing what people type, days and times, lists of your own, and links
// @kind library
// @version 1.2.0
// @change 1.2.0 changeMessage changes a message, but not what is in { }
// @change 1.1.0 when has onlyDay, for a text that has to be a day
// @change 1.1.0 shuffled takes a function for its chance, such as one from a seed
// @change 1.1.0 February 29 is found from any year
// @change 1.0.0 The first version, from what our scripts had in common
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group For script writers
//
// This does nothing by itself. README.md tells what each function does, and how a script gets them.

const { count } = applecat.phrases;

// ---- Words and answers.
// The same text, however it is written: "Café!" is cafe. Without articles "The Pacific" is pacific, as in answers of a quiz.
const simple = (text, { articles = true } = {}) => {
  const plain = applecat.plain(String(text)).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return articles ? plain : plain.replace(/^(?:the|a|an|its|it s|it is) (?=.)/, "");
};
const isSame = (one, other) => simple(one) === simple(other);
// How many letters are wrong, missing, too many, or have changed places with the next one.
const mistakes = (one, other) => {
  let [before, last] = [[], Array.from({ length: other.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= one.length; i++) {
    const row = [i];
    for (let j = 1; j <= other.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (one[i - 1] === other[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1]) {
        row[j] = Math.min(row[j], before[j - 2] + 1);
      }
    }

    [before, last] = [last, row];
  }

  return last[other.length];
};
// What was meant, for "Did you mean ...?": those that are nearest, or none when nothing is near. Short words have to be nearer.
const closest = (word, list, most = 2) => {
  const plain = simple(word);
  const allowed = plain.length < 5 ? 1 : 2;
  const near = [...list].map(one => ({ one, is: simple(one) })).filter(n => Math.abs(n.is.length - plain.length) <= allowed)
    .map(n => ({ one: n.one, wrong: mistakes(n.is, plain) })).filter(n => n.wrong <= allowed);
  const least = Math.min(...near.map(n => n.wrong));
  return near.filter(n => n.wrong === least).slice(0, most).map(n => n.one);
};
// By how a word begins when it is said, as in an uncle, a unicorn, an uninvited guest and an X-ray.
const article = word => {
  const plain = String(word).normalize("NFD").replace(/\p{M}/gu, "");
  return /^([aeio]|u(?!ni(?![dmn])|s[eu]|k|r[ai]|t[eio])|hour|honest|heir|herb(s|al)?\b|x-?ray|8|11\b|18\b)/i.test(plain) && !/^(eu|one\b|once\b)/i.test(plain) ? "an" : "a";
};
const withArticle = word => `${article(word)} ${word}`;

// ---- Messages.
// A message with its text changed by a function, such as one that writes it backwards. What is in { } stays as it is, and goes out
// without the braces. The spaces around each part stay where they are, whatever is done with its letters.
const changeMessage = (text, change) => String(text).split(/(\{[^{}]+\})/)
  .map(part => /^\{[^{}]+\}$/.test(part) ? part.slice(1, -1) : part.replace(/\S(?:[^]*\S)?/, inner => change(inner))).join("");

// ---- Chance.
const pick = list => list[Math.floor(Math.random() * list.length)];
const shuffled = (list, random = Math.random) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [all[i], all[other]] = [all[other], all[i]];
  }

  return all;
};
// Something that didn't come lately. What came is kept in the script's store under this key.
const fresh = (key, list, { by = String, many = 1 } = {}) => {
  const recent = store.get(key, []);
  const at = new Map(recent.map((name, i) => [name, i]));
  const never = list.filter(one => !at.has(by(one)));
  // What never came goes first, and then what came longest ago.
  const found = many === 1 && never.length > 0 ? [pick(never)]
    : [...shuffled(never), ...list.filter(one => at.has(by(one))).sort((a, b) => at.get(by(a)) - at.get(by(b)))].slice(0, many);
  const names = found.map(by);
  store.set(key, [...recent.filter(r => !names.includes(r)), ...names].slice(-Math.floor(list.length * 0.75) || list.length));
  return many === 1 ? found[0] : found;
};

// ---- Days and times.
const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const clockOf = text => {
  const [, hour, minute, half] = /^(\d{1,2})(?::(\d{2}))?\s*([ap]m)?$/i.exec(text) ?? [];
  if (hour === undefined || (minute === undefined && !half)) return text === "noon" ? [12, 0] : text === "midnight" ? [0, 0] : null;
  const [h, m] = [Number(hour), Number(minute ?? 0)];
  if (m > 59 || (half ? h < 1 || h > 12 : h > 23)) return null;
  return [half ? h % 12 + (half.toLowerCase() === "pm" ? 12 : 0) : h, m];
};
const dayOf = (text, now) => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = (y, m, d) => {
    const day = new Date(y, m, d);
    return day.getMonth() === m && day.getDate() === d ? day : null;
  };
  if (text === "today") return today;
  if (text === "tomorrow") return at(today.getFullYear(), today.getMonth(), today.getDate() + 1) ?? new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const isWeekday = text.length >= 3 && days.findIndex(d => d.startsWith(text));
  if (isWeekday !== false && isWeekday >= 0) {
    const ahead = (isWeekday - today.getDay() + 7) % 7;
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ahead);
    day.isWeekday = true;
    return day;
  }

  const [, y, m, d] = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text) ?? [];
  if (y) return at(Number(y), m - 1, Number(d));
  const [, one, two, year] = /^([a-z]{3,}|\d{1,2}) ([a-z]{3,}|\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?$/.exec(text) ?? [];
  if (!one) return null;
  const [name, number] = /^\d/.test(one) ? [two, one] : [one, two];
  const month = months.findIndex(n => name.length >= 3 && n.startsWith(name));
  if (month < 0 || !/^\d+$/.test(number)) return null;
  if (year) return at(Number(year), month, Number(number));
  // February 29 can be eight years away across a century.
  for (let ahead = 0; ahead <= 8; ahead++) {
    const day = at(now.getFullYear() + ahead, month, Number(number));
    if (day && day >= today) return day;
  }

  return null;
};
// When that is, as a Date, and what comes after it: when("tomorrow 9am call Ann") gives { at, rest: "call Ann" }. Nothing when the
// text doesn't begin with a time. A length such as 1h30m counts from now, and a day alone means this hour of the day (or usual, such as "9:00").
const when = (text, { usual = null, now = new Date(), onlyDay = false } = {}) => {
  const words = String(text).trim().split(/\s+/);
  const plain = words.map(w => w.toLowerCase().replace(/,$/, ""));
  const skip = plain[0] === "in" || plain[0] === "on" || plain[0] === "at" ? 1 : 0;
  for (let taken = Math.min(6, words.length - skip); taken > 0; taken--) {
    const said = plain.slice(skip, skip + taken);
    const rest = words.slice(skip + taken).join(" ");
    const length = onlyDay || plain[0] === "on" || plain[0] === "at" ? null : applecat.seconds(said.join(" "));
    if (length > 0 && /\d/.test(said[0])) return { at: new Date(now.getTime() + length * 1000), rest };
    for (let first = onlyDay ? said.length : 0; first <= said.length; first++) {
      const clock = said.slice(first).join(" ").replace(/^at /, "");
      const time = first < said.length ? clockOf(clock) : usual ? clockOf(usual) : [now.getHours(), now.getMinutes()];
      const day = first > 0 ? dayOf(said.slice(0, first).join(" "), now) : new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (!time || !day) continue;
      const make = more => new Date(day.getFullYear(), day.getMonth(), day.getDate() + more, ...time);
      const isPast = make(0) <= now;
      // 9am is tomorrow's when it is later today, and friday is next week's on a Friday evening.
      return { at: make(!isPast ? 0 : first === 0 ? 1 : day.isWeekday ? 7 : 0), rest };
    }
  }

  return null;
};

// ---- Links.
// The address when it is a whole one with http or https, and of one of these sites, or null. A site has all of its subdomains.
const linkOf = (text, sites = null) => {
  let link = null;
  try {
    link = new URL(String(text).trim());
  } catch {
    return null;
  }

  const host = link.hostname.toLowerCase().replace(/\.$/, "");
  return /^https?:$/.test(link.protocol) && !link.username && !link.password
    && (!sites || [sites].flat().some(s => host === s || host.endsWith(`.${s}`))) ? link : null;
};

// ---- What is kept.
// Something for each channel or network, by its key, which moves along when AppleCat knows networks by themselves. both puts two of them together.
const keptByPlace = (key, both, ready = value => value) => {
  let all = {};
  const read = () => {
    all = applecat.rekey(Object.assign(Object.create(null), store.get(key, {})), both);
    for (const place of Object.keys(all)) all[place] = ready(all[place]);
  };
  read();
  applecat.on("ready", read);
  return {
    get: place => all[place] ?? null,
    set(place, value) {
      if (value === null || value === undefined) {
        delete all[place];
      } else {
        all[place] = value;
      }

      store.set(key, all);
    },
    // Changes it where it is, or makes it first.
    change(place, start, run) {
      all[place] ??= start;
      const given = run(all[place]);
      store.set(key, all);
      return given;
    },
    get places() { return Object.keys(all); },
  };
};
// Things of the user's own, such as questions for a quiz. They can add, change, find and remove them, by command and in a window.
// read makes one of a text, or gives nothing when it can't, and text writes it again. what is how one is called, such as question.
const ownList = (key, { title, what = "entry", plural, usage = "", hint = "", read = text => text.trim() || null, text: textOf = String, most = 1000, problem = () => null }) => {
  const all = store.get(key, []);
  const rowsOf = () => all.map(one => ({ key: textOf(one), text: textOf(one), one }));
  const howMany = () => `There ${all.length === 1 ? "is" : "are"} ${count(all.length, what, plural)} of your own`;
  let list = null;
  const save = () => {
    store.set(key, all);
    if (list) list.rows = rowsOf();
  };
  // Gives why it can't be, or null when it is there now.
  const keep = (typed, old, wrongly = hint) => {
    const one = read(String(typed));
    if (!one) return wrongly || `That isn't ${withArticle(what)}`;
    if (all.some(o => o !== old && isSame(textOf(o), textOf(one)))) return "You have that already";
    const wrong = problem(one, old);
    if (wrong) return wrong;
    const at = all.indexOf(old);
    if (at < 0 && all.length >= most) return `There can be ${count(most, what, plural)}`;
    all.splice(at < 0 ? all.length : at, at < 0 ? 0 : 1, one);
    save();
    return null;
  };
  const edit = async (heading, old) => {
    let typed = old ? textOf(old) : "";
    while (true) {
      const answer = await applecat.ask(heading, { text: { about: `${what[0].toUpperCase()}${what.slice(1)}`, default: typed } }, hint ? { text: hint } : {});
      if (!answer) return;
      typed = answer.text;
      const wrong = keep(typed, old);
      if (!wrong) return;
      applecat.speak(wrong);
    }
  };
  const drop = gone => {
    all.splice(0, all.length, ...all.filter(one => !gone.includes(one)));
    save();
  };
  return {
    get all() { return [...all]; },
    get length() { return all.length; },
    howMany,
    // For a command: they give the usage or why not as a text, and print what was done.
    add(typed, where) {
      const wrong = keep(typed, undefined, usage || hint);
      if (wrong) return wrong;
      where.print(`Added: ${textOf(all.at(-1))}. ${howMany()}`);
    },
    // Puts another text in the place of one. Gives why that can't be, or null.
    replace: (one, typed) => keep(typed, one, usage || hint),
    remove(typed, where) {
      const part = simple(typed);
      const found = !part ? [] : all.filter(one => textOf(one) === typed || simple(textOf(one)) === part).slice(0, all.some(one => textOf(one) === typed) ? 1 : undefined);
      const some = found.length > 0 || !part ? found : all.filter(one => simple(textOf(one)).includes(part));
      if (all.length === 0) return `You haven't added ${withArticle(what)} yet`;
      if (some.length === 0) return part ? `None of yours has ${typed.trim()}` : `Say some words of the ${what} to remove`;
      if (some.length > 1) return `${count(some.length, what, plural)} of yours have that. Say more of it`;
      drop(some);
      where.print(`Removed: ${textOf(some[0])}. ${howMany()}`);
    },
    show() {
      list ??= applecat.list(title, {
        empty: `You haven't added ${withArticle(what)} yet. Add makes one`,
        filter: true,
        several: true,
        buttons: {
          "_Change": { run: ([row]) => edit(`Change ${withArticle(what)}`, row.one) },
          "_Add": { needsRow: false, run: () => edit(`Add ${withArticle(what)}`) },
          "_Remove": { run: rows => drop(rows.map(r => r.one)) },
        },
      });
      list.show(rowsOf());
    },
  };
};

applecat.provide({ simple, isSame, mistakes, closest, article, withArticle, changeMessage, pick, shuffled, fresh, when, linkOf, keptByPlace, ownList });
