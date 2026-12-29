// Play the card game Crazy Eights in a channel with /eights, or against AppleCat with /eights alone
// @version 1.1.0
// @change 1.1.0 /help script eights tells how to use it, with examples of its command and settings
// @change 1.0.1 Whoever writes one wrong move after another gets an answer every four seconds at most
// @change 1.0.1 The list of your cards no longer offers all eights together when only a 2 can be played
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games
// @apps gui cli
//
// While you have a game on, messages in that channel that are only in, out, draw, pass or a card are for
// the game. The channel is told what is played, and each player gets their own cards in a notice that
// isn't shown to you. It asks no site.

applecat.help(`
While a game is on, messages in that channel that are only in, out, draw, pass or a card are moves. The private notices with cards are sent by you. AppleCat doesn't show you those, since you play too.
- \`/set eights.seconds 60\`: gives everyone a minute for each turn
- \`/set eights.queens on\`: after a queen the next one misses a turn, in all your games. The other extra rules are settings too
- \`/set eights.points 100\`: always plays rounds, until someone has 100 points
- \`/set eights.helps off\`: says nothing when someone in the channel asks for eights help
See: blackjack, wordchain, trivia

## /eights
The channel is told what is played, whose turn it is and who won. People play a card by saying it, such as 7 of hearts or 7h. After an 8 comes the suit that they choose, as in 8 spades. Up to 6 people can play, and when nobody joins, AppleCat plays against you. Who doesn't answer in time takes a card, and the second time leaves the game.
The words for extra rules are called like their settings, but together is the setting several. chain is together and twos, and points plays until 100, unless that setting has another number. What you type after /eights is only for this game.
- \`/eights\`: starts a game here. The others say in to join
- \`/eights alone\`: plays against AppleCat, anywhere, also when you aren't connected
- \`/eights alone all\`: the same with every extra rule
- \`/eights chain queens time 60\`: starts one here with some rules, and 60 seconds for each turn
- \`/eights time 90\`: during a game, changes its time. \`/eights time 0\` is no limit
- \`/eights pass 20 warning 5\`: 20 seconds to play or pass after drawing, and people are told when 5 are left
- \`/eights cards\`: opens your cards, to choose one there
- \`/eights play 7 of hearts\`: plays it on your turn, the same as saying it. \`/eights play 8 spades\` chooses spades
- \`/eights play all 7\`: plays every 7 you have, in a game with the rule together
- \`/eights draw\`: takes a card, or passes after you took one
- \`/eights last\`: says last card for you, in a game with the rule calling
- \`/eights next\`: deals now, or goes on without someone who doesn't answer
- \`/eights again\`: tells only you what is on the table, your cards and whose turn it is
- \`/eights stop\`: ends the game
- \`/eights help\`: opens the rules, and \`/eights help channel\` tells them to everyone here
`);

const joining = applecat.setting("joining", { about: "Seconds to join before the cards are dealt", default: 20, least: 5, most: 300 });
const seconds = applecat.setting("seconds", { about: "Seconds for each turn, or 0 for no limit", default: 45, least: 0, most: 600 });
const passing = applecat.setting("passing", { about: "Seconds to play or pass after drawing a card that fits, or 0 for as long as a turn", default: 0, least: 0, most: 600 });
const pause = applecat.setting("pause", { about: "Seconds between the rounds of a game for points", default: 10, least: 5, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 15, least: 0, most: 300 });
const several = applecat.setting("several", { about: "Let people play all their cards with the same number at once", default: false });
const twos = applecat.setting("twos", { about: "After a 2, the next one takes 2 cards or plays a 2 too, and then the one after takes 4", default: false });
const queens = applecat.setting("queens", { about: "After a queen, the next one misses a turn", default: false });
const aces = applecat.setting("aces", { about: "After an ace, the game goes the other way around", default: false });
const drawing = applecat.setting("drawing", { about: "Who draws takes cards until one fits", default: false });
const calling = applecat.setting("calling", { about: "Who has one card left has to say last card before playing it, or takes 2 cards", default: false });
const nasty = applecat.setting("nasty", { about: "After the queen of spades, the next one takes 5 cards", default: false });
const points = applecat.setting("points", { about: "Play rounds until someone has this many points, or 0 for one round", default: 0, least: 0, most: 1000 });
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
// While cards are waiting to be taken, only another 2 passes them on.
const fits = (game, card) => game.penalty > 0 ? card.rank === "2" && !game.isNasty : isWild(card) || card.suit === game.suit || (card.rank === game.top.rank && !isWild(game.top));
const tableOf = game => isWild(game.top) ? `An 8 is on top, and it takes ${game.suit}.` : `${nameOf(game.top)} is on top.`;
const topOf = game => isWild(game.top) ? game.suit : nameOf(game.top);
const neededOf = game => game.penalty > 0 ? "a 2" : isWild(game.top) ? `${game.suit} or an 8` : `${game.suit}, another ${game.top.rank}, or an 8`;
// The suit that someone has most of, for an 8 played without saying which.
const bestSuit = cards => {
  const many = suit => cards.filter(c => c.suit === suit && !isWild(c)).length;
  return suits.reduce((best, suit) => many(suit) > many(best) ? suit : best);
};
// Cards with the same number go together when one that fits comes first. These can be the last one, whose suit counts.
const endings = (game, cards) => cards.filter(c => cards.some(other => other !== c && fits(game, other)));
const arranged = (game, cards, last) => {
  const first = cards.find(c => c !== last && fits(game, c));
  return [first, ...cards.filter(c => c !== first && c !== last), last];
};
// All that someone has of a number, with the best suit last. Nothing when they can't go together.
const together = (game, hand, rank) => {
  const cards = hand.filter(c => c.rank === rank);
  const others = hand.filter(c => c.rank !== rank && !isWild(c));
  const many = card => others.filter(c => c.suit === card.suit).length;
  const ends = endings(game, cards);
  return ends.length > 0 ? arranged(game, cards, ends.reduce((best, card) => many(card) > many(best) ? card : best)) : null;
};
// "Clubs: 3 and 9. Hearts: king." is much shorter to hear than every card with its suit.
const bySuit = cards => {
  const eights = cards.filter(isWild).length;
  return [
    ...suits.map(suit => [suit, sorted(cards).filter(c => c.suit === suit && !isWild(c))]).filter(([, its]) => its.length > 0).map(([suit, its]) => `${suit[0].toUpperCase()}${suit.slice(1)}: ${join(its.map(c => c.rank))}.`),
    eights > 0 ? `${count(eights, "eight")}.` : "",
  ].filter(s => s).join(" ");
};

// What someone means with "7 of hearts", "7h", "queen", "8 spades", "7h 7c", "all 7" or "draw". Nothing when it is only talk.
const suitPattern = "(clubs?|diamonds?|hearts?|spades?|[cdhs])";
const rankPattern = "(ace|[2-9]|10|jack|queen|king)";
const cardPattern = `(?:${rankPattern}(?: ?(?:of )?${suitPattern})?|([jqk]) ?(?:of )?${suitPattern})`;
const rankOf = text => ranks.find(r => r === text) ?? ranks.find(r => r[0] === text);
const suitOf = text => text && suits.find(s => s[0] === text[0]);
const parse = text => {
  const said = text.trim().toLowerCase().replace(/^[\s"'(]+|[\s"').!]+$/g, "").replace(/\s+/g, " ").replace(/^play (the |an? )?/, "");
  if (/^(draw|pass)$/.test(said)) {
    return { isDraw: true };
  }

  if (said === "last card") {
    return { isLast: true };
  }

  // "7h, last card" does both.
  const both = /^(.+?)[,.!]? (?:and )?last card$/.exec(said);
  if (both) {
    const card = parse(both[1]);
    return card?.rank ? { ...card, saysLast: true } : null;
  }

  const all = new RegExp(`^all (?:my |the )?${rankPattern}s?(?: (?:and |then )*${suitPattern})?$`).exec(said);
  if (all) {
    return { rank: rankOf(all[1]), suit: suitOf(all[2]), isAll: true };
  }

  const cards = [];
  const row = said.replace(/ ?(?:[,+&]| and | then ) ?/g, " ").replace(/\s+/g, " ");
  const next = new RegExp(`${cardPattern}(?: |$)`, "y");
  while (next.lastIndex < row.length) {
    const found = next.exec(row);
    if (!found) {
      return null;
    }

    cards.push({ rank: rankOf(found[1] ?? found[3]), suit: suitOf(found[2] ?? found[4]) });
  }

  // "10 9 8" is someone counting, and no cards.
  const isTalk = cards.length === 0 || (cards.some(c => c.rank !== cards[0].rank) && cards.some(c => !c.suit));
  return isTalk ? null : cards.length === 1 ? cards[0] : { ...cards.at(-1), cards };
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
    ...(game.rules.several ? ranks : []).flatMap(rank => {
      const its = cards.filter(c => c.rank === rank);
      return rank === "8" ? its.length < 2 || !fits(game, its[0]) ? [] : suits.map(suit => ({ key: `all 8 ${suit}`, text: `All ${its.length} eights, and then ${suit}`, cards: its, suit }))
        : endings(game, its).map(last => ({ key: `all ${nameOf(last)}`, text: `Together: ${join(arranged(game, its, last).map(nameOf))}`, cards: arranged(game, its, last), suit: last.suit }));
    }),
    ...eights.filter(c => fits(game, c)).slice(0, 1).flatMap(c => suits.map(suit => row(c, `8, and then ${suit}${eights.length > 1 ? `. You have ${eights.length} eights` : ""}`, suit))),
    ...cards.filter(c => !fits(game, c)).map((c, i) => isWild(c) ? { ...row(c, "8, doesn't fit"), key: `8 no ${i}` } : row(c, `${nameOf(c)}, doesn't fit`)),
  ];
};
// What is on the table and what happened, below the cards, for who reads it and doesn't only hear it. In a channel the messages tell the rest.
const shownOf = game => {
  const news = game.isAlone ? game.heard.length > 0 ? game.heard.join(" ") : game.last : "";
  const isOn = isPlaying(game) && game.phase === "play";
  return [
    ...rowsOf(game),
    ...(isOn ? [{ key: "table", text: `${tableOf(game)} ${join(game.players.filter(p => !p.isYou).map(p => `${p.nick} has ${count(p.cards.length, "card")}`))}.` }] : []),
    ...(news ? [{ key: "news", text: news }] : []),
  ];
};
const refresh = game => {
  if (viewed === game) {
    hand.rows = shownOf(game);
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
// The words for a time in the command, and what each may be. Nobody can play in less than 5 seconds.
const timeWords = { time: seconds, pass: passing, join: joining, pause, warning };
const canBeZero = ["time", "pass", "warning"];
const timesOf = () => Object.fromEntries(Object.entries(timeWords).map(([word, setting]) => [word, setting.value > 0 && word !== "warning" ? Math.max(5, setting.value) : setting.value]));
const wrongTime = (word, value) => {
  const most = word === "time" || word === "pass" ? 600 : 300;
  return value > most || (value < 5 && word !== "warning" && !(value === 0 && canBeZero.includes(word))) ? `${word} can be from ${word === "warning" ? 0 : 5} to ${most} seconds${canBeZero.includes(word) && word !== "warning" ? ", or 0" : ""}` : null;
};
const leftOf = game => Math.max(1, Math.ceil((game.ends - Date.now()) / 1000));

// A sentence with many cards can be longer than a message, and goes on in the next one after a space.
const partsOf = (sentence, room) => {
  const parts = [];
  let rest = sentence;
  while (rest.length > room) {
    const end = rest.lastIndexOf(" ", room);
    parts.push(rest.slice(0, end > 0 ? end : room));
    rest = rest.slice(end > 0 ? end + 1 : room);
  }

  return [...parts, rest];
};
// Puts sentences into as few messages as they fit into. One has room for about 400 letters.
const pack = (sentences, room = 370) => sentences.filter(s => s).flatMap(s => partsOf(s, room)).reduce((messages, sentence) => {
  if (messages.length > 0 && messages.at(-1).length + sentence.length < room) {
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
    // The server cuts off what is too long, and the name of the channel takes room too.
    const start = `${startOf}${where.name}: `;
    pack(sentences, 360 - start.length).forEach(m => where.network.send("NOTICE", player.nick, `${start}${m}`));
  }
};
// What someone did wrong. Not again and again, so that nobody can make you flood the network with answers.
const correct = (game, player, problem) => {
  const text = `${problem}${/\?$/.test(problem) ? "" : "."}`;
  const wait = (player.told ?? 0) + 4_000 - Date.now();
  if (game.isAlone || player.isYou || wait <= 0) {
    player.told = Date.now();
    whisper(game, player, [text]);
    return;
  }

  // Only the last one is told when it is time.
  if (!player.problem) {
    applecat.after(wait / 1000, () => {
      const last = player.problem;
      player.problem = null;
      if (last && games.get(game.place) === game && game.players.includes(player)) {
        player.told = Date.now();
        whisper(game, player, [last]);
      }
    });
  }

  player.problem = text;
};
const speakNow = game => {
  if (game.heard?.length > 0) {
    game.last = game.heard.splice(0).join(" ");
    applecat.speak(game.last);
    refresh(game);
  }
};

const youOr = (game, player, one, you) => game.isAlone && player.isYou ? `You ${you}` : `${player.nick} ${one}`;
const nextOf = (game, player) => game.players[(game.players.indexOf(player) + (game.isBack ? game.players.length - 1 : 1)) % game.players.length];
const clear = game => Object.assign(game, { penalty: 0, isNasty: false, skips: 0 });
const remove = (game, player) => {
  game.used.push(...player.cards);
  player.cards = [];
  // What was waiting for them isn't for the next one.
  if (game.turn === player) {
    clear(game);
  }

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
    player.saidLast = false;
    game.stuck = 0;
  } else {
    game.stuck++;
  }

  return card;
};
const put = (game, player, cards, suit) => {
  player.cards = player.cards.filter(c => !cards.includes(c));
  game.used.push(game.top, ...cards.slice(0, -1));
  game.top = cards.at(-1);
  game.suit = isWild(game.top) ? suit ?? bestSuit(player.cards) : game.top.suit;
  game.stuck = 0;
  if (game.rules.twos && game.top.rank === "2") {
    game.penalty += 2 * cards.length;
  }

  const other = game.players.length;
  const isNasty = game.rules.nasty && cards.some(c => c.rank === "queen" && c.suit === "spades");
  let skips = game.rules.queens && game.top.rank === "queen" ? cards.length - (isNasty ? 1 : 0) : 0;
  let turned = "";
  if (isNasty) {
    Object.assign(game, { penalty: 5, isNasty });
  }

  // With two players there is no other way around, so it is one's own turn again.
  if (game.rules.aces && game.top.rank === "ace" && other === 2) {
    skips = 1;
  } else if (game.rules.aces && game.top.rank === "ace" && cards.length % 2 === 1) {
    game.isBack = !game.isBack;
    turned = " Now it goes the other way.";
  }

  game.skips = Math.min(skips, other - (isNasty ? 2 : 1));
  const what = isWild(game.top) ? `${cards.length > 1 ? count(cards.length, "eight") : "an 8"} and ${game.isAlone && player.isYou ? "choose" : "chooses"} ${game.suit}` : join(cards.map(nameOf));
  return `${youOr(game, player, "plays", "play")} ${what}${player.cards.length > 0 ? `, with ${count(player.cards.length, "card")} left` : ""}.${player.cards.length > 0 ? turned : ""}`;
};
// Takes all the cards that the twos were for, which costs the turn too.
const pay = (game, player) => {
  const cards = [];
  while (cards.length < game.penalty) {
    const card = take(game, player);
    if (!card) {
      break;
    }

    cards.push(card);
  }

  game.penalty = 0;
  game.isNasty = false;
  if (!game.isAlone && !player.isBot && cards.length > 0) {
    whisper(game, player, [`You get ${join(cards.map(nameOf))}.`]);
  }

  const which = game.isAlone && player.isYou && cards.length > 0 ? `, ${join(cards.map(nameOf))},` : "";
  return cards.length === 0 ? `${youOr(game, player, "can't take a card, and passes", "can't take a card, and pass")}.` : `${youOr(game, player, "takes", "take")} ${count(cards.length, "card")}${which} and ${game.isAlone && player.isYou ? "miss" : "misses"} a turn.`;
};
// What the cards that someone still has are worth to the winner.
const worth = card => isWild(card) ? 50 : /^(jack|queen|king)$/.test(card.rank) ? 10 : card.rank === "ace" ? 1 : Number(card.rank);
const pointsOf = game => `${join(game.players.map(p => `${youOr(game, p, "has", "have")} ${count(p.points, "point")}`))}.`;
const win = (game, player, news) => {
  // When all others left there is nobody to play another round with.
  const isRound = game.rules.points > 0 && game.players.length > 1;
  if (isRound) {
    const got = game.players.filter(p => p !== player).flatMap(p => p.cards).reduce((sum, card) => sum + worth(card), 0);
    player.points += got;
    news.push(`${youOr(game, player, "wins", "win")} this round and ${game.isAlone && player.isYou ? "get" : "gets"} ${count(got, "point")}.`, pointsOf(game));
    if (player.points < game.rules.points) {
      // Another one begins each time.
      game.players.push(game.players.shift());
      game.phase = "join";
      game.turn = undefined;
      if (game.isAlone) {
        tell(game, [...news, "New cards."]);
        return deal(game);
      }

      refresh(game);
      later(game, game.times.pause, () => deal(game));
      return tell(game, [...news, `The next cards come in ${count(game.times.pause, "second")}.`]);
    }
  }

  if (game.isAlone) {
    score.played++;
    score.won += player.isYou ? 1 : 0;
  }

  const told = tell(game, [...news, `${youOr(game, player, "wins", "win")}${isRound ? " the game" : ""}!`, game.isAlone ? `You have won ${score.won} of ${count(score.played, "game")}.` : ""]);
  drop(game);
  return told;
};
const score = { played: 0, won: 0 };

const someCards = cards => cards.length === 1 ? "a card" : count(cards.length, "card");
// One card, or with that rule as many as it takes to get one that fits.
const takeUntil = (game, player) => {
  const drawn = [];
  do {
    const card = take(game, player);
    if (!card) {
      break;
    }

    drawn.push(card);
  } while (game.rules.drawing && !fits(game, drawn.at(-1)));

  return drawn;
};
const botMoves = (game, player) => {
  const choose = cards => {
    const suit = bestSuit(player.cards);
    const good = cards.filter(c => fits(game, c) && !isWild(c));
    return good.find(c => c.suit === suit) ?? good[0] ?? cards.find(c => isWild(c) && fits(game, c));
  };
  const card = choose(player.cards);
  if (card) {
    // The other eights are worth keeping, unless they are all that is left.
    const all = game.rules.several && (!isWild(card) || player.cards.every(isWild)) ? together(game, player.cards, card.rank) : null;
    return put(game, player, all ?? [card]);
  }

  const drawn = takeUntil(game, player);
  const last = drawn.at(-1);
  return last && fits(game, last) ? `${player.nick} takes ${someCards(drawn)}. ${put(game, player, [last])}` : `${player.nick} ${last ? `takes ${someCards(drawn)} and passes` : "can't take a card, and passes"}.`;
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

    if (!game.isAlone && !player.isBot && !channelOf(game)?.person(player.nick)) {
      const after = nextOf(game, player);
      news.push(`${player.nick} is gone.`);
      remove(game, player);
      clear(game);
      player = after;
      continue;
    }

    if (game.penalty > 0 && !player.cards.some(c => fits(game, c))) {
      news.push(pay(game, player));
    } else if (game.skips > 0) {
      game.skips--;
      news.push(`${youOr(game, player, "misses", "miss")} a turn.`);
    } else if (player.isBot) {
      news.push(botMoves(game, player));
      if (player.cards.length === 0) {
        return win(game, player, news);
      }

      if (game.rules.calling && player.cards.length === 1) {
        news.push(`${player.nick} says last card.`);
      }
    } else {
      return ask(game, player, news);
    }

    player = nextOf(game, player);
  }
};
const ask = (game, player, news) => {
  game.turn = player;
  player.hasDrawn = false;
  wait(game);
  const told = tell(game, [...news, turnOf(game, player)]);
  whisper(game, player, handOf(game, player));
  refresh(game);
  return told;
};
const turnOf = (game, player) => game.penalty > 0 ? `${game.isAlone ? "Play" : `${player.nick}, play`} a 2, or draw ${count(game.penalty, "card")}.`
  : game.isAlone ? `Your turn on ${topOf(game)}.` : `${player.nick}, your turn on ${topOf(game)}.`;
const handOf = (game, player) => {
  const good = sorted(player.cards.filter(c => fits(game, c) && !isWild(c)));
  const eights = player.cards.filter(c => isWild(c) && fits(game, c));
  const groups = game.rules.several ? ranks.map(rank => rank === "8" ? null : together(game, player.cards, rank)).filter(g => g) : [];
  const many = good.length + eights.length;
  if (game.isAlone) {
    return [many === 0 ? "None of your cards fits, so draw." : player.cards.length === 1 ? "Your last card fits." : `${many} of your ${count(player.cards.length, "card")} ${many === 1 ? "fits" : "fit"}.`];
  }

  return many === 0 ? [`None of your cards fits ${topOf(game)}. Say draw.`, bySuit(player.cards)] : [
    `You can play ${join([...good.map(nameOf), ...eights.map(nameOf)])}.`,
    ...groups.map(g => `Together: ${join(g.map(nameOf))}.`),
    many < player.cards.length ? `The others don't fit. ${bySuit(player.cards.filter(c => !fits(game, c)))}` : "",
  ];
};
const wait = game => {
  if (game.isAlone) {
    return;
  }

  const end = () => missed(game);
  const { time, pass, warning: left } = game.times;
  const all = game.turn.hasDrawn && pass > 0 ? pass : time;
  applecat.stop(game.timer ?? 0);
  if (all === 0) {
    return;
  }

  if (left > 0 && left < all) {
    later(game, all - left, () => {
      tell(game, [`${game.turn.nick}, ${count(left, "second")} left. Play a card, or say ${game.turn.hasDrawn ? "pass" : "draw"}.`]);
      later(game, left, end);
    });
  } else {
    later(game, all, end);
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

  if (game.penalty > 0) {
    return goOn(game, [`${player.nick} didn't answer.`, pay(game, player)], after);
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

  if (game.penalty > 0) {
    return goOn(game, [pay(game, player)], nextOf(game, player));
  }

  const drawn = takeUntil(game, player);
  const card = drawn.at(-1);
  if (!card) {
    return goOn(game, [`${youOr(game, player, "can't take a card, and passes", "can't take a card, and pass")}.`], nextOf(game, player));
  }

  const names = join(drawn.map(nameOf));
  if (fits(game, card)) {
    player.hasDrawn = true;
    wait(game);
    const told = game.isAlone || tell(game, [`${player.nick} takes ${someCards(drawn)}.`]);
    whisper(game, player, [`You get ${names}${drawn.length > 1 ? ". The last one fits" : ", which fits"}. ${game.isAlone ? "Play it or another one, or choose Draw or pass to keep it." : `Say ${isWild(card) ? "8 and a suit" : nameOf(card)} to play it, or pass to keep it.`}`]);
    refresh(game);
    return told;
  }

  const none = drawn.length > 1 ? `${names}. None of them fits` : `${names}, which doesn't fit`;
  if (!game.isAlone) {
    whisper(game, player, [`You get ${none}.`]);
  }

  return goOn(game, [game.isAlone ? `You get ${none}, so you pass.` : `${player.nick} takes ${someCards(drawn)} and passes.`], nextOf(game, player));
};
const play = (game, cards, suit) => {
  const player = game.turn;
  player.missed = 0;
  if (game.rules.calling && player.cards.length === 1 && !player.saidLast) {
    const taken = [take(game, player), take(game, player)].filter(c => c);
    if (!game.isAlone && taken.length > 0) {
      whisper(game, player, [`You get ${join(taken.map(nameOf))}.`]);
    }

    const got = taken.length === 0 ? "" : game.isAlone ? `, take ${join(taken.map(nameOf))}` : `, takes ${someCards(taken)}`;
    return goOn(game, [`${youOr(game, player, "didn't say last card", "didn't say last card")}${got} and ${game.isAlone ? "keep" : "keeps"} the card.`], nextOf(game, player));
  }

  const news = [put(game, player, cards, suit)];
  player.saidLast = player.saysLast && player.cards.length === 1;
  return player.cards.length === 0 ? win(game, player, news) : goOn(game, news, nextOf(game, player));
};
// Someone has one card left and says so, which can be at any time.
const callLast = (game, player, isHeard) => {
  if (!game.rules.calling || player.cards.length !== 1 || player.saidLast) {
    return !game.rules.calling ? "Nobody has to say that in this game" : player.saidLast ? "You said it already" : `You have ${count(player.cards.length, "card")}`;
  }

  player.saidLast = true;
  if (!isHeard) {
    tell(game, [`${youOr(game, player, "says", "say")} last card.`]);
  }
};
// Does what the one whose turn it is said. Gives a text when it can't be done.
const move = (game, { isDraw, isLast, saysLast, rank, suit, cards, isAll }) => {
  if (isLast) {
    return callLast(game, game.turn, false);
  }

  game.turn.saysLast = saysLast === true;
  if (isDraw) {
    return void draw(game);
  }

  if (cards || (isAll && game.turn.cards.filter(c => c.rank === rank).length > 1)) {
    return moveAll(game, { rank, suit, cards });
  }

  const its = game.turn.cards.filter(c => c.rank === rank && (rank === "8" || !suit || c.suit === suit));
  const wanted = rank === "8" || !suit ? rank : `${rank} of ${suit}`;
  if (its.length === 0) {
    return `You don't have ${/^(ace|8)$/.test(wanted) ? "an" : suit && rank !== "8" ? "the" : "a"} ${wanted}`;
  }

  const good = its.filter(c => fits(game, c));
  return good.length === 0 ? `${join(its.map(nameOf))} ${its.length === 1 ? "doesn't" : "don't"} fit. It takes ${neededOf(game)}`
    : good.length > 1 && rank !== "8" ? `Which one, ${good.map(nameOf).join(" or ")}?`
    : void play(game, [good[0]], suit);
};
// Several cards with the same number. The last one said is the last one played.
const moveAll = (game, { rank, suit, cards }) => {
  if (!game.rules.several) {
    return "Only one card at a time in this game";
  }

  if (cards?.some(c => c.rank !== rank)) {
    return "Cards that go together have the same number";
  }

  const its = game.turn.cards.filter(c => c.rank === rank).sort((a, b) => fits(game, b) - fits(game, a));
  const picked = [];
  for (const asked of cards ?? []) {
    const card = its.find(c => !picked.includes(c) && (rank === "8" || !asked.suit || c.suit === asked.suit));
    if (!card) {
      return `You don't have ${cards.every(c => c.suit) && rank !== "8" ? `the ${rank} of ${asked.suit}` : `that many cards with ${rank}`}`;
    }

    picked.push(card);
  }

  const played = cards ? picked : its;
  if (!played.some(c => fits(game, c))) {
    return `None of them fits. It takes ${neededOf(game)}`;
  }

  if (!cards && rank !== "8" && !suit) {
    return void play(game, together(game, game.turn.cards, rank));
  }

  const last = cards || rank === "8" ? played.at(-1) : played.find(c => c.suit === suit);
  return !last ? `You don't have the ${rank} of ${suit}`
    : !endings(game, played).includes(last) ? `${nameOf(last)} is the only one that fits, so it comes first`
    : void play(game, arranged(game, played, last), suit);
};

const seat = (game, key, nick, more) => {
  if (!game.players.some(p => p.key === key)) {
    if (game.players.length >= mostPlayers) {
      return false;
    }

    game.players.push({ key, nick, cards: [], missed: 0, points: 0, hasDrawn: false, saidLast: false, isYou: false, isBot: false, ...more });
  }

  return true;
};
const deal = game => {
  const news = [];
  if (!game.isAlone) {
    game.players = game.players.filter(p => p.isBot || channelOf(game)?.person(p.nick));
  }

  if (game.players.every(p => p.isBot)) {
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
  clear(game);
  Object.assign(game, { used: [], stuck: 0, isBack: false });
  const many = game.players.length === 2 ? 7 : 5;
  for (const player of game.players) {
    Object.assign(player, { cards: game.deck.splice(0, many), missed: 0, saidLast: false });
  }

  // The first card isn't an 8, since nobody would have chosen its suit.
  [game.top] = game.deck.splice(game.deck.findIndex(c => !isWild(c)), 1);
  game.suit = game.top.suit;
  const others = game.players.filter(p => !game.isAlone && !p.isBot && p !== game.players[0]);
  news.push(`${game.isAlone ? "You and AppleCat each have" : `${join(game.players.map(p => p.nick))} each have`} ${count(many, "card")}. The first card is ${nameOf(game.top)}.`);
  // Everyone can think already while the first one plays.
  others.forEach(p => whisper(game, p, ["Your cards.", bySuit(p.cards)]));
  return goOn(game, news, game.players[0]);
};

const hand = applecat.list("Crazy Eights, your cards", {
  empty: "There is no game now. New game starts one against AppleCat",
  buttons: {
    // The rows below the cards are only for reading.
    "_Play": { run: row => !row.card && !row.cards ? applecat.speak(row.text) : mine(game => {
      const problem = move(game, row.cards ? { rank: row.cards[0].rank, suit: row.suit, cards: row.cards } : { rank: row.card.rank, suit: row.suit ?? row.card.suit });
      if (problem) {
        applecat.speak(problem);
      }
    }) },
    "_Draw or pass": { needsRow: false, run: () => mine(draw) },
    "Say _last card": { needsRow: false, run() {
      const game = viewed && isPlaying(viewed) ? viewed : null;
      const problem = game && youIn(game) ? callLast(game, youIn(game), false) : "There is no game now";
      if (problem) {
        applecat.speak(problem);
      } else {
        speakNow(game);
      }
    } },
    "_What is going on": { needsRow: false, run: () => applecat.speak(viewed && isPlaying(viewed) ? stateOf(viewed) : "There is no game now") },
    "_New game": { needsRow: false, run() {
      if (viewed && !viewed.isAlone && isPlaying(viewed)) {
        applecat.speak("The game in the channel isn't over");
      } else {
        // With the same rules as the last one.
        begin(viewed?.rules);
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
  hand.show(shownOf(game));
};
// The words that ask for a rule in one game. The settings have them for all games.
const ruleWords = ["chain", "together", "twos", "queens", "aces", "drawing", "calling", "nasty", "points", "all"];
const rulesOf = (words = []) => {
  const has = (word, setting) => setting.value || words.includes(word) || words.includes("all");
  return {
    several: has("together", several) || words.includes("chain"),
    twos: has("twos", twos) || words.includes("chain"),
    queens: has("queens", queens),
    aces: has("aces", aces),
    drawing: has("drawing", drawing),
    calling: has("calling", calling),
    nasty: has("nasty", nasty),
    points: points.value || (words.includes("points") || words.includes("all") ? 100 : 0),
  };
};
const begin = (rules = rulesOf()) => {
  const game = { place: placeAlone, isAlone: true, heard: [], last: "", players: [], used: [], stuck: 0, penalty: 0, rules };
  games.set(placeAlone, game);
  seat(game, "you", "You", { isYou: true });
  deal(game);
  view(game);
  // The window says its own name first.
  applecat.after(1, () => speakNow(game));
};

// Other times for a game that is on. Everyone hears of it, and what runs now begins again with the new time.
const changeTimes = (game, times) => {
  const isBetween = game.players.some(p => p.points > 0);
  Object.assign(game.times, times);
  const until = game.phase === "play" ? null : times[isBetween ? "pause" : "join"];
  if (game.phase === "play" && ["time", "pass", "warning"].some(w => times[w] !== undefined)) {
    wait(game);
  } else if (until) {
    later(game, until, () => deal(game));
  }

  return tell(game, [
    times.time === undefined ? "" : times.time === 0 ? "There is no time limit for a turn now." : `There are ${count(times.time, "second")} for each turn now.`,
    times.pass === undefined ? "" : times.pass === 0 ? "After drawing there is as much time as for a turn." : `After drawing there are ${count(times.pass, "second")} to play or pass.`,
    until ? `The cards come in ${count(until, "second")}.` : "",
    !until && times.pause !== undefined ? `There are ${count(times.pause, "second")} between rounds.` : "",
    times.warning === undefined ? "" : times.warning === 0 ? "Nobody is told when the time is nearly up." : `You are told when ${count(times.warning, "second")} are left.`,
  ]) || "The cards came already, so that makes no difference now";
};
const stateOf = game => {
  if (game.phase !== "play") {
    return `${game.players.length === 0 ? "Nobody has joined yet" : `${join(game.players.map(p => p.nick))} ${game.players.length === 1 ? "plays" : "play"}`}. The cards come in ${count(leftOf(game), "second")}`;
  }

  const you = youIn(game);
  return [
    tableOf(game),
    `${join(game.players.map(p => `${youOr(game, p, "has", "have")} ${count(p.cards.length, "card")}`))}.`,
    game.penalty > 0 ? `It takes a 2 now, or drawing ${count(game.penalty, "card")}.` : "",
    game.turn === you ? "It's your turn." : `It is ${game.turn.nick}'s turn.`,
    game.rules.points > 0 ? `${pointsOf(game)} The first with ${game.rules.points} wins.` : "",
    you ? `Your cards. ${bySuit(you.cards)}` : "",
  ].filter(s => s).join(" ");
};

// What is different with the extra rules, for those who don't know them.
const extrasOf = rules => [
  rules.several ? "Cards with the same number can go together: say 7h 7c, or all 7. The last one counts." : "",
  rules.twos ? "After a 2, the next one takes 2 cards and misses a turn, or plays a 2 too, and then it is 4 for the one after." : "",
  rules.queens ? "After a queen, the next one misses a turn." : "",
  rules.aces ? "An ace turns the game around." : "",
  rules.nasty ? "After the queen of spades, the next one takes 5 cards." : "",
  rules.drawing ? "With draw, you take cards until one fits." : "",
  rules.calling ? "With one card left, say last card before you play it, or you take 2." : "",
  rules.points > 0 ? `The winner of a round gets points for what the others still have, and the first with ${rules.points} wins.` : "",
];
// For everyone in the channel.
const howToPlay = (time, rules) => pack([`How to play Crazy Eights: get rid of all your cards. You get them in a private notice. On your turn, say a card with the suit or the number of the last one, such as 7 of hearts or 7h. An 8 always fits, and chooses the suit: 8 spades. If nothing fits, say draw. ${time > 0 ? `You have ${count(time, "second")}. ` : ""}Say in to join before the cards come, or out to leave.`, ...extrasOf(rules)]);
const helpPage = () => `# How to play Crazy Eights

Be the first to get rid of all your cards.

- With two players everyone gets 7 cards, and with more 5. Only you know your own.
- One card lies on the table. On your turn, put one of yours on it that has the same suit or the same number. On the 7 of hearts goes any heart, and any 7.
- An 8 fits on everything. Whoever plays it chooses the suit that comes next.
- When you can't play, or don't want to, take a card. If it fits you can play it at once, or pass.
- Whoever has no cards left wins.

## Extra rules

These are only used when you ask for them, by their words. \`/eights all\` starts a game with every one, and \`/eights queens aces\` with those two. \`/eights alone all\` does so against AppleCat. The settings have each of them, for all games.

- together: cards with the same number can be played at once, such as the 7 of hearts and the 7 of clubs. One that fits comes first, and the suit of the last one counts
- twos: after a 2, the next one takes 2 cards and misses a turn. With a 2 of their own they can pass it on, and then the one after takes 4, or 6, or 8. Nothing else fits then, not even an 8
- chain: both of those
- queens: after a queen, the next one misses a turn
- aces: after an ace, the game goes the other way around. With two players, it is your turn again
- nasty: after the queen of spades, the next one takes 5 cards and misses a turn
- drawing: who draws takes cards until one fits
- calling: with one card left, say last card before you play it. Who forgets keeps the card, takes 2 more, and misses the turn. You can say it at any time, also with the card before: 7h, last card
- points: the winner of a round gets 50 points for each 8 that the others still have, 10 for a jack, queen or king, 1 for an ace, and the number of the others. The first with 100 wins. People can join and leave between rounds

In your window, cards that can go together are there as one row that begins with Together, and Say last card is a button.

## Against AppleCat

- \`/eights alone\`: opens a window with your cards. Nobody else sees it, and it works anywhere

The cards that fit come first. Enter plays the one you are at. An 8 is there four times, once for each suit you can choose. Draw or pass takes a card, and What is going on tells you the last card and who has how many.

## In a channel

- \`/eights\`: starts a game in this channel. You are in it. When nobody else joins, AppleCat plays too
- \`/eights time 60\`: gives 60 seconds for each turn. The times are below
- \`/eights cards\`: opens the window with your cards for this game too, so that you can play with Enter

People say these as ordinary messages, with nothing else in them. You can too.

- in: join, before the cards come. There is room for ${mostPlayers}
- 7 of hearts, 7 hearts or 7h: play that card. 7 is enough when only one of yours fits. For an ace say ace hearts, since ah is also a word
- 8 spades: play an 8, and choose spades. With only 8, AppleCat chooses what you have most of
- 7h 7c, or all 7: play them together, in a game with that rule. all 7 clubs plays the clubs last
- draw: take a card. pass: keep the card you took
- out: leave the game

${seconds.value > 0 ? `Who doesn't answer in ${count(timesOf().time, "second")} takes a card, and the second time leaves the game.` : "There is no limit for a turn, so \`/eights next\` goes on without someone."} The others get their cards in a private notice, and AppleCat doesn't show you those.

## Times

Put these after \`/eights\`, one or more, to start a game with them. While a game is on, the same changes them for it, such as \`/eights time 90\`. The settings have them for all games. Alone there is no limit.

- time 60: seconds for each turn. time 0 is no limit
- pass 20: seconds to play or pass after drawing a card that fits. pass 0 is as long as a turn
- join 40: seconds to join before the cards come
- pause 20: seconds between rounds, in a game for points
- warning 10: how many seconds before the end people are told. warning 0 is no warning

## During a game

- \`/eights play 7 of hearts\` and \`/eights draw\`: the same as saying it
- \`/eights last\`: says last card for you, in a game with that rule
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
      applecat.after(0, () => howToPlay(game.times.time, game.rules).forEach(m => tell(game, [m])));
    }

    return;
  }

  // What someone does, notices, and what bots answer to others are no moves. Nor is what comes over a bridge,
  // since who is behind it isn't in the channel and would lose the place when the cards come. Everything else is left alone.
  const word = /^[\s"'(]*(in|out)[\s"').!]*$/i.exec(said)?.[1].toLowerCase();
  const wanted = word ? null : parse(said);
  if ((!word && !wanted) || kind !== "message" || isFromBot || relayedBy) {
    return;
  }

  const nick = isOwn ? network.nick : sender.name;
  const key = network.fold(nick);
  // What someone says before their turn is no move, also when it is their turn by the time of the answer.
  const { turn } = game;
  // The answer comes after the message.
  applecat.after(0, () => {
    if (isPlaying(game) && channelOf(game)) {
      act(game, word, wanted, { key, nick, isYou: isOwn, isTurn: turn?.key === key });
    }
  });
});
const act = (game, word, wanted, { key, nick, isYou, isTurn }) => {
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
  } else if (wanted?.isLast) {
    const problem = player && game.phase === "play" && game.rules.calling ? callLast(game, player, true) : null;
    if (problem) {
      correct(game, player, problem);
    }
  } else if (wanted && isTurn && player && player === game.turn) {
    const problem = move(game, wanted);
    if (problem) {
      correct(game, player, problem);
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
  usage: "[all, or RULES] [time, pass, join, pause or warning SECONDS], or alone [all, or RULES], cards, play CARD, draw, last, next, again, stop, help, or help channel",
  about: "Plays the card game Crazy Eights in this channel. People say in to join, and get their cards in a private notice. On their turn they say a card with the suit or number of the last one, or draw. Whoever has no cards left wins. all plays with every extra rule, and chain, together, twos, queens, aces, nasty, drawing, calling and points with only those. alone plays it against AppleCat, in a window. cards opens your cards in that window, time, pass, join, pause and warning set the seconds for those, also during a game. play and draw are your own turn, last says last card, next deals now or goes on without an answer, again tells only you how it stands, and stop ends the game. help tells you how to play, or everyone here with help channel",
  complete: ws => ws.length === 1 ? ["alone", "all", "cards", "play", "draw", "last", "next", "again", "stop", "time", "pass", "join", "pause", "warning", "help", ...ruleWords.filter(w => w !== "all")] : ws.length === 2 && ws[0].toLowerCase() === "help" ? ["channel"] : ws.length === 2 && ws[0].toLowerCase() === "alone" ? ruleWords : null,
  async run(text, where) {
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Crazy Eights", helpPage());
      return;
    }

    // Words of rules can be there in any order, with alone or a time.
    const times = [...what.matchAll(/\b(time|pass|join|pause|warning) (\d{1,4})(?= |$)/g)].map(([, word, value]) => [word, Number(value)]);
    const words = what.replace(/\b(time|pass|join|pause|warning) \d{1,4}(?= |$)/g, "").split(" ").filter(w => w);
    const isAlone = words[0] === "alone";
    if (isAlone) {
      words.shift();
    }

    const isStart = words.every(w => ruleWords.includes(w));
    if (isStart && isAlone && times.length > 0) {
      return "There is no time limit when you play alone";
    }

    if (isStart && isAlone) {
      const game = games.get(placeAlone);
      const rules = rulesOf(words);
      if (words.length > 0 && JSON.stringify(game?.rules) !== JSON.stringify(rules)) {
        begin(rules);
      } else if (game) {
        view(game);
        applecat.after(1, () => applecat.speak(stateOf(game)));
      } else {
        begin();
      }

      return;
    }

    const place = where.key;
    const game = games.get(place);
    if (/^last( card)?$/.test(what)) {
      const its = game && youIn(game) ? game : games.get(placeAlone);
      const problem = its ? callLast(its, youIn(its), false) : "There is no game here";
      if (its) {
        speakNow(its);
      }

      return problem;
    }

    if (/^(play .*|draw|pass)$/.test(what)) {
      const its = game && youIn(game) ? game : games.get(placeAlone);
      // In the channel "ah" is something people say, and here it is a card.
      const wanted = parse(what.replace(/\ba([cdhs])\b/g, "ace $1"));
      const problem = !its ? "There is no game here" : !wanted ? "Usage: /eights play 7 of hearts, /eights play 8 spades, or /eights play all 7" : !its.turn?.isYou ? "It isn't your turn" : move(its, wanted);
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
        return howToPlay(game?.times.time ?? timesOf().time, game?.rules ?? rulesOf()).map(m => where.say(m))[0];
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

    if (!isStart) {
      return "Usage: /eights, /eights all, /eights time 60, or /eights alone. /eights help tells more";
    }

    const problem = times.map(([word, value]) => wrongTime(word, value)).find(p => p);
    if (problem) {
      return problem;
    }

    if (game && times.length > 0 && words.length === 0) {
      return changeTimes(game, Object.fromEntries(times));
    }

    if (game) {
      return "There is a game here already. /eights stop ends it, and /eights time 60 changes its time";
    }

    const { network } = where;
    const started = { place, network: network.key, channel: where.name, times: { ...timesOf(), ...Object.fromEntries(times) }, phase: "join", players: [], used: [], stuck: 0, penalty: 0, rules: rulesOf(words), helped: 0, toldFull: false, ends: 0 };
    if (!channelOf(started)) {
      return "You aren't in this channel now";
    }

    seat(started, network.fold(network.nick), network.nick, { isYou: true });
    games.set(place, started);
    later(started, started.times.join, () => deal(started));
    const extras = extrasOf(started.rules).filter(s => s);
    const isSent = await tell(started, [`Crazy Eights${extras.length > 0 ? " with extra rules" : ""}! Be the first to get rid of all your cards. Say in to join ${network.nick}. The cards come in ${count(started.times.join, "second")}.${helps.value ? " For help, say: eights help." : ""}`, ...extras]);
    // Nobody can play what they didn't hear of, such as in a channel where you may not speak.
    if (isSent === false && games.get(place) === started) {
      drop(started);
    }

    return isSent;
  },
});
applecat.on("unload", () => games.clear());
