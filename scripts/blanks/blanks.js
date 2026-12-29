// Make a silly story with your channel with /blanks. Everyone fills in words without knowing the story
// @version 1.1.0
// @change 1.1.0 /help script blanks tells how to use it, with examples of its command and settings
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games
// @apps gui cli
// @file stories.txt Short stories with blanks, written for this script; Apple; GPL-3.0-or-later
//
// While you have a game on, short messages of people in that channel are taken as words, and told
// there again as a part of the story. It asks no site, and keeps only which stories were last.

applecat.help(`
It comes with 24 stories. Yours go in a file mystories.txt, in data/blanks within the folder that /script folder names. The first line of a story is its name. Then comes its text, with what to ask for in braces, such as {an animal}, and {=2} for the second word once more. An empty line ends it. A story can ask for up to 15 words. /script load blanks reads the file.
- \`/set blanks.seconds 45\`: gives 45 seconds for each word
- \`/set blanks.warning 0\`: doesn't tell the channel when the time is nearly up
- \`/set blanks.helps off\`: says nothing when someone in the channel asks for blanks help
See: rather, trivia, hangman, script

## /blanks
While a game is on, short messages from anyone in the channel are taken as words, and told there again in the story. A word can be up to 3 words long. A few usual ones, such as lol and yes, are left alone. When nobody finds a word in time, AppleCat does, and the second time in a row the game ends.
- \`/blanks\`: starts a story here
- \`/blanks alone\`: asks only you for the words, anywhere
- \`/blanks time 45\`: gives 45 seconds for each word in this game
- \`/blanks undo\`: takes the last word out, such as a rude one, and asks for another
- \`/blanks skip\`: lets AppleCat find this word
- \`/blanks again\`: tells only you which word is wanted, and how much time is left
- \`/blanks stop\`: ends the game without the story
- \`/blanks help\`: opens the rules, and \`/blanks help channel\` tells them to everyone here
`);

const seconds = applecat.setting("seconds", { about: "Seconds to find each word", default: 30, least: 10, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 10, least: 0, most: 60 });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says blanks help during a game", default: true });
// Nobody can have an answer sooner than this. What comes earlier was meant for the word before.
const early = 2_000;
// How long the last word can still be taken back, before the story is told.
const pause = 5;

const { count } = applecat.phrases;
const pick = list => list[Math.floor(Math.random() * list.length)];

// What is asked for, and words for when nobody has one.
const spare = {
  "an animal": ["penguin", "hamster", "goat", "walrus", "chicken", "hedgehog", "llama", "goldfish"],
  "animals, more than one": ["ducks", "badgers", "snails", "camels", "kittens", "lobsters"],
  "a food": ["cheese", "spaghetti", "pickles", "porridge", "popcorn", "cabbage", "jelly"],
  "something to drink": ["lemonade", "gravy", "cold tea", "tomato soup", "milk", "carrot juice"],
  "something to wear": ["a wet sock", "a top hat", "rubber boots", "pajamas", "a tutu", "swimming goggles"],
  "a thing": ["bucket", "trombone", "lawnmower", "spoon", "umbrella", "wheelbarrow", "pillow"],
  "things, more than one": ["buttons", "teapots", "doorknobs", "balloons", "bricks", "toothbrushes"],
  "a describing word": ["sticky", "wobbly", "enormous", "grumpy", "fluffy", "suspicious", "soggy"],
  "an action": ["jump", "sneeze", "dance", "whistle", "hiccup"],
  "an action ending in ing": ["juggling", "snoring", "yodeling", "tiptoeing", "wrestling"],
  "a noise": ["splat", "boing", "honk", "kaboom", "squelch", "ding dong"],
  "a place": ["the library", "Paris", "the bathroom", "a swamp", "the moon", "the supermarket"],
  "a part of the body": ["elbow", "nose", "left knee", "big toe", "ear", "belly"],
  "a job": ["plumber", "dentist", "clown", "astronaut", "librarian", "beekeeper"],
  "a color": ["purple", "orange", "green", "pink", "turquoise"],
  "a vehicle": ["tractor", "skateboard", "submarine", "bus", "tricycle"],
  "a number": ["seven", "42", "a million", "three", "ninety-nine"],
};
// These are clearer with an example.
const shown = ["a describing word", "an action", "an action ending in ing", "a noise"];
const spareOf = what => pick(spare[what] ?? ["something"]);
const askFor = what => shown.includes(what) ? `${what}, such as ${spareOf(what)}` : what;

// A story has its name in the first line, and then its text. {an animal} asks for one, and {=2} is the second
// word once more. Stories have an empty line between them.
const parse = text => {
  const [good, bad] = [[], []];
  for (const part of text.replace(/\r/g, "").trim().split(/\n\s*\n/).filter(p => p.trim())) {
    const [title, ...lines] = part.split("\n").map(l => l.trim()).filter(l => l);
    const asked = [];
    let isGood = lines.length > 0;
    for (const [, what] of lines.join("\n").matchAll(/\{([^{}]*)\}/g)) {
      if (!what.startsWith("=")) {
        asked.push(what.trim());
        isGood &&= what.trim().length > 0;
      } else {
        isGood &&= Number(what.slice(1)) >= 1 && Number(what.slice(1)) <= asked.length;
      }
    }

    (isGood && asked.length >= 1 && asked.length <= 15 ? good : bad).push({ title, lines, asked });
  }

  return { good, bad };
};
let stories = [];
let read = async where => {
  if (stories.length > 0) {
    return;
  }

  const found = parse(await files.read("stories.txt")).good;
  if (await files.exists("mystories.txt")) {
    const { good, bad } = parse(await files.read("mystories.txt"));
    found.push(...good);
    if (bad.length > 0) {
      where.print(`Left out of mystories.txt, as each story needs a name in its first line, and then a text with 1 to 15 blanks such as {an animal}: ${bad.map(b => b.title).join(", ")}`);
    }
  }

  stories = found;
};
// One that wasn't told lately, in any channel.
const nextStory = () => {
  const recent = store.get("recent", []);
  const fresh = stories.filter(s => !recent.includes(s.title));
  const story = pick(fresh.length > 0 ? fresh : stories);
  store.set("recent", [...recent.filter(t => t !== story.title), story.title].slice(-Math.floor(stories.length * 0.75)));
  return story;
};

// What people say to each other while they play.
const talk = new Set("lol lmao rofl haha hahaha hehe heh yes yeah yep no nope ok okay hi hello hey bye thanks thank you ty hmm um uh oh what huh brb nice wow cool good one good luck same".split(" ").concat("thank you", "good one", "good luck", "oh no", "me too", "my turn", "your turn", "i see"));
// A word as it goes into the story, or nothing when it is something else, such as a link or a command.
const wordOf = (text, what) => {
  let word = applecat.plain(text).normalize("NFC").replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, "").replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
  word = word.replace(/^["\u201c]+/, "").replace(/[\s.!?,"\u201d]+$/, "");
  if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N}' -]*$/u.test(word) || word.length > 30 || word.split(" ").length > 3) {
    return null;
  }

  // Phones begin every message with a capital. Names keep theirs.
  return /place|name/.test(what) || !/^\p{Lu}[^\p{Lu}]*$/u.test(word) ? word : word[0].toLowerCase() + word.slice(1);
};
// By how a word begins when it is said, as in an uncle, a unicorn, an uninvited guest and an X-ray.
const article = word => {
  const plain = word.normalize("NFD").replace(/\p{M}/gu, "");
  return /^([aeio]|u(?!ni(?![dmn])|s[eu]|k|r[ai]|t[eio])|hour|honest|heir|herb(s|al)?\b|x-?ray|8|11\b|18\b)/i.test(plain) && !/^(eu|one\b|once\b)/i.test(plain) ? "an" : "a";
};
// The story with these words. It has its own articles, as in "a {an animal}", so those of the words go where there is one.
const fill = ({ lines, asked }, words) => {
  let at = 0;
  return lines.map(line => {
    let told = "";
    let last = 0;
    for (const { 0: blank, 1: what, index } of line.matchAll(/\{([^{}]*)\}/g)) {
      told += line.slice(last, index);
      last = index + blank.length;
      const which = what.startsWith("=") ? what.slice(1) - 1 : at++;
      let word = words[which];
      const hasArticle = /^an? /.test(asked[which]) && !/^a (place|number)/.test(asked[which]);
      if (hasArticle || /\b(an?|the|my|his|her|its|your|our|best|matching)\s$/i.test(told)) {
        word = word.replace(/^(an?|the|some|my|your|his|her|our)\s+(?=\S)/i, "");
      }

      told = told.replace(/\b([Aa])n?\s$/, (_, a) => `${a}${article(word).slice(1)} `);
      told += /(^"?|[.!?]"? "?)$/.test(told) ? word[0].toUpperCase() + word.slice(1) : word;
    }

    return told + line.slice(last);
  });
};

const games = new Map();
// The channel, as long as there is anyone to play with there.
const channelOf = game => {
  const network = applecat.network(game.network);
  const where = network?.isConnected ? network.find(game.channel) : null;
  return where?.person(network.nick) ? where : null;
};
const drop = game => {
  applecat.stop(game.timer ?? 0);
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
const leftOf = game => Math.max(1, Math.ceil((game.ends - Date.now()) / 1000));
const isFull = game => game.words.length === game.story.asked.length;
const whatNow = game => game.story.asked[game.words.length];

const tellStory = (where, game) => {
  drop(game);
  const [first, ...rest] = fill(game.story, game.words.map(w => w.word));
  where.say(`${game.story.title}. ${first}`);
  for (const line of rest) {
    where.say(line);
  }

  const givers = new Map();
  for (const { key, nick } of game.words.filter(w => w.key)) {
    givers.set(key, { nick, words: (givers.get(key)?.words ?? 0) + 1 });
  }

  where.say(`The end. Words from: ${[...givers.values()].sort((a, b) => b.words - a.words).slice(0, 8).map(g => `${g.nick} ${g.words}`).join(", ") || "nobody but AppleCat"}.`);
};
// Asks for the next word, or tells the story when there are enough. start says what happened before.
// Gives whether that went out.
const goOn = (where, game, start) => {
  if (isFull(game)) {
    later(game, pause, where => tellStory(where, game));
    return where.say(`${start} That was the last word. The story comes now...`);
  }

  const time = game.seconds;
  game.asked = askFor(whatNow(game));
  game.from = Date.now() + early;
  game.ends = Date.now() + time * 1000;
  const isSent = where.say(`${start} Word ${game.words.length + 1} of ${game.story.asked.length}: ${game.asked}`);
  const timeUp = where => {
    // One word is found for them, but nobody is there when it happens again at once.
    if (++game.missed > 1) {
      drop(game);
      where.say("Nobody said a word, so the game is over. /blanks starts another.");
    } else {
      choose(where, game, "Time's up.");
    }
  };
  if (warning.value > 0 && warning.value < time) {
    const left = warning.value;
    later(game, time - left, where => {
      where.say(`${count(left, "second")} left: ${game.asked}`);
      later(game, left, timeUp);
    });
  } else {
    later(game, time, timeUp);
  }

  return isSent;
};
const choose = (where, game, start) => {
  const word = spareOf(whatNow(game));
  game.words.push({ word });
  return goOn(where, game, `${start} AppleCat says: ${word}.`);
};

const add = (game, word, nick, key) => {
  const last = game.words.findLast(w => w.key);
  if (last?.key === key && game.players.size > 1 && game.ends - Date.now() > game.seconds * 500) {
    // Not again and again, so that nobody can make you flood the channel.
    if (Date.now() - game.noted > 10_000) {
      game.noted = Date.now();
      applecat.after(0, () => channelOf(game)?.say("Let someone else say this one, or wait a moment"));
    }

    return;
  }

  game.players.add(key);
  game.missed = 0;
  game.words.push({ word, nick, key });
  game.from = Infinity;
  // After what they said is in the list.
  later(game, 0, where => goOn(where, game, `${word}!`));
};

// For everyone in the channel, in one message.
const howToPlay = time => `How to play Blanks: AppleCat has a story with words missing, and asks for them one by one, such as an animal or a color. Say one, with 3 words at most. The first one counts, and there are ${count(time, "second")} for each. Nobody knows the story until all words are there. Then it is told with your words in it.`;
const helpPage = () => `# How to play Blanks

AppleCat has a story with words missing. It asks for them one by one, such as an animal or a color, and nobody knows the story yet. When all are there, it tells the story with your words in it.

Say a word as an ordinary message. Everyone in the channel can play, you too.

- The first word counts. It can have 3 words at most, such as a big dog.
- When others play too, nobody goes twice in a row. When half the time is over, anyone can go.
- There are ${count(seconds.value, "second")} for each word. When nobody says one, AppleCat finds one. When that happens twice in a row, the game ends.

## Start a story

- \`/blanks\`: starts one in this channel
- \`/blanks time 45\`: gives 45 seconds for each word
- \`/blanks alone\`: asks only you for all the words, in a window, and shows the story only to you

## During a game

- \`/blanks again\`: tells only you which word is wanted, and how much time is left
- \`/blanks undo\`: takes the last word out, such as a rude one, and asks for another
- \`/blanks skip\`: lets AppleCat find this word
- \`/blanks stop\`: ends the game without the story
- \`/blanks help channel\`: tells the channel how to play${helps.value ? ". So does anyone there who says: blanks help" : ""}

## At any time

- \`/set blanks.seconds 45\`: changes the time for every game. The page of blanks in the settings has the rest
`;

applecat.on("message", ({ where, network, sender, text, kind, isOwn, isHistory, isPublic, isFromBot, relayedBy }) => {
  const game = !isHistory && isPublic ? games.get(where.key) : null;
  if (!game) {
    return;
  }

  const said = applecat.plain(text);
  // Not more than twice in a minute. The game's own timer goes on.
  if (/^\W*blanks\s+help\W*$/i.test(said)) {
    if (helps.value && Date.now() - game.helped >= 30_000) {
      game.helped = Date.now();
      applecat.after(0, () => channelOf(game)?.say(howToPlay(game.seconds)));
    }

    return;
  }

  // What someone does, notices, and what bots answer to others are no words for the story.
  if (kind !== "message" || (isFromBot && !relayedBy)) {
    return;
  }

  // Everything else that people say is left alone.
  const word = !isFull(game) && Date.now() >= game.from ? wordOf(text, whatNow(game)) : null;
  if (word && !talk.has(word.toLowerCase())) {
    const nick = isOwn ? network.nick : sender.name;
    add(game, word, nick, network.fold(nick));
  }
});

const alone = async () => {
  const story = nextStory();
  const fields = Object.fromEntries(story.asked.map((what, i) => {
    const asked = askFor(what);
    return [`word${i + 1}`, { about: `${asked[0].toUpperCase()}${asked.slice(1)}`, default: "" }];
  }));
  const answer = await applecat.ask("Blanks", fields, { text: "Fill in the words, and you get a story. AppleCat finds those that you leave out.", yes: "Tell the story" });
  if (!answer) {
    return;
  }

  const words = story.asked.map((what, i) => wordOf(answer[`word${i + 1}`] ?? "", what) ?? spareOf(what));
  applecat.page(story.title, `# ${story.title}\n\n${fill(story, words).join("\n\n")}\n`);
};

applecat.command("blanks", {
  usage: "[time SECONDS], or alone, stop, again, undo, skip, help, or help channel",
  about: "Starts a story with words missing here. Everyone fills them in without knowing the story, and then it is told. time is how long there is for each word. alone asks only you for the words, and shows the story only to you. stop ends the game, again tells only you which word is wanted, undo takes the last word out, skip lets AppleCat find this one, and help tells you how to play, or everyone here with help channel",
  complete: ws => ws.length === 1 ? ["time", "alone", "stop", "again", "undo", "skip", "help"] : ws.length === 2 && ws[0].toLowerCase() === "help" ? ["channel"] : null,
  async run(text, where) {
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Blanks", helpPage());
      return;
    }

    if (what === "alone") {
      await read(where);
      await alone();
      return;
    }

    if (where.kind !== "channel") {
      return "Blanks is played in a channel. /blanks alone is for you alone, and works anywhere";
    }

    const place = where.key;
    const game = games.get(place);
    if (/^(stop|again|undo|skip)$/.test(what) && !game) {
      return "There is no game here";
    }

    switch (what) {
      case "help channel":
      case "help chan":
        return where.say(howToPlay(game?.seconds ?? seconds.value));
      case "stop":
        drop(game);
        return where.say("The game was stopped.");
      case "again":
        where.print(isFull(game) ? "All words are there. The story comes in a moment" : `Word ${game.words.length + 1} of ${game.story.asked.length}: ${game.asked}. ${count(leftOf(game), "second")} left`);
        return;
      case "undo": {
        if (game.words.length === 0) {
          return "There is no word yet";
        }

        const { word } = game.words.pop();
        return goOn(where, game, `${word} was taken out.`);
      }
      case "skip":
        if (isFull(game)) {
          return "All words are there. The story comes in a moment";
        }

        return choose(where, game, "Skipped.");
    }

    const [, , limit] = /^(time (\d{1,4}))?$/.exec(what) ?? [, , "wrong"];
    if (limit === "wrong") {
      return "Usage: /blanks, /blanks time 45, or /blanks alone. /blanks help tells more";
    }

    const time = Number(limit ?? seconds.value);
    if (time < 10 || time > 300) {
      return "The time for each word can be from 10 to 300 seconds, such as /blanks time 45";
    }

    await read(where);
    if (games.has(place)) {
      return "There is a game here already. /blanks stop ends it";
    }

    const started = { place, network: where.network.key, channel: where.name, seconds: time, words: [], players: new Set(), missed: 0, noted: 0, helped: 0, asked: "", from: 0, ends: 0 };
    if (!channelOf(started)) {
      return "You aren't in this channel now";
    }

    started.story = nextStory();
    games.set(place, started);
    const isSent = await goOn(where, started, `Blanks! Let's make a silly story. Say the words that are asked for, and then hear what they did. There are ${count(time, "second")} for each.${helps.value ? " For help, say: blanks help." : ""}`);
    // Nobody can play what they didn't hear of, such as in a channel where you may not speak.
    if (isSent === false && games.get(place) === started) {
      drop(started);
    }

    return isSent;
  },
});
applecat.on("unload", () => games.clear());
