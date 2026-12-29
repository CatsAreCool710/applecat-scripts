// Play Would You Rather in a channel with /rather. Everyone says 1 or 2, and hears what the others chose
// @version 1.1.0
// @change 1.1.0 /help script rather tells how to use it, with examples of its commands and settings
// @change 1.0.1 With the names turned off, the end of a game doesn't tell who chose the same most often either
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games
// @apps gui cli
// @file questions.txt Questions with two choices, written for this script; Apple; GPL-3.0-or-later
// @file gross.txt Disgusting questions, written for this script; Apple; GPL-3.0-or-later
//
// While you have a game on, messages in that channel that are only a 1 or a 2 are counted, and the
// channel is told who chose what. It asks no site, and keeps only your own questions and which were last.

applecat.help(`
Everyone in the channel can answer, you too, by just saying 1 or 2. Your last answer before the time is up counts. The game asks no site. It tells the channel who chose what, unless you turn the names off.
- \`/rather\`: starts a game in this channel
- \`/rather help\`: tells you how to play
- \`/set rather.seconds 45\`: gives more time for each question
- \`/set rather.questions 10\`: has 10 questions in a game
- \`/set rather.names off\`: only tells how many chose what
- \`/set rather.gross on\`: has gross questions in every game
See: poll, trivia

## /rather
Everyone in the channel can answer, you too, by just saying 1 or 2.
- \`/rather\`: starts a game in this channel
- \`/rather 10 time 45\`: with 10 questions, and 45 seconds for each
- \`/rather gross\`: asks only disgusting ones. \`/rather gross 10\` asks 10 of them
- \`/rather ask be a cat or be a dog\`: asks only this question
- \`/rather next\`: tells the answers now, or goes on to the next question
- \`/rather again\`: tells only you the question, and how much time is left
- \`/rather stop\`: ends the game
- \`/rather add drink tea or coffee | drink water\`: keeps a question for later games. The | is only needed when a choice has an or in it
- \`/rather list\`: shows the questions you added, to change and remove them
- \`/rather remove drink tea\`: takes out the one with these words
- \`/rather help\`: tells you how to play, and \`/rather help channel\` tells everyone here
`);

const questions = applecat.setting("questions", { about: "Questions in a game", default: 5, least: 1, most: 20 });
const seconds = applecat.setting("seconds", { about: "Seconds to answer each question", default: 30, least: 10, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 10, least: 0, most: 60 });
const pause = applecat.setting("pause", { about: "Seconds to talk about the answers before the next question", default: 10, least: 3, most: 120 });
const names = applecat.setting("names", { about: "Tell who chose what, and not only how many", default: true });
const mixes = applecat.setting("gross", { about: "Have gross questions in every game, and not only in those of /rather gross", default: false });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says rather help during a game", default: true });

const { count, join } = applecat.phrases;
const longest = 100;

// Two choices, as in "be a cat | be a dog", "be a cat or be a dog", or a whole question. Nothing when it isn't clear which they are.
const parse = text => {
  const plain = applecat.plain(text).replace(/\s+/g, " ").trim().replace(/^would you rather\b[\s,:]*/i, "").replace(/[\s?]+$/, "");
  const choices = plain.split(plain.includes("|") ? "|" : / or /i).map(c => c.trim().replace(/,$/, ""));
  return choices.length === 2 && choices.every(c => c && c.length <= longest) && choices[0].toLowerCase() !== choices[1].toLowerCase() ? choices : null;
};
const textOf = choices => choices.join(" or ");
const same = (one, other) => textOf(one).toLowerCase() === textOf(other).toLowerCase();
const own = store.get("own", []);
let known = [];
let gross = [];
const readFile = async name => (await files.read(name)).split("\n").map(parse).filter(c => c);
let read = async () => {
  if (known.length === 0) {
    [known, gross] = [await readFile("questions.txt"), await readFile("gross.txt")];
  }
};
// Some that weren't asked lately, in any channel, in another order each time.
let choose = (many, isGross) => {
  const all = isGross ? gross : [...known, ...own, ...mixes.value ? gross : []];
  const kept = isGross ? "recent gross" : "recent";
  const recent = store.get(kept, []);
  const shuffled = all.map(choices => ({ choices, at: recent.indexOf(textOf(choices)), by: Math.random() }));
  // What was never asked has -1, so it comes first, and then what was asked longest ago.
  const found = shuffled.sort((a, b) => a.at - b.at || a.by - b.by).slice(0, many).map(q => q.choices);
  const asked = found.map(textOf);
  store.set(kept, [...recent.filter(t => !asked.includes(t)), ...asked].slice(-Math.floor(all.length * 0.75)));
  return found;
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
const wordsOf = ([one, other]) => `Would you rather 1, ${one}, or 2, ${other}?`;
const now = game => game.asked[game.at];

const ask = (where, game, start) => {
  game.votes = new Map();
  game.isOpen = true;
  game.ends = Date.now() + game.seconds * 1000;
  const which = game.asked.length > 1 ? `Question ${game.at + 1} of ${game.asked.length}. ` : "";
  const isSent = where.say(`${start}${which}${wordsOf(now(game))} Say 1 or 2. You have ${count(game.seconds, "second")}`);
  if (warning.value > 0 && warning.value < game.seconds) {
    const left = warning.value;
    later(game, game.seconds - left, where => {
      where.say(`${count(left, "second")} left. 1, ${now(game)[0]}, or 2, ${now(game)[1]}`);
      later(game, left, where => tell(where, game, "Time's up."));
    });
  } else {
    later(game, game.seconds, where => tell(where, game, "Time's up."));
  }

  return isSent;
};

// Those who chose the same more often than any other two. It takes three people to be more alike than others.
const alike = game => {
  const people = [...game.people].filter(([, p]) => p.chosen.size >= 3);
  if (!names.value || people.length < 3) {
    return "";
  }

  const pairs = people.flatMap(([, a], i) => people.slice(i + 1).map(([, b]) => {
    const both = [...a.chosen.keys()].filter(at => b.chosen.has(at));
    return { a, b, both: both.length, equal: both.filter(at => a.chosen.get(at) === b.chosen.get(at)).length };
  })).filter(p => p.both >= 3).sort((p, q) => q.equal / q.both - p.equal / p.both || q.both - p.both);
  const [best, next] = pairs;
  return best && best.equal * 2 > best.both && (!next || best.equal / best.both > next.equal / next.both)
    ? ` ${best.a.nick} and ${best.b.nick} are the most alike, with the same choice ${best.equal} of ${best.both} times.` : "";
};

// Tells what was chosen, and goes on.
const tell = (where, game, start) => {
  game.isOpen = false;
  const isLast = game.at === game.asked.length - 1;
  const votes = [...game.votes.values()];
  game.missed = votes.length > 0 ? 0 : game.missed + 1;
  if (votes.length === 0) {
    const isOver = isLast || game.missed > 1;
    const end = !isOver ? "" : game.asked.length > 1 ? `${isLast ? "" : " again"}, so the game is over` : "";
    if (isOver) {
      drop(game);
    } else {
      later(game, pause.value, where => goOn(where, game));
    }

    return where.say(`${start} Nobody answered${end}.${isLast ? alike(game) : ""}`);
  }

  for (const { key, nick, choice } of votes) {
    const person = game.people.get(key) ?? { chosen: new Map() };
    person.nick = nick;
    person.chosen.set(game.at, choice);
    game.people.set(key, person);
  }

  const part = (choice, hasNames) => {
    const who = votes.filter(v => v.choice === choice).map(v => v.nick);
    const shown = who.length > 8 ? [...who.slice(0, 7), `${who.length - 7} others`] : who;
    return `${choice}, ${now(game)[choice - 1]}: ${who.length === 0 ? "nobody" : hasNames ? join(shown) : count(who.length, "person", "people")}.`;
  };
  const ones = votes.filter(v => v.choice === 1).length;
  const verdict = votes.length < 2 ? "" : ones === 0 || ones === votes.length ? " Everyone agrees!" : ones * 2 === votes.length ? " That's a tie." : ` Most chose ${ones * 2 > votes.length ? 1 : 2}, ${Math.max(ones, votes.length - ones)} of ${votes.length}.`;
  const end = game.asked.length > 1 && isLast ? ` That was the last question.${alike(game)}` : "";
  const text = hasNames => `${start} ${part(1, hasNames)} ${part(2, hasNames)}${verdict}${end}`;
  // One message has room for about 400 letters.
  const full = text(names.value);
  if (isLast) {
    drop(game);
  } else {
    later(game, pause.value, where => goOn(where, game));
  }

  return where.say(full.length > 390 ? text(false) : full);
};
const goOn = (where, game, start = "") => {
  game.at++;
  return ask(where, game, start);
};

// For everyone in the channel, in one message.
const howToPlay = time => `How to play Would You Rather: AppleCat asks which of two things you would rather do or have. Say only 1 or 2. Nobody is right or wrong. There are ${count(time, "second")} to answer, and you can change your mind until then: your last answer counts. Then you all hear ${names.value ? "who chose what" : "how many chose what"}.`;
const helpPage = () => `# How to play Would You Rather

AppleCat asks the channel which of two things people would rather do or have. Nobody is right or wrong.

Say 1 or 2 as an ordinary message, with nothing else in it. Everyone in the channel can answer, you too.

- There are ${count(seconds.value, "second")} for each question. Until then you can change your mind, and your last answer counts.
- Then the channel hears ${names.value ? "who chose what" : "how many chose what"}, and has ${count(pause.value, "second")} to talk about it before the next question.
- When nobody answers twice in a row, the game ends.

## Start a game

- \`/rather\`: asks ${count(questions.value, "question")} in this channel
- \`/rather 10\`: asks 10 questions
- \`/rather gross\`: asks only disgusting ones. Not while people eat! \`/rather gross 10\` asks 10 of them
- \`/rather time 45\`: gives 45 seconds for each question. \`/rather 10 time 45\` does both
- \`/rather ask be a cat or be a dog\`: asks only this one, your own

## During a game

- \`/rather next\`: tells the answers now, or goes on to the next question at once
- \`/rather again\`: tells only you the question, how many answered, and how much time is left
- \`/rather stop\`: ends the game
- \`/rather help channel\`: tells the channel how to play${helps.value ? ". So does anyone there who says: rather help" : ""}

## Questions of your own

- \`/rather add be a cat or be a dog\`: adds it to the ones that games choose from. With an "or" inside a choice, write | between the two
- \`/rather list\`: shows the ones you added, where you can add, change and remove them
- \`/rather remove be a cat\`: takes out the one with these words

## At any time

- \`/set rather.seconds 45\`: changes the time for every game. The page of rather in the settings has the rest
`;

applecat.on("message", ({ where, network, sender, text, kind, isOwn, isHistory, isPublic, isFromBot, relayedBy }) => {
  const game = !isHistory && isPublic ? games.get(where.key) : null;
  if (!game) {
    return;
  }

  const said = applecat.plain(text).trim();
  // Not more than twice in a minute. The game's own timer goes on.
  if (/^\W*rather\s+help\W*$/i.test(said)) {
    if (helps.value && Date.now() - game.helped >= 30_000) {
      game.helped = Date.now();
      applecat.after(0, () => channelOf(game)?.say(howToPlay(game.seconds)));
    }

    return;
  }

  // What someone does, notices, and what bots answer to others are no answers. Everything else is left alone.
  const choice = /^[\s"'(]*(?:(1|one)|2|two)[\s"').!]*$/i.exec(said);
  if (choice && game.isOpen && kind === "message" && (!isFromBot || relayedBy)) {
    const nick = isOwn ? network.nick : sender.name;
    game.votes.set(network.fold(nick), { key: network.fold(nick), nick, choice: choice[1] ? 1 : 2 });
  }
});

// Whoever changes nick is still the same person, who has one answer and the choices from before.
applecat.on("nickChanged", ({ network, oldNick, newNick }) => {
  const [old, key] = [network.fold(oldNick), network.fold(newNick)];
  for (const game of games.values()) {
    if (game.network !== network.key || old === key) {
      continue;
    }

    const vote = game.votes.get(old);
    if (vote) {
      game.votes.delete(old);
      game.votes.set(key, { ...vote, key, nick: newNick });
    }

    const person = game.people.get(old);
    if (person) {
      game.people.delete(old);
      game.people.set(key, { nick: newNick, chosen: new Map([...game.people.get(key)?.chosen ?? [], ...person.chosen]) });
    }
  }
});

const wanted = "with two choices of 100 letters at most, and one \"or\" between them, or a | when a choice has an \"or\" in it";
const howMany = () => `There ${own.length === 1 ? "is" : "are"} ${count(own.length, "question")} of your own`;
const save = () => {
  store.set("own", own);
  mine.rows = rowsOf();
};
const rowsOf = () => own.map(c => ({ key: textOf(c), text: textOf(c), choices: c }));
// Adds one, or puts it in the place of another. Gives a text when that can't be done.
const keep = async (choices, old) => {
  await read();
  if (!choices) {
    return `A question needs two choices of ${longest} letters at most`;
  }

  if ([...known, ...gross, ...own].some(c => c !== old && same(c, choices))) {
    return "That question is in the game already";
  }

  const at = own.indexOf(old);
  own.splice(at < 0 ? own.length : at, at < 0 ? 0 : 1, choices);
  save();
};
const edit = async (title, old) => {
  const answer = await applecat.ask(title, { one: { about: "Would you rather", default: old?.[0] ?? "" }, other: { about: "Or", default: old?.[1] ?? "" } });
  const problem = answer && await keep(parse(`${answer.one.replaceAll("|", " ")} | ${answer.other.replaceAll("|", " ")}`), old);
  if (problem) {
    applecat.speak(problem);
  }
};
const mine = applecat.list("My questions for Would You Rather", {
  empty: "You haven't added any questions. Add makes one, and so does /rather add be a cat or be a dog",
  filter: true,
  several: true,
  buttons: {
    "_Change": { run: ([row]) => edit("Change a question", row.choices) },
    "_Add": { needsRow: false, run: () => edit("Add a question") },
    "_Remove": { run(rows) {
      own.splice(0, own.length, ...own.filter(c => !rows.some(r => r.choices === c)));
      save();
    } },
  },
});

applecat.command("rather", {
  usage: "[gross] [QUESTIONS] [time SECONDS], or ask ONE or OTHER, next, again, stop, add ONE or OTHER, list, remove TEXT, help, or help channel",
  about: "Asks this channel which of two things people would rather do or have. They say 1 or 2, and then hear what the others chose. gross asks only disgusting ones. ask asks only a question of yours, next goes on now, again tells only you the question, and stop ends the game. add keeps a question of yours for later games, list shows yours to add, change or remove them, and remove takes one out. help tells you how to play, or everyone here with help channel",
  complete: ws => ws.length === 1 ? ["gross", "time", "ask", "next", "again", "stop", "add", "list", "remove", "help"] : ws.length === 2 && ws[0].toLowerCase() === "help" ? ["channel"] : null,
  async run(text, where) {
    const [, first, rest] = /^(\S*)\s*([^]*)$/.exec(text.trim());
    const verb = first.toLowerCase();
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Would You Rather", helpPage());
      return;
    }

    if (what === "list") {
      mine.show(rowsOf());
      return;
    }

    if (verb === "add") {
      const choices = parse(rest);
      if (!choices) {
        return `Usage: /rather add be a cat or be a dog, ${wanted}`;
      }

      const problem = await keep(choices);
      if (problem) {
        return problem;
      }

      where.print(`Added: ${wordsOf(choices)} ${howMany()}`);
      return;
    }

    if (verb === "remove") {
      const part = rest.trim().toLowerCase();
      const found = part ? own.filter(c => textOf(c).toLowerCase().includes(part) || c.join(" | ").toLowerCase().includes(part)) : [];
      if (found.length !== 1) {
        return own.length === 0 ? "You haven't added any questions" : found.length > 1 ? `${count(found.length, "question")} of yours have that. Say more of it, or use /rather list` : "Usage: /rather remove TEXT, with some words of a question that you added. /rather list shows them";
      }

      own.splice(own.indexOf(found[0]), 1);
      save();
      where.print(`Removed: ${wordsOf(found[0])} ${howMany()}`);
      return;
    }

    if (where.kind !== "channel") {
      return "Would You Rather is played in a channel";
    }

    const place = where.key;
    const game = games.get(place);
    if (/^(stop|again|next)$/.test(what) && !game) {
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
        where.print(game.isOpen ? `${wordsOf(now(game))} ${count(game.votes.size, "person", "people")} answered. ${count(leftOf(game), "second")} left` : "The next question comes in a moment");
        return;
      case "next":
        // Nobody waits for the answers to a question that is only skipped.
        return !game.isOpen ? goOn(where, game) : game.votes.size > 0 || game.at === game.asked.length - 1 ? tell(where, game, "The answers.") : goOn(where, game, "Skipped. ");
    }

    let asked;
    let time = seconds.value;
    let many = questions.value;
    let isGross = false;
    if (verb === "ask") {
      asked = parse(rest);
      if (!asked) {
        return `Usage: /rather ask be a cat or be a dog, ${wanted}`;
      }
    } else {
      const found = /^(gross\b ?)?(\d{1,4})?(?: ?\btime (\d{1,4}))?$/.exec(what);
      if (!found) {
        return "Usage: /rather, /rather 10 time 45, /rather gross, or /rather ask be a cat or be a dog. /rather help tells more";
      }

      isGross = found[1] !== undefined;
      many = Number(found[2] ?? many);
      time = Number(found[3] ?? time);
      if (many < 1 || many > 20) {
        return "A game can have 1 to 20 questions, such as /rather 10";
      }

      if (time < 10 || time > 300) {
        return "The time for each question can be from 10 to 300 seconds, such as /rather time 45";
      }

      await read();
    }

    if (games.has(place)) {
      return "There is a game here already. /rather stop ends it";
    }

    const started = { place, network: where.network.key, channel: where.name, seconds: time, at: 0, votes: new Map(), people: new Map(), missed: 0, helped: 0, isOpen: false, ends: 0 };
    if (!channelOf(started)) {
      return "You aren't in this channel now";
    }

    started.asked = asked ? [asked] : choose(many, isGross);
    games.set(place, started);
    const isSent = await ask(where, started, asked ? "" : `Would You Rather${isGross ? ", with gross questions" : ""}!${helps.value ? " For help, say: rather help." : ""} `);
    // Nobody can play what they didn't hear of, such as in a channel where you may not speak.
    if (isSent === false && games.get(place) === started) {
      drop(started);
    }

    return isSent;
  },
});
applecat.on("unload", () => games.clear());
