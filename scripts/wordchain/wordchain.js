// Play Word Chain in a channel with /wordchain. Each word begins with the last letter of the one before
// @version 1.3.0
// @change 1.3.0 A setting shows new words and the next letter in color to those who see the channel, with the same words. It is off at first
// @change 1.2.1 Undo takes the point from the right player after a change of nick
// @change 1.2.1 Unwanted words don't come again
// @change 1.2.1 Your moves wait for the connection to come back, and the game isn't lost
// @change 1.2.1 Tab offers the next word of its commands
// @change 1.2.1 Says when you were kicked from the channel, and not that you left
// @change 1.2.0 Waits a few minutes when the connection is lost, and then goes on with the whole time once more
// @change 1.2.0 Counts only what people say, and no bots, actions or notices, and who changes nick keeps their points
// @change 1.1.0 /help script wordchain tells how to use it, with examples of its commands and settings
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Points count for every nick, also for one such as __proto__
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses game_functions 1.1.0
// @uses common_functions 1.0.0
// @group Channel games
// @apps gui cli
// @file words.txt English words for games, from the lists 3of6game, 3esl and 2of5core of 12dicts by Alan Beale; http://wordlist.aspell.net/12dicts; Public domain
//
// Anyone in the channel can add a word, by just saying it. Points and the longest chain are kept for
// each channel of each network, on this computer only.
//
// It has a list of English words with it, and asks no site. What people say is never sent anywhere.

applecat.help(`
Everyone in the channel can play, you too, by just saying a word. When others play as well, nobody goes twice in a row until half the time is over. Each channel has its own points and longest chain, kept on this computer only. No site is asked.
- \`/wordchain\`: starts a chain in this channel
- \`/wordchain help\`: tells you how to play
- \`/set wordchain.seconds 45\`: gives more time for each word
- \`/set wordchain.letters 5\`: only counts words with 5 letters or more
- \`/set wordchain.checks off\`: counts words that aren't in the dictionary too, such as for a game in another language
- \`/set wordchain.colors on\`: the channel sees new words on blue, and the next letter on yellow. Some channels don't let colored messages through, so leave it off there
See: unscramble, trivia

## /wordchain
Everyone in the channel can play, you too, by just saying a word.
- \`/wordchain\`: starts a chain in this channel
- \`/wordchain time 45\`: with 45 seconds for each word
- \`/wordchain again\`: tells only you the last word, the next letter, and how much time is left
- \`/wordchain undo\`: takes the last word away, and its point
- \`/wordchain allow wifi\`: lets a word count in this game that isn't in the dictionary. Someone has to say it again
- \`/wordchain stop\`: ends the game
- \`/wordchain scores\`: tells the channel its longest chain, and who has the most points
- \`/wordchain help\`: tells you how to play, and \`/wordchain help channel\` tells everyone here
`);

const seconds = applecat.setting("seconds", { about: "Seconds to find the next word", default: 30, least: 10, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 10, least: 0, most: 60 });
const letters = applecat.setting("letters", { about: "How many letters a word needs at least", default: 3, least: 2, most: 8 });
const checks = applecat.setting("checks", { about: "Only count words that are in the dictionary, with the right spelling", default: true });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says wordchain help during a game", default: true });
const colors = applecat.setting("colors", { about: "Show new words and the next letter in color to those who see the channel, with the same words", default: false });
// Not more often than this, so that a fast game doesn't flood the channel.
const gap = 2_000;

const { count } = applecat.phrases;
const { channelGames, scores, give, ranked } = applecat.use("game_functions");
const { simple, closest, fresh, keptByPlace } = applecat.use("common_functions");
const lastOf = word => [...simple(word)].at(-1);

// Those that a game can begin with, those that most people know, and all of them.
let [starts, common, words] = [[], [], new Set()];
let read = async () => {
  if (words.size === 0) {
    const parts = (await files.read("words.txt")).trim().split(/\r?\n\r?\n/).map(part => part.split(/\r?\n/));
    starts = parts[0];
    common = parts.slice(0, 2).flat();
    words = new Set(parts.flat());
  }
};
// Not one that a game began with lately, in any channel.
const firstWord = () => fresh("recent", starts);
// What was meant, one or two words that most people know, or none. The list has nothing rude among those.
const meant = word => {
  // Such as elefant, which is nearer to elephant than to elegant.
  const heard = w => w.replaceAll("ph", "f");
  const near = new Map(common.filter(w => w[0] === word[0]).map(w => [w, heard(w)]));
  const found = closest(heard(word), new Set(near.values()));
  return [...near].filter(([, h]) => found.includes(h)).slice(0, 2).map(([w]) => w);
};
// For each channel, the longest chain and who has how many points.
const kept = keptByPlace("kept", (one, other) => {
  const points = scores(one.points);
  Object.entries(other.points).forEach(([key, { nick, points: more }]) => give(points, key, nick, more));
  return { longest: Math.max(one.longest, other.longest), points };
}, its => ({ longest: its.longest, points: scores(its.points) }));
const countFor = (game, { key, nick, credited = key }, points) => {
  give(game.scores, key, nick, points);
  kept.change(game.place, { longest: 0, points: scores() }, its => give(its.points, credited, points < 0 ? its.points[credited]?.nick ?? nick : nick, points));
};
const games = channelGames({
  name: "Word Chain",
  command: "wordchain",
  calls: ["word chain", "wordchain"],
  people: ["scores", "chain"],
  heard: (game, said) => {
    // Everything else that people say is left alone.
    const word = simple(said.text);
    if (/^\p{L}{2,30}$/u.test(word) && [...word].length >= letters.value && new Set(word).size > 1) {
      add(game, { word, written: said.text.toLowerCase().normalize("NFC").replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ""), nick: said.nick, key: said.key });
    }
  },
  help: game => howToPlay(game.seconds),
  helps: () => helps.value,
  again: game => `The last word is ${worded(game.chain.at(-1).word)}. Next letter: ${letterOf(game)}.`,
  ended: game => {
    applecat.stop(game.telling ?? 0);
    applecat.stop(game.noting ?? 0);
  },
});
// For who looks at the channel. The words stay the same, since many people listen or see no colors.
const ink = (color, text) => colors.value ? `\x03${color}${text}\x0f` : text;
const worded = word => ink("00,02", word);
const letterOf = game => ink("01,08", lastOf(game.chain.at(-1).word).toUpperCase());
// Says what is new. Without anyone's nick, as that would call them with every word.
const tell = (where, game) => {
  applecat.stop(game.telling ?? 0);
  game.telling = null;
  const news = [];
  if (game.fresh.length > 0) {
    news.push(`${game.fresh.map(worded).join(", ")}. Next letter: ${letterOf(game)}`);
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
  game[name] ??= games.soon(game, where => {
    game[name] = null;
    run(where, game);
  }, Math.max(0, time - Date.now()) / 1000, () => { game[name] = null; });
};
const tellSoon = game => after(game, "telling", game.told + gap, tell);
// Why a word didn't count. Not again and again, so that nobody can make you flood the channel.
const note = (game, text) => {
  game.note = text;
  after(game, "noting", Math.max(game.told + gap, game.noted + 5_000), tell);
};
const end = (where, game, start) => {
  tell(where, game);
  games.drop(game);
  const length = game.chain.length - 1;
  const longest = kept.get(game.place)?.longest ?? 0;
  if (length === 0) {
    return where.say(`${start} Nobody added a word.`);
  }

  if (length > longest) {
    kept.change(game.place, { longest: 0, points: scores() }, its => { its.longest = length; });
  }

  return where.say(`${start} The chain has ${count(length, "word")}, and the last was ${worded(game.chain.at(-1).word)}.${longest > 0 && length > longest ? " It is the longest here so far!" : ""} Points: ${ranked(game.scores)}.`);
};
const wait = game => games.time(game, game.seconds, where => end(where, game, "Time's up."), {
  warning: warning.value, warn: () => `${count(warning.value, "second")} left for a word with ${letterOf(game)}`,
});

const add = (game, { word, written, nick, key }) => {
  if ([...word][0] !== lastOf(game.chain.at(-1).word)) {
    return;
  }

  if (game.used.has(word)) {
    note(game, `${word} was used already`);
    return;
  }

  if (game.chain.at(-1).key === key && Object.keys(game.scores).length > 1 && game.ends - Date.now() > game.seconds * 500) {
    note(game, "Let someone else go first");
    return;
  }

  // The list is of English words, which have no other letters than these.
  if (checks.value && /^[a-z]+$/.test(word) && !words.has(word) && !game.allowed.has(word)) {
    // One at a time, since looking for what was meant takes a moment.
    if (game.noting) {
      return;
    }

    const right = meant(word);
    note(game, `${word} isn't in the dictionary${right.length > 0 ? `. Did you mean ${right.join(" or ")}?` : ""}`);
    return;
  }

  game.used.add(word);
  game.chain.push({ word: written, key, nick, credited: key });
  game.fresh.push(written);
  game.note = "";
  countFor(game, { key, nick }, 1);
  wait(game);
  tellSoon(game);
};
// For everyone in the channel, in one message.
const howToPlay = time => `How to play Word Chain: say one word that begins with the last letter of the word before, such as cat, tiger, rabbit. Each word gives a point, and counts only once. It needs ${letters.value} letters or more${checks.value ? ", and has to be a real one in English" : ""}. Let someone else go after you. The chain ends when nobody finds a word for ${count(time, "second")}.`;
const helpPage = () => `# How to play Word Chain

Say one word as an ordinary message. It has to begin with the last letter of the word before, such as cat, tiger, rabbit. Everyone in the channel can play, you too.

- Each word gives a point.
- A word counts only once in a chain, and needs ${letters.value} letters or more.
${checks.value ? "- It has to be an English word with the right spelling\n" : ""}- When others play too, nobody goes twice in a row. When half the time is over, anyone can go.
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

applecat.command("wordchain", {
  usage: "[time SECONDS], or stop, again, undo, allow WORD, scores, help, or help channel",
  about: "Starts a chain of words here, where each word begins with the last letter of the one before. time is how long there is for each word. stop ends it, again tells only you the last word and the next letter, undo takes the last word away, allow lets a word count in this game that isn't in the dictionary, scores tells the longest chain and who has the most points here, and help tells you how to play, or everyone here with help channel",
  complete: ws => ws.length === 1 ? ["time", "stop", "again", "undo", "allow", "scores", "help"] : ws.length === 2 && ws[1].toLowerCase() === "help" ? ["channel"] : null,
  async run(text, where) {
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

    if (game && what === "undo") {
      const problem = games.whyWait(game);
      if (problem) return problem;
    }

    if (/^(stop|again|undo|allow( .*)?)$/.test(what) && !game) {
      return "There is no game here";
    }

    switch (what) {
      case "help channel":
      case "help chan":
        return where.say(howToPlay(game?.seconds ?? seconds.value));
      case "stop":
        return end(where, game, "The game was stopped.");
      case "again":
        where.print(`The last word is ${worded(game.chain.at(-1).word)}. Next letter: ${letterOf(game)}. ${count(games.leftOf(game), "second")} left`);
        return;
      case "undo": {
        if (game.chain.length === 1) {
          return "Nobody added a word yet";
        }

        tell(where, game);
        const last = game.chain.pop();
        const { word } = last;
        countFor(game, last, -1);
        wait(game);
        game.told = Date.now();
        return where.say(`${word} doesn't count. Back to ${worded(game.chain.at(-1).word)}. Next letter: ${letterOf(game)}`);
      }
      case "scores": {
        const { longest, points } = kept.get(place) ?? { longest: 0, points: {} };
        if (Object.keys(points).length === 0) {
          return "Nobody has points here yet";
        }

        return where.say(`${longest > 0 ? `The longest chain in ${where.name} has ${count(longest, "word")}. ` : ""}Most points: ${ranked(points)}.`);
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

    const problem = games.whyNot(where);
    if (problem) {
      return problem;
    }

    await read();
    const word = firstWord();
    const started = { seconds: time, chain: [{ word }], used: new Set([word]), scores: scores(), allowed: new Set(), fresh: [], note: "", noted: 0, told: Date.now() };
    return games.begin(where, started, () => {
      wait(started);
      return where.say(`Word Chain! Say one word that begins with the last letter of the word before, such as cat, tiger, rabbit. There are ${count(time, "second")} for each.${helps.value ? " For help, say: wordchain help." : ""} The first word is ${worded(word)}. Next letter: ${letterOf(started)}`);
    });
  },
});
