// Play the card game Crazy Eights in a channel with /eights, or against AppleCat with /eights alone
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Games
// @apps gui cli
//
// While you have a game on, messages in that channel that are only in, out, draw, pass or a card are for
// the game. The channel is told what is played, and each player gets their own cards in a notice that
// isn't shown to you. It asks no site.

const joining = applecat.setting("joining", { about: "Seconds to join before the cards are dealt", default: 20, least: 5, most: 120 });
const seconds = applecat.setting("seconds", { about: "Seconds for each turn", default: 45, least: 15, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 15, least: 0, most: 60 });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says eights help during a game", default: true });

const { count, join } = applecat.phrases;
const mostPlayers = 6;
const bot = "AppleCat";

const ranks = ["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"];
const suits = ["clubs", "diamonds", "hearts", "spades"];
let shuffle = cards => {
  for (let i = cards.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[other]] = [cards[other], cards[i]];
  }

  return cards;
};
let newDeck = () => shuffle(suits.flatMap(suit => ranks.map(rank => ({ rank, suit }))));
const isWild = card => card.rank === "8";
// The suit of an 8 makes no difference, since whoever plays it chooses one.
const nameOf = card => isWild(card) ? "8" : `${card.rank} of ${card.suit}`;
const sorted = cards => cards.slice().sort((a, b) => suits.indexOf(a.suit) - suits.indexOf(b.suit) || ranks.indexOf(a.rank) - ranks.indexOf(b.rank));
const fits = (game, card) => isWild(card) || card.suit === game.suit || (card.rank === game.top.rank && !isWild(game.top));
const topOf = game => isWild(game.top) ? game.suit : nameOf(game.top);
const neededOf = game => isWild(game.top) ? `${game.suit} or an 8` : `${game.suit}, another ${game.top.rank}, or an 8`;
// The suit that someone has most of, for an 8 played without saying which.
const bestSuit = cards => {
  const many = suit => cards.filter(c => c.suit === suit && !isWild(c)).length;
  return suits.reduce((best, suit) => many(suit) > many(best) ? suit : best);
};
// "Clubs: 3 and 9. Hearts: king." is much shorter to hear than every card with its suit.
const bySuit = cards => {
  const eights = cards.filter(isWild).length;
  return [
    ...suits.map(suit => [suit, sorted(cards).filter(c => c.suit === suit && !isWild(c))]).filter(([, its]) => its.length > 0).map(([suit, its]) => `${suit[0].toUpperCase()}${suit.slice(1)}: ${join(its.map(c => c.rank))}.`),
    eights > 0 ? `${count(eights, "eight")}.` : "",
  ].filter(s => s).join(" ");
};

// What someone means with "7 of hearts", "7h", "queen", "8 spades" or "draw". Nothing when it is only talk.
const parse = text => {
  const said = text.trim().toLowerCase().replace(/^[\s"'(]+|[\s"').!]+$/g, "").replace(/\s+/g, " ").replace(/^play (the |an? )?/, "");
  if (/^(draw|pass)$/.test(said)) {
    return { isDraw: true };
  }

  const suit = "(clubs?|diamonds?|hearts?|spades?|[cdhs])";
  const found = new RegExp(`^(ace|[2-9]|10|jack|queen|king)(?: ?(?:of )?${suit})?$`).exec(said) ?? new RegExp(`^([jqk]) ?(?:of )?${suit}$`).exec(said);
  return found ? { rank: ranks.find(r => r === found[1]) ?? ranks.find(r => r[0] === found[1]), suit: found[2] && suits.find(s => s[0] === found[2][0]) } : null;
};

const games = new Map();
const placeAlone = "alone";
const isPlaying = game => games.get(game.place) === game;
// The channel, as long as there is anyone to play with there.
const channelOf = game => {
  const network = applecat.network(game.network);
  const where = network?.isConnected ? network.find(game.channel) : null;
  return where?.person(network.nick) ? where : null;
};

// The user's own cards, in this window: those that fit come first, and Enter plays one.
let viewed = null;
const youIn = game => game.players.find(p => p.isYou);
const rowsOf = game => {
  const you = isPlaying(game) && game.phase === "play" ? youIn(game) : null;
  if (!you) {
    return [];
  }

  const isTurn = game.turn === you;
  const cards = sorted(you.cards);
  const row = (card, text, suit) => ({ key: `${nameOf(card)} ${suit ?? ""}`, text, card, suit });
  const eights = cards.filter(isWild);
  return !isTurn ? [...cards.filter(c => !isWild(c)), ...eights].map((c, i) => ({ ...row(c, nameOf(c)), key: isWild(c) ? `8 ${i}` : nameOf(c) })) : [
    ...cards.filter(c => !isWild(c) && fits(game, c)).map(c => row(c, nameOf(c))),
    ...eights.slice(0, 1).flatMap(c => suits.map(suit => row(c, `8, and then ${suit}${eights.length > 1 ? `. You have ${eights.length} eights` : ""}`, suit))),
    ...cards.filter(c => !isWild(c) && !fits(game, c)).map(c => row(c, `${nameOf(c)}, doesn't fit`)),
  ];
};
const refresh = game => {
  if (viewed === game) {
    hand.rows = rowsOf(game);
  }
};

const drop = game => {
  applecat.stop(game.timer ?? 0);
  games.delete(game.place);
  game.turn = undefined;
  refresh(game);
};
const later = (game, time, run) => {
  applecat.stop(game.timer ?? 0);
  game.ends = Date.now() + time * 1000;
  game.timer = applecat.after(time, () => channelOf(game) ? run() : drop(game));
};
const leftOf = game => Math.max(1, Math.ceil((game.ends - Date.now()) / 1000));

// Puts sentences into as few messages as they fit into. One has room for about 400 letters.
const pack = sentences => sentences.filter(s => s).reduce((messages, sentence) => {
  if (messages.length > 0 && messages.at(-1).length + sentence.length < 370) {
    messages.push(`${messages.pop()} ${sentence}`);
  } else {
    messages.push(sentence);
  }

  return messages;
}, []);
// Everyone hears this. Alone it is spoken once the move is done, all together.
const tell = (game, sentences) => {
  if (game.isAlone) {
    game.heard.push(...sentences.filter(s => s));
    return true;
  }

  const where = channelOf(game);
  return where ? pack(sentences).map(m => where.say(m))[0] : false;
};
const startOf = "Crazy Eights in ";
// Only this player hears it.
const whisper = (game, player, sentences) => {
  const where = game.isAlone ? null : channelOf(game);
  if (game.isAlone) {
    game.heard.push(...sentences.filter(s => s));
  } else if (where && player.isYou) {
    where.print(sentences.filter(s => s).join(" "), { speak: true });
  } else if (where) {
    pack(sentences).forEach(m => where.network.send("NOTICE", player.nick, `${startOf}${where.name}: ${m}`));
  }
};
const speakNow = game => {
  if (game.heard?.length > 0) {
    applecat.speak(game.heard.splice(0).join(" "));
  }
};

const youOr = (game, player, one, you) => game.isAlone && player.isYou ? `You ${you}` : `${player.nick} ${one}`;
const nextOf = (game, player) => game.players[(game.players.indexOf(player) + 1) % game.players.length];
const remove = (game, player) => {
  game.used.push(...player.cards);
  player.cards = [];
  game.players = game.players.filter(p => p !== player);
};
// A card from the deck, which is made again of what was played when it is empty. Nothing when all are in people's hands.
const take = (game, player) => {
  if (game.deck.length === 0) {
    game.deck = shuffle(game.used.splice(0));
  }

  const card = game.deck.shift();
  if (card) {
    player.cards.push(card);
    game.stuck = 0;
  } else {
    game.stuck++;
  }

  return card;
};
const put = (game, player, card, suit) => {
  player.cards.splice(player.cards.indexOf(card), 1);
  game.used.push(game.top);
  game.top = card;
  game.suit = isWild(card) ? suit ?? bestSuit(player.cards) : card.suit;
  game.stuck = 0;
  const what = isWild(card) ? `an 8 and ${game.isAlone && player.isYou ? "choose" : "chooses"} ${game.suit}` : nameOf(card);
  return `${youOr(game, player, "plays", "play")} ${what}${player.cards.length > 0 ? `, with ${count(player.cards.length, "card")} left` : ""}.`;
};
const win = (game, player, news) => {
  if (game.isAlone) {
    score.played++;
    score.won += player.isYou ? 1 : 0;
  }

  const told = tell(game, [...news, `${youOr(game, player, "wins", "win")}!`, game.isAlone ? `You have won ${score.won} of ${count(score.played, "game")}.` : ""]);
  drop(game);
  return told;
};
const score = { played: 0, won: 0 };

const botMoves = (game, player) => {
  const choose = cards => {
    const suit = bestSuit(player.cards);
    const good = cards.filter(c => fits(game, c) && !isWild(c));
    return good.find(c => c.suit === suit) ?? good[0] ?? cards.find(isWild);
  };
  const card = choose(player.cards);
  if (card) {
    return put(game, player, card);
  }

  const drawn = take(game, player);
  return drawn && fits(game, drawn) ? `${player.nick} takes a card. ${put(game, player, drawn)}` : `${player.nick} ${drawn ? "takes a card and passes" : "can't take a card, and passes"}.`;
};

// Goes on with this player, past AppleCat and those who are gone.
const goOn = (game, news, next) => {
  for (let player = next; ;) {
    if (game.players.length === 1) {
      return win(game, game.players[0], news);
    }

    if (game.players.every(p => p.isBot)) {
      const told = tell(game, [...news, "Nobody is left, so the game is over."]);
      drop(game);
      return told;
    }

    // All cards are in people's hands, and nobody could play.
    if (game.stuck >= game.players.length) {
      const best = game.players.reduce((one, other) => other.cards.length < one.cards.length ? other : one);
      return win(game, best, [...news, `Nobody can go on. ${youOr(game, best, "has", "have")} the fewest cards.`]);
    }

    const after = nextOf(game, player);
    if (!game.isAlone && !player.isBot && !channelOf(game)?.person(player.nick)) {
      news.push(`${player.nick} is gone.`);
      remove(game, player);
    } else if (player.isBot) {
      news.push(botMoves(game, player));
      if (player.cards.length === 0) {
        return win(game, player, news);
      }
    } else {
      return ask(game, player, news);
    }

    player = after;
  }
};
const ask = (game, player, news) => {
  game.turn = player;
  player.hasDrawn = false;
  wait(game);
  const told = tell(game, [...news, game.isAlone ? `Your turn on ${topOf(game)}.` : `${player.nick}, your turn on ${topOf(game)}.`]);
  whisper(game, player, handOf(game, player));
  refresh(game);
  return told;
};
const handOf = (game, player) => {
  const good = sorted(player.cards.filter(c => fits(game, c) && !isWild(c)));
  const eights = player.cards.filter(isWild);
  const many = good.length + eights.length;
  if (game.isAlone) {
    return [many === 0 ? "None of your cards fits, so draw." : player.cards.length === 1 ? "Your last card fits." : `${many} of your ${count(player.cards.length, "card")} ${many === 1 ? "fits" : "fit"}.`];
  }

  return many === 0 ? [`None of your cards fits ${topOf(game)}. Say draw.`, bySuit(player.cards)] : [
    `You can play ${join([...good.map(nameOf), ...eights.map(nameOf)])}.`,
    many < player.cards.length ? `The others don't fit. ${bySuit(player.cards.filter(c => !fits(game, c)))}` : "",
  ];
};
const wait = game => {
  if (game.isAlone) {
    return;
  }

  const end = () => missed(game);
  if (warning.value > 0 && warning.value < game.seconds) {
    const left = warning.value;
    later(game, game.seconds - left, () => {
      tell(game, [`${game.turn.nick}, ${count(left, "second")} left. Play a card, or say ${game.turn.hasDrawn ? "pass" : "draw"}.`]);
      later(game, left, end);
    });
  } else {
    later(game, game.seconds, end);
  }
};
// Who doesn't answer takes a card like everyone who can't play, and is out the second time.
const missed = game => {
  const player = game.turn;
  const after = nextOf(game, player);
  player.missed++;
  if (player.missed > 1) {
    remove(game, player);
    return goOn(game, [`${player.nick} didn't answer again, and leaves the game.`], after);
  }

  const card = player.hasDrawn ? null : take(game, player);
  if (card) {
    whisper(game, player, [`You didn't answer in time, and get ${nameOf(card)}.`]);
  }

  return goOn(game, [`${player.nick} didn't answer${card ? ", takes a card" : ""} and passes.`], after);
};

const draw = game => {
  const player = game.turn;
  player.missed = 0;
  if (player.hasDrawn) {
    return goOn(game, [`${youOr(game, player, "passes", "pass")}.`], nextOf(game, player));
  }

  const card = take(game, player);
  if (!card) {
    return goOn(game, [`${youOr(game, player, "can't take a card, and passes", "can't take a card, and pass")}.`], nextOf(game, player));
  }

  if (fits(game, card)) {
    player.hasDrawn = true;
    wait(game);
    const told = game.isAlone || tell(game, [`${player.nick} takes a card.`]);
    whisper(game, player, [`You get ${nameOf(card)}, which fits. ${game.isAlone ? "Play it or another one, or choose Draw or pass to keep it." : `Say ${isWild(card) ? "8 and a suit" : nameOf(card)} to play it, or pass to keep it.`}`]);
    refresh(game);
    return told;
  }

  if (!game.isAlone) {
    whisper(game, player, [`You get ${nameOf(card)}, which doesn't fit.`]);
  }

  return goOn(game, [game.isAlone ? `You get ${nameOf(card)}, which doesn't fit, so you pass.` : `${player.nick} takes a card and passes.`], nextOf(game, player));
};
const play = (game, card, suit) => {
  const player = game.turn;
  player.missed = 0;
  const news = [put(game, player, card, suit)];
  return player.cards.length === 0 ? win(game, player, news) : goOn(game, news, nextOf(game, player));
};
// Does what the one whose turn it is said. Gives a text when it can't be done.
const move = (game, { isDraw, rank, suit }) => {
  if (isDraw) {
    return void draw(game);
  }

  const its = game.turn.cards.filter(c => c.rank === rank && (rank === "8" || !suit || c.suit === suit));
  const wanted = rank === "8" || !suit ? rank : `${rank} of ${suit}`;
  if (its.length === 0) {
    return `You don't have ${/^(ace|8)$/.test(wanted) ? "an" : suit && rank !== "8" ? "the" : "a"} ${wanted}`;
  }

  const good = its.filter(c => fits(game, c));
  return good.length === 0 ? `${join(its.map(nameOf))} ${its.length === 1 ? "doesn't" : "don't"} fit. It takes ${neededOf(game)}`
    : good.length > 1 && rank !== "8" ? `Which one, ${good.map(nameOf).join(" or ")}?`
    : void play(game, good[0], suit);
};

const seat = (game, key, nick, more) => {
  if (!game.players.some(p => p.key === key)) {
    if (game.players.length >= mostPlayers) {
      return false;
    }

    game.players.push({ key, nick, cards: [], missed: 0, hasDrawn: false, isYou: false, isBot: false, ...more });
  }

  return true;
};
const deal = game => {
  const news = [];
  if (!game.isAlone) {
    game.players = game.players.filter(p => channelOf(game)?.person(p.nick));
  }

  if (game.players.length === 0) {
    const told = tell(game, ["Nobody plays, so the game is over."]);
    drop(game);
    return told;
  }

  if (game.players.length === 1) {
    seat(game, "", bot, { isBot: true });
    news.push(game.isAlone ? "" : `Nobody else joined, so ${bot} plays too.`);
  }

  game.phase = "play";
  game.deck = newDeck();
  const many = game.players.length === 2 ? 7 : 5;
  for (const player of game.players) {
    player.cards = game.deck.splice(0, many);
  }

  // The first card isn't an 8, since nobody would have chosen its suit.
  [game.top] = game.deck.splice(game.deck.findIndex(c => !isWild(c)), 1);
  game.suit = game.top.suit;
  const others = game.players.filter(p => !p.isBot && p !== game.players[0]);
  news.push(`${game.isAlone ? "You and AppleCat each have" : `${join(game.players.map(p => p.nick))} each have`} ${count(many, "card")}. The first card is ${nameOf(game.top)}.`);
  // Everyone can think already while the first one plays.
  others.forEach(p => whisper(game, p, ["Your cards.", bySuit(p.cards)]));
  return goOn(game, news, game.players[0]);
};

const hand = applecat.list("Crazy Eights, your cards", {
  empty: "There is no game now. New game starts one against AppleCat",
  buttons: {
    "_Play": { run: row => mine(game => {
      const problem = move(game, { rank: row.card.rank, suit: row.suit ?? row.card.suit });
      if (problem) {
        applecat.speak(problem);
      }
    }) },
    "_Draw or pass": { needsRow: false, run: () => mine(draw) },
    "_What is going on": { needsRow: false, run: () => applecat.speak(viewed && isPlaying(viewed) ? stateOf(viewed) : "There is no game now") },
    "_New game": { needsRow: false, run() {
      if (viewed && !viewed.isAlone && isPlaying(viewed)) {
        applecat.speak("The game in the channel isn't over");
      } else {
        begin();
      }
    } },
  },
});
// Does something with the game in the window, when it is the user's turn there.
const mine = run => {
  const game = viewed && isPlaying(viewed) ? viewed : null;
  if (!game?.turn?.isYou) {
    applecat.speak(game ? "It isn't your turn" : "There is no game now. New game starts one against AppleCat");
    return;
  }

  run(game);
  speakNow(game);
};
const view = game => {
  viewed = game;
  hand.show(rowsOf(game));
};
const begin = () => {
  const game = { place: placeAlone, isAlone: true, heard: [], players: [], used: [], stuck: 0 };
  games.set(placeAlone, game);
  seat(game, "you", "You", { isYou: true });
  deal(game);
  view(game);
  // The window says its own name first.
  applecat.after(1, () => speakNow(game));
};

const stateOf = game => {
  if (game.phase !== "play") {
    return `${game.players.length === 0 ? "Nobody has joined yet" : `${join(game.players.map(p => p.nick))} ${game.players.length === 1 ? "plays" : "play"}`}. The cards come in ${count(leftOf(game), "second")}`;
  }

  const you = youIn(game);
  return [
    `${isWild(game.top) ? `An 8 is on top, and it takes ${game.suit}` : `${nameOf(game.top)} is on top`}.`,
    `${join(game.players.map(p => `${youOr(game, p, "has", "have")} ${count(p.cards.length, "card")}`))}.`,
    game.turn === you ? "It's your turn." : `It is ${game.turn.nick}'s turn.`,
    you ? `Your cards. ${bySuit(you.cards)}` : "",
  ].filter(s => s).join(" ");
};

// For everyone in the channel, in one message.
const howToPlay = time => `How to play Crazy Eights: get rid of all your cards. You get them in a private notice. On your turn, say a card with the suit or the number of the last one, such as 7 of hearts or 7h. An 8 always fits, and chooses the suit: 8 spades. If nothing fits, say draw. You have ${count(time, "second")}. Say in to join before the cards come, or out to leave.`;
const helpPage = () => `# How to play Crazy Eights

Be the first to get rid of all your cards.

- With two players everyone gets 7 cards, and with more 5. Only you know your own.
- One card lies on the table. On your turn, put one of yours on it that has the same suit or the same number. On the 7 of hearts goes any heart, and any 7.
- An 8 fits on everything. Whoever plays it chooses the suit that comes next.
- When you can't play, or don't want to, take a card. If it fits you can play it at once, or pass.
- Whoever has no cards left wins.

## Against AppleCat

- \`/eights alone\`: opens a window with your cards. Nobody else sees it, and it works anywhere

The cards that fit come first. Enter plays the one you are at. An 8 is there four times, once for each suit you can choose. Draw or pass takes a card, and What is going on tells you the last card and who has how many.

## In a channel

- \`/eights\`: starts a game in this channel. You are in it. When nobody else joins, AppleCat plays too
- \`/eights time 60\`: gives 60 seconds for each turn
- \`/eights cards\`: opens the window with your cards for this game too, so that you can play with Enter

People say these as ordinary messages, with nothing else in them. You can too.

- in: join, before the cards come. There is room for ${mostPlayers}
- 7 of hearts, 7 hearts or 7h: play that card. 7 is enough when only one of yours fits
- 8 spades: play an 8, and choose spades. With only 8, AppleCat chooses what you have most of
- draw: take a card. pass: keep the card you took
- out: leave the game

Who doesn't answer in ${count(seconds.value, "second")} takes a card, and the second time leaves the game. The others get their cards in a private notice, and AppleCat doesn't show you those.

## During a game

- \`/eights play 7 of hearts\` and \`/eights draw\`: the same as saying it
- \`/eights next\`: deals the cards now, or goes on when someone doesn't answer
- \`/eights again\`: tells only you the last card, your cards, and whose turn it is
- \`/eights stop\`: ends the game
- \`/eights help channel\`: tells the channel how to play${helps.value ? ". So does anyone there who says: eights help" : ""}
`;

applecat.on("message", ({ where, network, sender, text, kind, isOwn, isHistory, isPublic, isFromBot, relayedBy }) => {
  // The cards of the others, on their way to them. The user plays too, and shouldn't see them.
  if (isOwn && kind === "notice" && text.startsWith(startOf)) {
    return false;
  }

  const game = !isHistory && isPublic ? games.get(where.key) : null;
  if (!game) {
    return;
  }

  const said = applecat.plain(text).trim();
  // Not more than twice in a minute. The game's own timer goes on.
  if (/^\W*eights\s+help\W*$/i.test(said)) {
    if (helps.value && Date.now() - game.helped >= 30_000) {
      game.helped = Date.now();
      applecat.after(0, () => tell(game, [howToPlay(game.seconds)]));
    }

    return;
  }

  // What someone does, notices, and what bots answer to others are no moves. Everything else is left alone.
  const word = /^[\s"'(]*(in|out)[\s"').!]*$/i.exec(said)?.[1].toLowerCase();
  const wanted = word ? null : parse(said);
  if ((!word && !wanted) || kind !== "message" || (isFromBot && !relayedBy)) {
    return;
  }

  const nick = isOwn ? network.nick : sender.name;
  const key = network.fold(nick);
  // The answer comes after the message.
  applecat.after(0, () => {
    if (isPlaying(game) && channelOf(game)) {
      act(game, word, wanted, { key, nick, isYou: isOwn });
    }
  });
});
const act = (game, word, wanted, { key, nick, isYou }) => {
  const player = game.players.find(p => p.key === key);
  if (word === "in") {
    if (game.phase === "join" && !seat(game, key, nick, { isYou }) && !game.toldFull) {
      game.toldFull = true;
      tell(game, [`There is room for ${count(mostPlayers, "player")}, and they are all here.`]);
    }
  } else if (word === "out" && player) {
    const next = game.turn === player ? nextOf(game, player) : game.turn;
    remove(game, player);
    if (game.phase === "play" && (next !== game.turn || game.players.length === 1 || game.players.every(p => p.isBot))) {
      goOn(game, [`${nick} leaves the game.`], next);
    } else if (game.phase === "play") {
      tell(game, [`${nick} leaves the game.`]);
    }

    refresh(game);
  } else if (wanted && player && player === game.turn) {
    const problem = move(game, wanted);
    if (problem) {
      whisper(game, player, [`${problem}${/\?$/.test(problem) ? "" : "."}`]);
    }
  }
};

// Whoever changes nick keeps their cards.
applecat.on("nickChanged", ({ network, oldNick, newNick }) => {
  const [old, key] = [network.fold(oldNick), network.fold(newNick)];
  for (const game of games.values()) {
    const player = game.network === network.key ? game.players.find(p => p.key === old && !p.isBot) : null;
    if (player) {
      Object.assign(player, { key, nick: newNick });
    }
  }
});

applecat.command("eights", {
  usage: "[time SECONDS], or alone, cards, play CARD, draw, next, again, stop, help, or help channel",
  about: "Plays the card game Crazy Eights in this channel. People say in to join, and get their cards in a private notice. On their turn they say a card with the suit or number of the last one, or draw. Whoever has no cards left wins. alone plays it against AppleCat, in a window. cards opens your cards in that window, play and draw are your own turn, next deals now or goes on without an answer, again tells only you how it stands, and stop ends the game. help tells you how to play, or everyone here with help channel",
  complete: ws => ws.length === 1 ? ["alone", "cards", "play", "draw", "next", "again", "stop", "time", "help"] : ws.length === 2 && ws[0].toLowerCase() === "help" ? ["channel"] : null,
  async run(text, where) {
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Crazy Eights", helpPage());
      return;
    }

    if (what === "alone") {
      const game = games.get(placeAlone);
      if (game) {
        view(game);
        applecat.after(1, () => applecat.speak(stateOf(game)));
      } else {
        begin();
      }

      return;
    }

    const place = where.key;
    const game = games.get(place);
    if (/^(play .*|draw|pass)$/.test(what)) {
      const its = game && youIn(game) ? game : games.get(placeAlone);
      const wanted = parse(what);
      const problem = !its ? "There is no game here" : !wanted ? "Usage: /eights play 7 of hearts, or /eights play 8 spades" : !its.turn?.isYou ? "It isn't your turn" : move(its, wanted);
      if (its) {
        speakNow(its);
      }

      return problem;
    }

    if (where.kind !== "channel") {
      return "This is for a channel. /eights alone is against AppleCat, and works anywhere";
    }

    if (/^(cards|stop|again|next)$/.test(what) && !game) {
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
        where.print(stateOf(game));
        return;
      case "cards":
        if (game.phase !== "play" || !youIn(game)) {
          return game.phase === "play" ? "You aren't in this game" : "The cards haven't come yet";
        }

        view(game);
        return;
      case "next":
        return game.phase === "play" ? missed(game) : deal(game);
    }

    const found = /^(?:time (\d{1,4}))?$/.exec(what);
    if (!found) {
      return "Usage: /eights, /eights time 60, or /eights alone. /eights help tells more";
    }

    const time = Number(found[1] ?? seconds.value);
    if (time < 15 || time > 300) {
      return "The time for each turn can be from 15 to 300 seconds, such as /eights time 60";
    }

    if (game) {
      return "There is a game here already. /eights stop ends it";
    }

    const { network } = where;
    const started = { place, network: network.key, channel: where.name, seconds: time, phase: "join", players: [], used: [], stuck: 0, helped: 0, toldFull: false, ends: 0 };
    if (!channelOf(started)) {
      return "You aren't in this channel now";
    }

    seat(started, network.fold(network.nick), network.nick, { isYou: true });
    games.set(place, started);
    later(started, joining.value, () => deal(started));
    const isSent = await where.say(`Crazy Eights! Be the first to get rid of all your cards. Say in to join ${network.nick}. The cards come in ${count(joining.value, "second")}.${helps.value ? " For help, say: eights help." : ""}`);
    // Nobody can play what they didn't hear of, such as in a channel where you may not speak.
    if (isSent === false && games.get(place) === started) {
      drop(started);
    }

    return isSent;
  },
});
applecat.on("unload", () => games.clear());
