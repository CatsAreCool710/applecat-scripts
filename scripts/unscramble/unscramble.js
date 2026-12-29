// Play Unscramble in a channel with /unscramble. The first to find the word gets the point
// @version 1.2.0
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games
// @apps gui cli
// @change 1.2.0 /help script unscramble tells how to use it, with examples of its commands and settings
// @change 1.1.2 Leaves out words that can't be mixed up, because every order of their letters is a word too, instead of never coming to an end
// @change 1.1.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.1.1 Points count for every nick, also for one such as __proto__
// @change 1.1.0 /unscramble about has words of its own for 26 subjects, and asks no site any more, as that needs a key from February 1, 2027. Other subjects are gone, but /unscramble from takes the words of any page
// @change 1.1.0 In every game, all words with the same letters are right, such as silent for listen
// @change 1.1.0 Tab offers the subjects
// @file subjects.txt Common words for each subject
// @file alike.txt Words that have the same letters, from the lists 3of6game, 3esl and 2of5core of 12dicts by Alan Beale; http://wordlist.aspell.net/12dicts; Public domain
//
// Anyone in the channel can answer, by just saying the word. Points are kept for each channel of
// each network, on this computer only. /unscramble add puts in words of your own.
//
// It has words of its own, also for /unscramble about SUBJECT, and asks no site for those. With
// /unscramble from ADDRESS, only that page is asked for. What people say is never sent anywhere.

applecat.help(`
Everyone in the channel can answer, you too, by just saying the word. Another word with the same letters is right as well. Each channel has its own points, kept on this computer only.
No site is asked, except with /unscramble from, which gets the page that you name.
- \`/unscramble\`: starts a game with 5 words in this channel
- \`/unscramble help\`: tells you how to play
- \`/set unscramble.seconds 45\`: gives more time for each word
- \`/set unscramble.hints off\`: doesn't tell the first letter
- \`/set unscramble.source about music\`: plays with words about music when you don't say
See: wordchain, trivia

## /unscramble
Everyone in the channel can answer, you too, by just saying the word.
- \`/unscramble\`: starts a game with 5 words in this channel
- \`/unscramble 10 time 60 about cooking\`: with 10 words about cooking, and 60 seconds for each. The order has to be this one, and each part can be left out
- \`/unscramble about anything\`: chooses a subject for you
- \`/unscramble from https://example.org\`: takes the words of that page
- \`/unscramble again\`: tells only you the letters, and how much time is left
- \`/unscramble stop\`: ends the game
- \`/unscramble scores\`: tells the channel who has the most points there
- \`/unscramble add lollipop rocket\`: keeps words of your own for later games
- \`/unscramble remove rocket\`: takes one out again
- \`/unscramble help\`: tells you how to play, with all the subjects, and \`/unscramble help channel\` tells everyone here how to play

## separator
commas: C, A, T. Speech pauses after each letter
dashes: C - A - T
dots: C. A. T
spaces: C A T
- \`/set unscramble.separator spaces\`: puts only spaces between the letters

## source
- \`/set unscramble.source about music\`: words about music. /unscramble help lists the subjects
- \`/set unscramble.source from https://example.org\`: the words of that page
- \`/set -clear unscramble.source\`: the game's own words
`);

const seconds = applecat.setting("seconds", { about: "Seconds to find a word", default: 30, least: 10, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 10, least: 0, most: 60 });
const hints = applecat.setting("hints", { about: "Tell the first letter when half the time is over", default: true });
// What is between the letters. With a comma, a screen reader pauses after each of them.
const between = { commas: ", ", dashes: " - ", dots: ". ", spaces: " " };
const separator = applecat.setting("separator", { about: "What is between the letters", default: "commas", choices: Object.keys(between) });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says unscramble help during a game", default: true });
const source = applecat.setting("source", { about: "Where words come from when you don't say, such as about music, or from and the address of a page. Empty for the game's own words", default: "" });
const usual = 5;
const most = 50;
// What they are, and the words. No other word has the same letters as one of these.
const lists = `
an animal: kitten rabbit monkey penguin dolphin elephant hamster squirrel octopus kangaroo butterfly crocodile hedgehog donkey beetle turkey koala camel lizard pigeon walrus gorilla dragonfly peacock buffalo panther cheetah goldfish woodpecker puppy chicken jellyfish chimpanzee
something to eat or drink: banana cheese biscuit pancake sandwich chocolate potato tomato carrot onion garlic mushroom spaghetti pineapple strawberry cucumber cabbage pumpkin muffin honey butter coffee lemonade omelette waffle popcorn cherry apricot dumpling broccoli cinnamon milkshake blueberry gingerbread avocado
something at home: pillow blanket kettle mirror curtain window cupboard bathroom carpet bucket scissors hammer cushion saucepan wardrobe armchair teapot toothbrush bathtub staircase chimney doormat freezer
something outside: rainbow mountain volcano thunder island meadow waterfall snowflake sunflower beach valley lightning glacier pebble puddle sunset blossom acorn playground lighthouse footpath mudguard moonlight
something in music: guitar violin trumpet piano drummer melody saxophone harmonica accordion concert rhythm banjo ukulele whistle chorus clarinet tambourine keyboard lullaby
a job: doctor plumber pilot astronaut librarian carpenter mechanic fisherman journalist scientist detective musician florist electrician firefighter hairdresser magician
something with computers: network password software website speaker browser channel message laptop battery microphone programmer username spreadsheet headphones
`.trim().split("\n").map(line => line.split(": ")).map(([kind, all]) => ({ kind, words: all.split(" ") }));

const { count } = applecat.phrases;
const placeOf = where => where.key;
const sorted = word => [...word].sort().join("");
// The same word, however it is written: "Café!" is cafe.
const simple = text => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const why = mistake => mistake?.message ?? String(mistake);
const isWord = text => /^\p{L}{3,20}$/u.test(text) && new Set(text).size > 1;

const own = store.get("own", []);
// Without what objects bring along, since a nick can be __proto__ too.
const bare = scores => Object.assign(Object.create(null), scores);
let points = store.get("points", {});
// By the network itself, whatever it is called.
const upgrade = () => {
  points = applecat.rekey(points, (one, other) => {
    const both = bare(one);
    for (const [nick, score] of Object.entries(other)) {
      both[nick] = { nick: score.nick, points: score.points + (both[nick]?.points ?? 0) };
    }

    return both;
  });
  Object.keys(points).forEach(place => { points[place] = bare(points[place]); });
};
upgrade();
applecat.on("ready", upgrade);
const games = new Map();

const shuffled = list => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [all[i], all[other]] = [all[other], all[i]];
  }

  return all;
};
// In how many ways the letters of a word can be put.
const ordersOf = word => {
  const seen = {};
  return [...word].reduce((ways, letter, i) => ways * (i + 1) / (seen[letter] = (seen[letter] ?? 0) + 1), 1);
};
// Never a right answer itself, and null when hardly any order of the letters is wrong. Capitals that stand
// alone are read one by one.
const mixed = answers => {
  for (let i = 0; i < 200; i++) {
    const all = shuffled([...answers[0]]);
    if (!answers.includes(all.join(""))) {
      return all.map(l => l.toUpperCase());
    }
  }

  return null;
};

// For /unscramble about: the names of each subject, and its words.
let subjects = [];
// Those that have the same letters, by the letters.
const alike = new Map();
const linesOf = async file => (await files.read(file)).split(/\r?\n/).filter(l => l);
const ready = Promise.all([linesOf("subjects.txt"), linesOf("alike.txt")]).then(([about, same]) => {
  subjects = about.map(line => line.split(": ")).map(([names, all]) => ({ names: names.split(", "), words: all.split(" ") }));
  for (const line of same) {
    const group = line.split(" ");
    alike.set(sorted(group[0]), group);
  }
}).catch(mistake => applecat.print(`The word lists of unscramble can't be read: ${why(mistake)}`));
// What a page says, without its code and menus. It goes through it once, so that no page can take long.
const textOf = page => {
  const [start, ...parts] = page.slice(0, 500_000).split("<", 50_000);
  const texts = [start];
  let skipped = "";
  for (const part of parts) {
    const [, isEnd, name] = /^(\/?)([a-z!?][a-z0-9]{0,15})/i.exec(part) ?? [];
    const tag = name?.toLowerCase();
    if (skipped) {
      skipped = isEnd && tag === skipped ? "" : skipped;
    } else if (!isEnd && ["script", "style", "noscript", "nav", "head"].includes(tag)) {
      skipped = tag;
    }

    if (!skipped) {
      texts.push(tag ? part.slice(part.indexOf(">") + 1) : part);
    }
  }

  return texts.join(" ").replace(/&[A-Za-z0-9#]{1,12};/g, " ").replace(/https?:\S+/g, " ");
};
// Words in small letters only, as the others are mostly names.
const wordsFrom = async address => {
  const answer = await fetch(address);
  if (!answer.ok) {
    throw new Error(`the site answered ${answer.status}`);
  }

  return [...new Set(textOf(await answer.text()).match(/(?<![\p{L}\p{N}'_-])\p{Ll}{6,12}(?![\p{L}\p{N}'_-])/gu) ?? [])].filter(isWord);
};
const ranked = scores => Object.values(scores).sort((a, b) => b.points - a.points).slice(0, 5).map(s => `${s.nick} ${s.points}`).join(", ");

// The channel, as long as there is anyone to play with there.
const channelOf = game => {
  const network = applecat.network(game.network);
  const where = network?.isConnected ? network.find(game.channel) : null;
  return where?.person(network.nick) ? where : null;
};
const later = (game, time, run) => {
  applecat.stop(game.timer ?? 0);
  game.timer = applecat.after(time, () => {
    const where = channelOf(game);
    if (where) {
      run(where);
    } else {
      games.delete(game.place);
    }
  });
};
const end = (where, game, start) => {
  applecat.stop(game.timer ?? 0);
  games.delete(game.place);
  return where.say(`${start} ${Object.keys(game.scores).length > 0 ? `Points: ${ranked(game.scores)}.` : "Nobody got a point."}`);
};
const spelled = letters => letters.join(between[separator.value] ?? between.commas);
const lettersOf = ({ kind, word, letters }) => `${kind}, ${count([...word].length, "letter")}: ${spelled(letters)}`;
// For everyone in the channel, in one message.
const howToPlay = time => `How to play Unscramble: the letters of a word are mixed up. Put them in order, and say just that word here. The first to find it gets a point. There are ${count(time, "second")} for each word${hints.value ? ", and a hint at half time" : ""}.`;
const helpPage = () => `# How to play Unscramble

The letters of a word are mixed up. Everyone in the channel, you too, can put them in order and say the word as an ordinary message. The first to find it gets a point.

There are ${count(seconds.value, "second")} for each word${hints.value ? ". The first letter is told at half time" : ""}.

## Start a game in a channel

- \`/unscramble\`: ${usual} words
- \`/unscramble 10\`: 10 words, or any number up to ${most}
- \`/unscramble time 45\`: 45 seconds for each word
- \`/unscramble about music\`: words about a subject, one of ${subjects.map(o => o.names[0]).join(", ")}
- \`/unscramble about anything\`: a subject is chosen for you
- \`/unscramble from https://example.org\`: words of a web page

They go together, in this order: \`/unscramble 10 time 60 about cooking\`

## During a game

- \`/unscramble again\`: tells only you the letters, and how much time is left
- \`/unscramble stop\`: ends the game
- \`/unscramble help channel\`: tells the channel how to play${helps.value ? ". So does anyone there who says: unscramble help" : ""}

## At any time

- \`/unscramble scores\`: tells the channel who has the most points
- \`/unscramble add lollipop rocket\`: keeps words of your own
- \`/unscramble remove rocket\`: takes one of them out again
- \`/set unscramble.seconds 45\`: changes the time for every game. The page of unscramble in the settings has the rest
`;
const next = (where, game) => {
  if (game.left.length === 0) {
    end(where, game, "That was the last word.");
    return;
  }

  game.asked = game.left.shift();
  game.number++;
  const time = game.seconds;
  game.ends = Date.now() + time * 1000;
  where.say(`Word ${game.number} of ${game.total}, ${lettersOf(game.asked)}. You have ${count(time, "second")}`);
  const timeUp = there => {
    const { word } = game.asked;
    game.asked = null;
    there.say(`Time's up. The word was: ${word}.`);
    later(game, 5, again => next(again, game));
  };

  // What is told before the end, and with how many seconds left. Two at nearly the same time would only be in the way.
  const steps = [];
  if (hints.value) {
    steps.push({ left: Math.ceil(time / 2), tell: () => `Hint: it begins with ${[...game.asked.word][0].toUpperCase()}. The letters are ${spelled(game.asked.letters)}. ` });
  }

  if (warning.value > 0 && [time, ...steps.map(s => s.left)].every(l => Math.abs(l - warning.value) >= 3) && warning.value < time) {
    steps.push({ left: warning.value, tell: () => "" });
  }

  steps.sort((a, b) => b.left - a.left);
  const wait = left => {
    const step = steps.shift();
    later(game, left - (step?.left ?? 0), step ? there => {
      there.say(`${step.tell()}${count(step.left, "second")} left`);
      wait(step.left);
    } : timeUp);
  };
  wait(time);
};

applecat.on("message", ({ where, network, sender, text, isOwn, isHistory, isPublic }) => {
  const game = !isHistory && isPublic ? games.get(placeOf(where)) : null;
  // Not more than twice in a minute, so that nobody can make you flood the channel. The game's own timer goes on.
  if (game && helps.value && /^\W*unscramble\s+help\W*$/i.test(applecat.plain(text)) && Date.now() - (game.helped ?? 0) >= 30_000) {
    game.helped = Date.now();
    applecat.after(0, () => channelOf(game)?.say(howToPlay(game.seconds)));
    return;
  }

  const said = game?.asked ? simple(applecat.plain(text)) : "";
  const word = said ? game.asked.answers.find(a => simple(a) === said) : null;
  if (!word) {
    return;
  }

  // Taken at once, so that only the first one gets the point.
  const nick = isOwn ? network.nick : sender.name;
  game.asked = null;
  const all = points[game.place] ??= bare();
  for (const scores of [game.scores, all]) {
    const key = network.fold(nick);
    scores[key] = { nick, points: (scores[key]?.points ?? 0) + 1 };
  }

  store.set("points", points);

  // After what they said is in the list.
  later(game, 0, there => {
    there.say(`${nick} found it: ${word}. That's ${count(game.scores[network.fold(nick)].points, "point")}.`);
    later(game, 5, again => next(again, game));
  });
});

applecat.command("unscramble", {
  usage: "[NUMBER] [time SECONDS] [about SUBJECT, or from ADDRESS], or stop, again, scores, help, help channel, add WORDS, or remove WORDS",
  about: "Starts a game of 5 mixed-up words here, or as many as you say. time is how long there is for each word, about takes words about a subject, such as music, or about anything, and from takes those of a web page. stop ends it, again tells only you the letters once more, scores tells who has the most points here, add keeps words of your own and remove takes them out, and help tells you how to play, or everyone here with help channel",
  complete: ws => ws.at(-2)?.toLowerCase() === "about" ? ["anything", ...subjects.map(s => s.names.find(n => !n.includes(" ")))] : ws.length === 1 ? ["time", "about", "from", "stop", "again", "scores", "help", "add", "remove"]
    : ws[0].toLowerCase() === "remove" ? own : ws.length === 2 && ws[0].toLowerCase() === "help" ? ["channel"] : null,
  async run(text, where) {
    const [, first, rest] = /^(\S*)\s*([^]*)$/.exec(text.trim());
    const what = first.toLowerCase();
    const whom = rest.trim().toLowerCase();
    if (what === "help" && !whom) {
      applecat.page("Unscramble", helpPage());
      return;
    }

    if (what === "add") {
      const words = [...new Set(rest.trim().toLowerCase().normalize("NFC").split(/[\s,]+/).filter(w => w))];
      const wrong = words.find(w => !isWord(w));
      if (words.length === 0 || wrong) {
        return `${wrong ? `${wrong} can't be used. ` : ""}Usage: /unscramble add kitten puppy. Words have 3 to 20 letters`;
      }

      const added = words.filter(w => !own.includes(w) && !lists.some(l => l.words.includes(w)));
      if (added.length === 0) {
        return words.length === 1 ? `${words[0]} is in the game already` : "Those are all in the game already";
      }

      own.push(...added);
      store.set("own", own);
      where.print(`Added ${added.join(", ")}. There ${own.length === 1 ? "is" : "are"} ${count(own.length, "word")} of your own`);
      return;
    }

    if (what === "remove") {
      const words = [...new Set(rest.trim().toLowerCase().normalize("NFC").split(/[\s,]+/).filter(w => own.includes(w)))];
      if (words.length === 0) {
        return own.length === 0 ? "You haven't added any words" : `Usage: /unscramble remove WORDS. Yours are ${own.join(", ")}`;
      }

      own.splice(0, own.length, ...own.filter(w => !words.includes(w)));
      store.set("own", own);
      where.print(`Removed ${words.join(", ")}. There ${own.length === 1 ? "is" : "are"} ${count(own.length, "word")} of your own`);
      return;
    }

    if (where.kind !== "channel") {
      return "Unscramble is played in a channel";
    }

    await ready;
    const place = placeOf(where);
    const game = games.get(place);
    switch (what) {
      case "help":
        if (!["channel", "chan"].includes(whom)) {
          return "Usage: /unscramble help, or /unscramble help channel to tell everyone here";
        }

        return where.say(howToPlay(game?.seconds ?? seconds.value));
      case "stop":
        if (!game) {
          return "There is no game here";
        }

        return end(where, game, game.asked ? `The game was stopped. The word was: ${game.asked.word}.` : "The game was stopped.");
      case "again":
        if (!game?.asked) {
          return game ? "The next word comes in a moment" : "There is no game here";
        }

        where.print(`Word ${game.number} of ${game.total}, ${lettersOf(game.asked)}. ${count(Math.max(1, Math.ceil((game.ends - Date.now()) / 1000)), "second")} left`);
        return;
      case "scores":
        if (!points[place]) {
          return "Nobody has points here yet";
        }

        return where.say(`Most points in ${where.name}: ${ranked(points[place])}.`);
    }

    if (game) {
      return "There is a game here already. /unscramble stop ends it";
    }

    const [, number, limit, given] = /^(\d*)\s*(?:time\s+(\d+)(?!\S)\s*)?([^]*)$/i.exec(text.trim());
    const time = Number(limit ?? seconds.value);
    if (time < 10 || time > 300) {
      return "The time for each word can be from 10 to 300 seconds, such as /unscramble time 45";
    }

    const total = Number(number || usual);
    const [, way, which] = /^(?:(about|from)\s+(\S[^]*))?$/i.exec(given || source.value.trim()) ?? [, "wrong"];
    if (way === "wrong" || total < 1 || total > most) {
      return given || !source.value.trim() || total < 1 || total > most ? `Usage: /unscramble, /unscramble 10 for 10 words, up to ${most}, /unscramble time 45, /unscramble about space, or /unscramble from https://example.org. /unscramble help tells more`
        : "The setting for where words come from has to begin with about or from";
    }

    let words = [...lists.flatMap(l => l.words.map(word => ({ word, kind: l.kind }))), ...own.map(word => ({ word, kind: "any word" }))];
    let kind = "";
    if (way) {
      const isAbout = way.toLowerCase() === "about";
      const site = isAbout ? null : /^https?:\/\/([^\s\/?#@]+)(?:[\/?#]\S*)?$/i.exec(which);
      const subject = which.toLowerCase().replace(/\s+/g, " ");
      const found = subject === "anything" ? shuffled(subjects)[0] : subjects.find(s => s.names.includes(subject));
      if (isAbout ? !found : !site) {
        return isAbout ? `There are words about ${subjects.map(s => s.names[0]).join(", ")}, or anything. For something else, take the words of a page, such as /unscramble from https://en.wikipedia.org/wiki/Cat`
          : "from needs the whole address of a page, such as /unscramble from https://example.org";
      }

      kind = isAbout ? `about ${subject === "anything" ? found.names[0] : subject}` : `from ${site[1]}`;
      if (!isAbout) {
        where.print(`Getting words ${kind}`);
      }

      try {
        words = (isAbout ? found.words : await wordsFrom(which)).map(word => ({ word, kind }));
      } catch (mistake) {
        return `The words couldn't be fetched: ${why(mistake)}`;
      }

      if (words.length === 0) {
        return `No words found ${kind}`;
      }

      if (games.has(place)) {
        return "There is a game here already. /unscramble stop ends it";
      }
    }

    // Any word with the same letters is right too, also one that the user added.
    const known = new Map();
    for (const word of [...lists.flatMap(l => l.words), ...own, ...words.map(w => w.word)]) {
      const letters = sorted(word);
      if (!known.has(letters)) {
        known.set(letters, new Set(alike.get(letters)));
      }

      known.get(letters).add(word);
    }

    const left = [];
    for (const one of shuffled(words)) {
      const same = known.get(sorted(one.word));
      const answers = ordersOf(one.word) > same.size ? [...same] : [];
      const letters = answers.length > 0 ? mixed(answers) : null;
      if (letters && left.push({ ...one, answers, letters }) === total) {
        break;
      }
    }

    if (left.length === 0) {
      return "None of these words can be mixed up, because every order of their letters is a word too";
    }

    const started = { place, network: where.network.key, channel: where.name, left, total: left.length, seconds: time, number: 0, scores: bare(), asked: null };
    if (!channelOf(started)) {
      return "You aren't in this channel now";
    }

    games.set(place, started);
    const isSent = where.say(`Unscramble! ${count(started.total, "word")}${kind ? ` ${kind}` : ""}, ${time} seconds for each. Put the letters in order and just say the word: the first to find it gets the point.${helps.value ? " For help, say: unscramble help" : ""}`);
    later(started, 3, there => next(there, started));
    return isSent;
  },
});
applecat.on("unload", () => games.clear());
