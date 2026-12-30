// Functions for games in a channel: turns, votes, points, cards, and waiting for a lost connection
// @kind library
// @version 1.1.0
// @change 1.1.0 whyWait tells why a move has to wait for the connection
// @change 1.1.0 replaced is called when a change of nick takes the place of another player
// @change 1.1.0 shuffled takes a function for its chance, such as one from a seed
// @change 1.1.0 What the history sends again doesn't change a game
// @change 1.1.0 Tells when you were kicked
// @change 1.0.0 The first version, from what our games had in common
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group For script writers
//
// This does nothing by itself. README.md tells what each function does, and how a script gets them.

// How often a game looks whether the connection is there again, and how many seconds are between.
const [mostTries, between] = [12, 10];
const { count, join } = applecat.phrases;

// Changes a key wherever someone is in a game: a Map or an object by keys, a Set of keys, or a list of things that have one.
const renamed = (all, old, key, nick) => {
  const named = value => {
    if (value !== null && typeof value === "object") {
      if ("key" in value) value.key = key;
      if ("nick" in value) value.nick = nick;
    }

    return value;
  };
  // Who had something under the new nick too, such as from before, has both.
  const both = (one, other) => typeof one === "number" && typeof other === "number" ? one + other
    : typeof one?.points === "number" && typeof other?.points === "number" ? { ...one, points: one.points + other.points } : one;
  if (all instanceof Map) {
    if (all.has(old)) {
      const value = named(all.get(old));
      all.delete(old);
      all.set(key, all.has(key) ? both(value, all.get(key)) : value);
    }
  } else if (all instanceof Set) {
    if (all.delete(old)) all.add(key);
  } else if (Array.isArray(all)) {
    all.filter(one => one?.key === old).forEach(named);
  } else if (all && Object.hasOwn(all, old)) {
    const value = named(all[old]);
    delete all[old];
    all[key] = Object.hasOwn(all, key) ? both(value, all[key]) : value;
  }
};

// Who someone is besides their nick, which another person can have a moment later.
const whoOf = ({ user, host, account }) => ({ user: user ?? null, host: host ?? null, account: account ?? null });
// The same account when there was one, and otherwise the same user and host. What the server didn't tell makes nobody a stranger.
const isSame = (network, was, now, tellsAccounts = false) => {
  if (was.isOwn || now.isOwn) return Boolean(was.isOwn) === Boolean(now.isOwn);
  if (was.account && (now.account || tellsAccounts)) return Boolean(now.account) && network.same(was.account, now.account);
  return ["user", "host"].every(part => !was[part] || !now[part] || was[part].toLowerCase() === now[part].toLowerCase());
};

// The games of one script, by the keys of their channels.
const channelGames = ({
  name, command = applecat.name, calls = [command], help = null, helps = () => true, heard = () => {}, people = [], seats = null, left = null, renamed: changed = null, replaced = null, ended = null, again = null, bridged = true,
}) => {
  const games = new Map();
  const asks = new RegExp(`^\\W*(?:${calls.map(c => c.replace(/[^\p{L}\p{N}]+/gu, "\\s*")).join("|")})\\s+help\\W*$`, "iu");
  const helped = applecat.limit(1, 30);

  const isOn = game => games.get(game.place) === game;
  // The channel, as long as there is anyone to play with there.
  const channelOf = game => {
    const network = applecat.network(game.network);
    const where = network?.isConnected ? network.find(game.channel) : null;
    return where?.person(network.nick) ? where : null;
  };
  const whyWait = game => game.isAlone || channelOf(game) ? null : "You aren't in this channel now";
  const drop = game => {
    applecat.stop(game.timer ?? 0);
    if (isOn(game)) {
      games.delete(game.place);
      ended?.(game);
    }
  };
  // The game can't go on, and only the user is there to hear so.
  const over = (game, why) => {
    if (!isOn(game)) return;
    drop(game);
    const words = `The game of ${name} in ${game.channel} is over, because ${why}.`;
    (applecat.network(game.network)?.find(game.channel) ?? applecat.current)?.print(words, { speak: true });
  };

  // A place belongs to the person who took it, and not to their nick.
  const seatOf = (game, key) => seats ? game[seats]?.find(p => p.key === key) : undefined;
  const here = (game, player) => {
    const where = channelOf(game);
    const person = where?.person(player.nick);
    if (!person || player.isLost) return false;
    const { network } = where;
    const now = network.same(player.nick, network.nick) ? { isOwn: true } : whoOf(person);
    player.who ??= now;
    return isSame(network, player.who, now);
  };
  // Another person has the nick now. The place and its points stay in the game under a key that nobody can have,
  // until the game comes to them and finds nobody there. So the other one can begin anew.
  let strangers = 0;
  const lose = (game, player) => {
    const { key, nick } = player;
    player.isLost = true;
    strangers++;
    people.forEach(what => renamed(game[what], key, `${key} ${strangers}`, nick));
  };
  // Who said the last thing, while the game looks at it.
  let speaker = null;
  const note = ({ game, key, who }) => {
    const player = seatOf(game, key);
    if (player) player.who ??= who;
  };

  const say = (game, sentences) => {
    const where = channelOf(game);
    return where ? Promise.all(applecat.messages(sentences).map(text => where.say(text))).then(sent => sent.every(s => s !== false)) : Promise.resolve(false);
  };
  // Only one player gets it. The user sees nothing of it, unless they are that player.
  const whisper = (game, to, sentences) => {
    const where = channelOf(game);
    const player = where && typeof to === "string" ? seatOf(game, where.network.fold(to)) : to;
    if (!where || (player && !here(game, player))) return Promise.resolve(false);
    const nick = player?.nick ?? to;
    if (where.network.same(nick, where.network.nick)) {
      where.print([sentences].flat().filter(s => s).join(" "), { speak: true });
      return Promise.resolve(true);
    }

    const start = `${name} in ${where.name}: `;
    return Promise.all(applecat.messages(sentences, 360 - start.length).map(text => where.network.whisper(nick, start + text))).then(sent => sent.every(s => s !== false));
  };

  // Connections get lost for a moment. The game looks for some minutes whether this one is there again.
  const wait = (game, run, tries = mostTries) => {
    if (!isOn(game)) return;
    const where = channelOf(game);
    if (where) {
      run(where);
    } else if (tries > 0) {
      game.timer = applecat.after(between, () => wait(game, run, tries - 1));
    } else {
      over(game, "you aren't there any more");
    }
  };
  // One thing at a time comes next in a game. It takes the place of the one before.
  const later = (game, seconds, run, back = run) => {
    if (!isOn(game)) return;
    applecat.stop(game.timer ?? 0);
    game.ends = Date.now() + seconds * 1000;
    game.timer = applecat.after(seconds, () => {
      const where = game.isAlone ? null : channelOf(game);
      if (where || game.isAlone) {
        run(where);
      } else {
        wait(game, back);
      }
    });
  };
  // Time to answer, with some words before it is over: warn gives what to say then, or warnings are several of them, such as
  // [{ left: 15, text: () => "A hint" }]. When the connection was gone at the end nobody could answer, so everyone gets the whole time once more.
  const time = (game, seconds, run, { warning = 0, warn = null, warnings = warn && warning > 0 ? [{ left: warning, text: warn }] : [] } = {}) => {
    const back = () => {
      time(game, seconds, run, { warnings });
      say(game, ["I was away for a moment, and the game goes on.", again?.(game), `There are ${count(seconds, "second")} from now.`]);
    };
    const steps = warnings.filter(w => w.left > 0 && w.left < seconds).sort((a, b) => b.left - a.left);
    const ends = Date.now() + seconds * 1000;
    const go = (left, [step, ...rest]) => {
      later(game, left - (step?.left ?? 0), !step ? run : where => {
        const text = step.text(where);
        if (where && text) where.say(text);
        go(step.left, rest);
      }, back);
      game.ends = ends;
    };
    go(seconds, steps);
  };
  // Such as an answer to someone, which comes after what they said is in the list. The time of the game goes on.
  const soon = (game, run, seconds = 0, lost = () => {}) => {
    const by = speaker?.game === game ? speaker : null;
    return applecat.after(seconds, () => {
      if (!isOn(game)) return;
      const where = channelOf(game);
      if (where) {
        run(where);
        if (by) note(by);
      } else {
        lost();
      }
    });
  };
  const leftOf = game => Math.max(1, Math.ceil((game.ends - Date.now()) / 1000));

  // Why there can't be a game now, or null.
  const whyNot = where => where.kind !== "channel" ? `${name} is played in a channel`
    : games.has(where.key) ? `There is a game here already. /${command} stop ends it`
      : !channelOf({ network: where.network.key, channel: where.name }) ? "You aren't in this channel now" : null;
  // Begins one. first says something to the channel, and gives whether that went out. Without that, nobody knows of the game.
  const begin = async (where, game, first) => {
    const problem = whyNot(where);
    if (problem) return problem;
    Object.assign(game, { place: where.key, network: where.network.key, channel: where.name, ends: 0 });
    games.set(game.place, game);
    let isSent = false;
    try {
      const told = typeof first === "function" ? first(where) : say(game, first);
      note({ game, key: where.network.fold(where.network.nick), who: { isOwn: true } });
      isSent = await told;
    } finally {
      if (isSent === false) drop(game);
    }

    return isSent;
  };

  applecat.on("message", given => {
    const { where, network, sender, text, isOwn, isTalk, relayedBy } = given;
    const game = isTalk ? games.get(where.key) : null;
    if (!game) return;
    const said = applecat.plain(text).trim();
    if (help && asks.test(said)) {
      if (helps() && helped.allows(game.place)) soon(game, () => say(game, help(game)));
      return;
    }

    // Who is behind a bridge can't get a private notice, and has the same nick as someone else, maybe.
    if (relayedBy && !bridged) return;
    const nick = isOwn ? network.nick : sender.name;
    const key = relayedBy ? `${network.fold(relayedBy)} ${network.fold(nick)}` : network.fold(nick);
    const account = given.account ?? (seats && !relayedBy ? where.person(nick)?.account : null) ?? null;
    const who = isOwn ? { isOwn: true } : whoOf({ user: sender.user, host: sender.host, account });
    const player = seatOf(game, key);
    if (player?.who && !isSame(network, player.who, who, network.has("account-tag"))) {
      lose(game, player);
    } else if (player?.who) {
      player.who = { ...who, account: who.account ?? player.who.account };
    }

    speaker = { game, key, who };
    const by = speaker;
    try {
      heard(game, { ...given, text: said, nick, key, account, where, network });
    } finally {
      speaker = null;
    }

    note(by);
  });
  // Someone who stays can get another host or account.
  applecat.on("userChanged", ({ network, before, after, isHistory }) => {
    if (isHistory || !seats) return;
    for (const game of games.values()) {
      const player = game.network === network.key ? seatOf(game, network.fold(after.nick)) : null;
      if (player?.who && !player.who.isOwn && before.host && isSame(network, player.who, whoOf(before))) {
        player.who = whoOf({ ...after, account: after.account ?? (before.account ? null : player.who.account) });
      }
    }
  });
  // Whoever changes nick is still the same person.
  applecat.on("nickChanged", ({ network, oldNick, newNick, isHistory }) => {
    if (isHistory) return;
    const [old, key] = [network.fold(oldNick), network.fold(newNick)];
    for (const game of games.values()) {
      if (game.network !== network.key) continue;
      // Two people can't have one place: a player got the nick of one who left.
      const former = old === key || !seatOf(game, old) ? null : seatOf(game, key);
      if (former) lose(game, former);
      // Only in another way of writing it, it is the same key.
      people.forEach(what => renamed(game[what], old, key, newNick));
      changed?.(game, { old, key, nick: newNick });
      if (former && replaced) {
        say(game, [`${oldNick} is now ${newNick}. The earlier player called ${former.nick} has left the game.`]);
        replaced(game, former);
      }
    }
  });
  const gone = (network, channels, nick, isSelf, why = "you left") => {
    for (const game of [...games.values()]) {
      if (game.network !== network.key || game.isAlone || !channels.some(c => network.same(c, game.channel))) continue;
      if (isSelf) {
        over(game, why);
      } else if (left) {
        const key = network.fold(nick);
        soon(game, where => { if (!where.person(nick)) left(game, { where, nick, key }); });
      }
    }
  };
  applecat.on("parted", ({ network, channel, user, isSelf, isHistory }) => !isHistory && gone(network, [channel], user.nick, isSelf));
  applecat.on("kicked", ({ network, channel, nick, isSelf, isHistory }) => !isHistory && gone(network, [channel], nick, isSelf, "you were kicked"));
  if (left) applecat.on("quit", ({ network, channels, user, isHistory }) => !isHistory && gone(network, Array.from(channels), user.nick, false));
  applecat.on("unload", () => games.clear());

  return Object.assign(games, { isOn, channelOf, whyWait, here, drop, over, say, whisper, later, time, soon, leftOf, whyNot, begin });
};

// ---- Points. They are in an object by the keys of nicks, without what objects bring along, since a nick can be __proto__ too.
const scores = (from = {}) => Object.assign(Object.create(null), from);
const give = (all, key, nick, points = 1) => {
  const total = (all[key]?.points ?? 0) + points;
  if (total > 0) {
    all[key] = { nick, points: total };
  } else {
    delete all[key];
  }

  return Math.max(0, total);
};
const listOf = all => (all instanceof Map ? [...all.values()] : Object.values(all ?? {})).filter(s => s.points > 0).sort((a, b) => b.points - a.points);
// ann 3, bob 2, or nothing when nobody has a point.
const ranked = (all, most = 5) => listOf(all).slice(0, most).map(s => `${s.nick} ${s.points}`).join(", ");
// Who has the most, one or several, for the end of a game.
const winners = all => listOf(all).filter((s, _, them) => s.points === them[0].points).map(s => s.nick);
// Those that stay after a game, for each channel of each network. They are in the script's own store.
const keptScores = (key = "points") => {
  let all = store.get(key, {});
  const upgrade = () => {
    all = applecat.rekey(all, (one, other) => {
      const sum = scores(one);
      for (const [who, { nick, points }] of Object.entries(other)) give(sum, who, nick, points);
      return sum;
    });
    Object.keys(all).forEach(place => { all[place] = scores(all[place]); });
  };
  upgrade();
  applecat.on("ready", upgrade);
  return {
    of: place => all[place] ?? null,
    give(place, who, nick, points = 1) {
      const total = give(all[place] ??= scores(), who, nick, points);
      store.set(key, all);
      return total;
    },
    ranked: (place, most = 5) => ranked(all[place], most),
  };
};

// ---- Chance and cards.
const shuffled = (list, random = Math.random) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const other = Math.floor(random() * (i + 1));
    [all[i], all[other]] = [all[other], all[i]];
  }

  return all;
};
const ranks = Object.freeze(["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"]);
const suits = Object.freeze(["clubs", "diamonds", "hearts", "spades"]);
// 52 cards in no order, or several times as many.
const deck = (decks = 1) => shuffled(Array.from({ length: decks }, () => suits.flatMap(suit => ranks.map(rank => ({ rank, suit })))).flat());
const cardName = ({ rank, suit }, hasSuit = true) => hasSuit ? `${rank} of ${suit}` : rank;
const cardNames = (cards, hasSuits = true) => join(cards.map(c => cardName(c, hasSuits)));
// Whoever comes after someone in a circle, or before them when it goes the other way.
const nextOf = (players, player, isBack = false) => {
  const at = players.indexOf(player);
  return at < 0 ? players[0] : players[(at + (isBack ? players.length - 1 : 1)) % players.length];
};

applecat.provide({ channelGames, scores, give, ranked, winners, keptScores, shuffled, ranks, suits, deck, cardName, cardNames, nextOf });
