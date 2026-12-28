// Play Word Chain in a channel with /wordchain. Each word begins with the last letter of the one before
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Games
//
// Anyone in the channel can add a word, by just saying it. Points and the longest chain are kept for
// each channel of each network, on this computer only.
//
// During a game, a word that could be the next one is sent to api.datamuse.com, which knows English
// words and how they are spelled. Only the word is sent, not who said it or where, and nothing else
// that people say. /set wordchain.checks off turns that off, and then no site is asked.

const seconds = applecat.setting("seconds", { about: "Seconds to find the next word", default: 30, least: 10, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 10, least: 0, most: 60 });
const letters = applecat.setting("letters", { about: "How many letters a word needs at least", default: 3, least: 2, most: 8 });
const checks = applecat.setting("checks", { about: "Send each word to datamuse.com, to find out whether it is a real one and how it is spelled", default: true });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says wordchain help during a game", default: true });
// A chain starts with one of these. They end in letters that many words begin with.
const starts = "apple kitten rabbit garden planet summer window basket dragon rocket pencil sandal turtle carpet river castle forest tiger button lemon parrot island blanket kettle candle mountain guitar pumpkin thunder market bottle ocean pepper dolphin trumpet winter saddle lantern elephant jacket".split(" ");
// Not more often than this, so that a fast game doesn't flood the channel.
const gap = 2_000;

const { count } = applecat.phrases;
// The same word, however it is written: "Café!" is cafe.
const simple = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const lastOf = word => [...simple(word)].at(-1);

const ask = async query => {
  const answer = await fetch(`https://api.datamuse.com/${query}`);
  if (!answer.ok) {
    throw new Error(`the site answered ${answer.status}`);
  }

  return answer.json();
};
// How often a word is found in a million.
const often = found => Number(found.tags?.find(t => t.startsWith("f:"))?.slice(2) ?? 0);
const known = new Map();
// Whether it is a word. The site also has names, and mistakes that people often make, and says so of those.
const look = async word => {
  if (known.has(word)) {
    return known.get(word);
  }

  const [found = {}] = await ask(`words?sp=${word}&max=1&md=df`);
  const about = found.word?.toLowerCase() === word ? { often: often(found), means: (found.defs ?? []).map(d => d.slice(d.indexOf("\t") + 1)), of: found.defHeadword ?? "" } : { often: 0, means: [], of: "" };
  const right = /^(?:\([^)]*\) )?(?:misspelling|archaic spelling|obsolete spelling|nonstandard spelling|eye dialect spelling) of ([a-z]+)/i.exec(about.means[0] ?? "")?.[1].toLowerCase();
  // Of many forms, such as unicorns, it only tells about a name that is the same.
  const isName = /^[A-Z]/.test(about.of);
  const isReal = about.often >= 1 || !right && about.means.length > 0 && (isName ? about.often >= 0.1 && word.endsWith("s") : !about.of || about.often >= 0.003);
  const answer = { word, often: about.often, isReal, right: isReal ? null : right, isRude: about.means.slice(0, 2).some(m => /\b(vulgar|offensive|derogatory|pejorative|slur|taboo)\b/i.test(m)) };
  if (known.size >= 2_000) {
    known.clear();
  }

  known.set(word, answer);
  return answer;
};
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
// What was meant, one or two common words, or none. Nothing rude, as the channel is told.
const meant = async ({ word, right }) => {
  let choices = [right];
  if (!right) {
    const found = (await Promise.all([ask(`words?sl=${word}&max=20`), ask(`sug?s=${word}&max=10`), ask(`words?sp=${word}&max=1`)])).flat().map(f => f.word);
    const near = [...new Set(found)].filter(w => /^[a-z]{3,30}$/.test(w) && w !== word && w[0] === word[0]).map(w => ({ word: w, wrong: mistakes(w, word) })).filter(n => n.wrong <= 2);
    const least = Math.min(...near.map(n => n.wrong));
    choices = near.filter(n => n.wrong === least).slice(0, 4).map(n => n.word);
  }

  const real = (await Promise.all(choices.map(look))).filter(l => l.isReal && !l.isRude && l.often >= 0.5);
  return real.sort((a, b) => b.often - a.often).slice(0, 2).map(l => l.word);
};
// The game doesn't wait long for the site.
const soon = (answer, otherwise) => Promise.race([answer, new Promise(done => applecat.after(3, () => done(otherwise)))]);
const games = new Map();

// For each channel, the longest chain and who has how many points.
let kept = store.get("kept", {});
// By the network itself, whatever it is called.
const upgrade = () => {
  kept = applecat.rekey(kept, (one, other) => {
    const points = { ...one.points };
    for (const [nick, score] of Object.entries(other.points)) {
      points[nick] = { nick: score.nick, points: score.points + (points[nick]?.points ?? 0) };
    }

    return { longest: Math.max(one.longest, other.longest), points };
  });
};
upgrade();
applecat.on("ready", upgrade);
const keptOf = place => kept[place] ??= { longest: 0, points: {} };
const give = (scores, key, nick, points) => {
  const total = (scores[key]?.points ?? 0) + points;
  if (total > 0) {
    scores[key] = { nick, points: total };
  } else {
    delete scores[key];
  }
};
const ranked = scores => Object.values(scores).sort((a, b) => b.points - a.points).slice(0, 5).map(s => `${s.nick} ${s.points}`).join(", ");

// The channel, as long as there is anyone to play with there.
const channelOf = game => {
  const network = applecat.network(game.network);
  const where = network?.isConnected ? network.find(game.channel) : null;
  return where?.person(network.nick) ? where : null;
};
const drop = game => {
  applecat.stop(game.timer ?? 0);
  applecat.stop(game.telling ?? 0);
  applecat.stop(game.noting ?? 0);
  games.delete(game.place);
};
const later = (game, time, run) => {
  applecat.stop(game.timer ?? 0);
  game.timer = applecat.after(time, () => {
    const where = channelOf(game);
    if (where) {
      run(where);
    } else {
      drop(game);
    }
  });
};
const letterOf = game => lastOf(game.chain.at(-1).word).toUpperCase();
const leftOf = game => Math.max(1, Math.ceil((game.ends - Date.now()) / 1000));

// Says what is new. Without anyone's nick, as that would call them with every word.
const tell = (where, game) => {
  applecat.stop(game.telling ?? 0);
  game.telling = null;
  const news = [];
  if (game.fresh.length > 0) {
    news.push(`${game.fresh.join(", ")}. Next letter: ${letterOf(game)}`);
  }

  if (game.note) {
    news.push(game.note);
    game.noted = Date.now();
  }

  game.fresh = [];
  game.note = "";
  if (news.length > 0) {
    game.told = Date.now();
    where.say(news.join(". "));
  }
};
// At the soonest after what they said is in the list.
const after = (game, name, time, run) => {
  game[name] ??= applecat.after(Math.max(0, time - Date.now()) / 1000, () => {
    game[name] = null;
    const where = channelOf(game);
    if (where) {
      run(where, game);
    } else {
      drop(game);
    }
  });
};
const tellSoon = game => after(game, "telling", game.told + gap, tell);
// Why a word didn't count. Not again and again, so that nobody can make you flood the channel.
const note = (game, text) => {
  game.note = text;
  after(game, "noting", Math.max(game.told + gap, game.noted + 5_000), tell);
};
const end = (where, game, start) => {
  tell(where, game);
  drop(game);
  const length = game.chain.length - 1;
  const { longest } = keptOf(game.place);
  if (length === 0) {
    where.say(`${start} Nobody added a word.`);
    return;
  }

  if (length > longest) {
    keptOf(game.place).longest = length;
    store.set("kept", kept);
  }

  where.say(`${start} The chain has ${count(length, "word")}, and the last was ${game.chain.at(-1).word}.${longest > 0 && length > longest ? " It is the longest here so far!" : ""} Points: ${ranked(game.scores)}.`);
};
const wait = game => {
  const time = game.seconds;
  game.ends = Date.now() + time * 1000;
  // What was said in time still counts when the site takes a moment.
  const timeUp = where => game.isBusy ? later(game, 0.2, timeUp) : end(where, game, "Time's up.");
  if (warning.value > 0 && warning.value < time) {
    const left = warning.value;
    later(game, time - left, where => {
      where.say(`${count(left, "second")} left for a word with ${letterOf(game)}`);
      later(game, left, timeUp);
    });
  } else {
    later(game, time, timeUp);
  }
};

// Whether the word counts. When the site can't be reached, all do.
const isRight = async (game, { word, written }) => {
  // The site only knows English.
  if (!checks.value || !/^[a-z]+$/.test(written) || game.allowed.has(word) || Date.now() < game.alone) {
    return true;
  }

  try {
    const found = await soon(look(word), null);
    if (found?.isReal ?? true) {
      return true;
    }

    const words = await soon(meant(found).catch(() => []), []);
    game.wrong = `${word} isn't in the dictionary${words.length > 0 ? `. Did you mean ${words.join(" or ")}?` : ""}`;
    return false;
  } catch (mistake) {
    game.alone = Date.now() + 60_000;
    channelOf(game)?.print(`Words can't be checked now, so all of them count: ${mistake?.message ?? mistake}`);
    return true;
  }
};
const add = async (game, heard) => {
  const { word, written, nick, key, at } = heard;
  const fits = () => games.get(game.place) === game && at <= game.ends && [...word][0] === lastOf(game.chain.at(-1).word);
  if (!fits()) {
    return;
  }

  if (game.used.has(word)) {
    note(game, `${word} was used already`);
    return;
  }

  if (game.chain.at(-1).key === key && Object.keys(game.scores).length > 1 && game.ends - at > game.seconds * 500) {
    note(game, "Let someone else go first");
    return;
  }

  // The game can have been stopped in the meantime, or the last word taken away.
  const counts = await isRight(game, heard);
  if (!fits()) {
    return;
  }

  if (!counts) {
    note(game, game.wrong);
    return;
  }

  game.used.add(word);
  game.chain.push({ word: written, key, nick });
  game.fresh.push(written);
  game.note = "";
  give(game.scores, key, nick, 1);
  give(keptOf(game.place).points, key, nick, 1);
  store.set("kept", kept);
  wait(game);
  tellSoon(game);
};
// One after the other, in the order that they were said, so that only the first one gets the point.
const work = async game => {
  if (game.isBusy) {
    return;
  }

  game.isBusy = true;
  try {
    while (game.heard.length > 0) {
      await add(game, game.heard.shift());
    }
  } finally {
    game.isBusy = false;
  }
};

// For everyone in the channel, in one message.
const howToPlay = time => `How to play Word Chain: say one word that begins with the last letter of the word before, such as cat, tiger, rabbit. Each word gives a point, and counts only once. It needs ${letters.value} letters or more${checks.value ? ", and has to be a real one in English" : ""}. Let someone else go after you. The chain ends when nobody finds a word for ${count(time, "second")}.`;
const helpPage = () => `# How to play Word Chain

Say one word as an ordinary message. It has to begin with the last letter of the word before, such as cat, tiger, rabbit. Everyone in the channel can play, you too.

- Each word gives a point.
- A word counts only once in a chain, and needs ${letters.value} letters or more.
${checks.value ? "- It has to be an English word with the right spelling. A site, datamuse.com, is asked for that\n" : ""}- When others play too, nobody goes twice in a row. When half the time is over, anyone can go.
- The chain ends when nobody finds a word for ${count(seconds.value, "second")}.

## Start a game in a channel

- \`/wordchain\`: starts a chain
- \`/wordchain time 45\`: gives 45 seconds for each word

## During a game

- \`/wordchain again\`: tells only you the last word, the next letter, and how much time is left
- \`/wordchain undo\`: takes the last word away, when it shouldn't count
- \`/wordchain allow wifi\`: lets a word count in this game that isn't in the dictionary
- \`/wordchain stop\`: ends the game
- \`/wordchain help channel\`: tells the channel how to play${helps.value ? ". So does anyone there who says: wordchain help" : ""}

## At any time

- \`/wordchain scores\`: tells the channel its longest chain, and who has the most points
- \`/set wordchain.seconds 45\`: changes the time for every game. The page of wordchain in the settings has the rest
`;

applecat.on("message", ({ where, network, sender, text, isOwn, isHistory, isPublic }) => {
  const game = !isHistory && isPublic ? games.get(where.key) : null;
  if (!game) {
    return;
  }

  const said = applecat.plain(text);
  // Not more than twice in a minute. The game's own timer goes on.
  if (helps.value && /^\W*word\s?chain\s+help\W*$/i.test(said)) {
    if (Date.now() - game.helped >= 30_000) {
      game.helped = Date.now();
      applecat.after(0, () => channelOf(game)?.say(howToPlay(game.seconds)));
    }

    return;
  }

  // Everything else that people say is left alone.
  const word = simple(said);
  if (/^\p{L}{2,30}$/u.test(word) && [...word].length >= letters.value && new Set(word).size > 1 && game.heard.length < 20) {
    const nick = isOwn ? network.nick : sender.name;
    game.heard.push({ word, written: said.toLowerCase().normalize("NFC").replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""), nick, key: network.fold(nick), at: Date.now() });
    work(game);
  }
});

applecat.command("wordchain", {
  usage: "[time SECONDS], or stop, again, undo, allow WORD, scores, help, or help channel",
  about: "Starts a chain of words here, where each word begins with the last letter of the one before. time is how long there is for each word. stop ends it, again tells only you the last word and the next letter, undo takes the last word away, allow lets a word count in this game that isn't in the dictionary, scores tells the longest chain and who has the most points here, and help tells you how to play, or everyone here with help channel",
  complete: ws => ws.length === 1 ? ["time", "stop", "again", "undo", "allow", "scores", "help"] : ws.length === 2 && ws[0].toLowerCase() === "help" ? ["channel"] : null,
  run(text, where) {
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Word Chain", helpPage());
      return;
    }

    if (where.kind !== "channel") {
      return "Word Chain is played in a channel";
    }

    const place = where.key;
    const game = games.get(place);
    if (/^(stop|again|undo|allow( .*)?)$/.test(what) && !game) {
      return "There is no game here";
    }

    switch (what) {
      case "help channel":
      case "help chan":
        where.say(howToPlay(game?.seconds ?? seconds.value));
        return;
      case "stop":
        end(where, game, "The game was stopped.");
        return;
      case "again":
        where.print(`The last word is ${game.chain.at(-1).word}. Next letter: ${letterOf(game)}. ${count(leftOf(game), "second")} left`);
        return;
      case "undo": {
        if (game.chain.length === 1) {
          return "Nobody added a word yet";
        }

        tell(where, game);
        const { word, key, nick } = game.chain.pop();
        give(game.scores, key, nick, -1);
        give(keptOf(place).points, key, nick, -1);
        store.set("kept", kept);
        wait(game);
        game.told = Date.now();
        where.say(`${word} doesn't count. Back to ${game.chain.at(-1).word}. Next letter: ${letterOf(game)}`);
        return;
      }
      case "scores": {
        const { longest, points } = kept[place] ?? { longest: 0, points: {} };
        if (Object.keys(points).length === 0) {
          return "Nobody has points here yet";
        }

        where.say(`${longest > 0 ? `The longest chain in ${where.name} has ${count(longest, "word")}. ` : ""}Most points: ${ranked(points)}.`);
        return;
      }
    }

    if (/^allow( |$)/.test(what)) {
      const word = simple(what.slice(5));
      if (!/^\p{L}{2,30}$/u.test(word)) {
        return "Usage: /wordchain allow wifi, with one word";
      }

      game.allowed.add(word);
      where.print(`${word} counts in this game now, when someone says it`);
      return;
    }

    const [, , limit] = /^(time (\d{1,4}))?$/.exec(what) ?? [, , "wrong"];
    if (limit === "wrong") {
      return "Usage: /wordchain, or /wordchain time 45. /wordchain help tells more";
    }

    const time = Number(limit ?? seconds.value);
    if (time < 10 || time > 300) {
      return "The time for each word can be from 10 to 300 seconds, such as /wordchain time 45";
    }

    if (game) {
      return "There is a game here already. /wordchain stop ends it";
    }

    const word = starts[Math.floor(Math.random() * starts.length)];
    const started = { place, network: where.network.key, channel: where.name, seconds: time, chain: [{ word }], used: new Set([word]), scores: {}, heard: [], allowed: new Set(), fresh: [], note: "", noted: 0, told: Date.now(), helped: 0, alone: 0 };
    if (!channelOf(started)) {
      return "You aren't in this channel now";
    }

    games.set(place, started);
    where.say(`Word Chain! Say one word that begins with the last letter of the word before, such as cat, tiger, rabbit. There are ${count(time, "second")} for each.${checks.value ? " Words are checked at datamuse.com." : ""}${helps.value ? " For help, say: wordchain help." : ""} The first word is ${word}. Next letter: ${letterOf(started)}`);
    wait(started);
  },
});
applecat.on("unload", () => games.clear());
