// Play the card game Blackjack in a channel with /blackjack, or by yourself with /blackjack alone
// @version 1.3.0
// @change 1.3.0 A setting shows the cards in red or black to those who see the channel, with the same words. It is off at first
// @change 1.2.1 Doesn't ask players for a move after they left
// @change 1.2.1 Your moves wait for the connection to come back, and the game isn't lost
// @change 1.2.1 A change of nick no longer leaves two players with one name
// @change 1.2.1 Tab offers the next word of its commands
// @change 1.2.1 Says when you were kicked from the channel, and not that you left
// @change 1.2.0 Waits a few minutes when the connection is lost, and then goes on with the whole time once more
// @change 1.1.0 /help script blackjack tells how to use it, with examples of its command and settings
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses game_functions 1.1.0
// @group Channel games
// @apps gui cli
//
// While you have a game on, messages in that channel that are only in, out, hit or stay are for the
// game, and the channel is told the cards. It asks no site, and there is no money in it, only points.

applecat.help(`
AppleCat is the dealer, and it plays for points, not for money. While a game is on, messages in that channel that are only in, out, hit or stay are moves. Only people who are in the channel themselves can play, not those who write over a bridge.
- \`/set blackjack.seconds 60\`: gives everyone a minute for each choice
- \`/set blackjack.rounds 5\`: plays 5 rounds when you don't say how many
- \`/set blackjack.suits off\`: says only 8, and not 8 of hearts
- \`/set blackjack.helps off\`: says nothing when someone in the channel asks for blackjack help
- \`/set blackjack.colors on\`: the channel sees the names of cards in red or black on white. Some channels don't let colored messages through, so leave it off there
See: eights, blanks, trivia

## /blackjack
The channel is told the cards, whose turn it is and who won. Up to 6 people can play. Who doesn't answer in time stays, and leaves the table after the round, but can say in again.
- \`/blackjack\`: starts a game here. The others say in to join
- \`/blackjack alone\`: plays by yourself, anywhere, also when you aren't connected
- \`/blackjack 5 time 45\`: 5 rounds, with 45 seconds for each choice
- \`/blackjack hit\`: takes another card on your turn, and \`/blackjack stay\` keeps what you have. Saying hit or stay in the channel does the same
- \`/blackjack next\`: deals now, or goes on without someone who doesn't answer
- \`/blackjack again\`: tells only you the cards, the points and whose turn it is
- \`/blackjack stop\`: ends the game
- \`/blackjack help\`: opens the rules, and \`/blackjack help channel\` tells them to everyone here
`);

const rounds = applecat.setting("rounds", { about: "Rounds in a game", default: 3, least: 1, most: 20 });
const joining = applecat.setting("joining", { about: "Seconds to join before the first cards", default: 20, least: 5, most: 120 });
const seconds = applecat.setting("seconds", { about: "Seconds to choose between hit and stay", default: 30, least: 10, most: 300 });
const warning = applecat.setting("warning", { about: "Tell how much time is left this many seconds before the end, or 0 not to", default: 10, least: 0, most: 60 });
const pause = applecat.setting("pause", { about: "Seconds between two rounds", default: 10, least: 3, most: 120 });
const suits = applecat.setting("suits", { about: "Say the suit of each card, such as 8 of hearts and not only 8", default: true });
const helps = applecat.setting("helps", { about: "Tell the channel how to play when someone there says blackjack help during a game", default: true });
const colors = applecat.setting("colors", { about: "Show cards in red or black to those who see the channel, with the same words", default: false });

const { count, join } = applecat.phrases;
const { channelGames, deck: cards52, cardName } = applecat.use("game_functions");
const mostPlayers = 6;

// All 52 cards in a new order for each round, which is enough for six players in any case.
let newDeck = () => cards52();
const nameOf = card => cardName(card, suits.value);
const namesOf = cards => join(cards.map(nameOf));
// Like cards on a table, for who looks at the channel. The words stay the same, since many people listen or see no colors.
const inkOf = text => colors.value ? text.replace(/\b(?:ace|king|queen|jack|\d+) of (hearts|diamonds|clubs|spades)\b/g, (found, suit) => `\x03${/^[hd]/i.test(suit) ? "04" : "01"},00${found}\x0f`) : text;
// An ace is 11 as long as that isn't too much, and 1 otherwise.
const worth = cards => {
  const low = cards.reduce((sum, { rank }) => sum + (rank === "ace" ? 1 : Number(rank) || 10), 0);
  const isSoft = low <= 11 && cards.some(c => c.rank === "ace");
  return { total: isSoft ? low + 10 : low, isSoft };
};
const totalOf = cards => worth(cards).total;
const isBlackjack = cards => cards.length === 2 && totalOf(cards) === 21;
const worthOf = cards => {
  const { total, isSoft } = worth(cards);
  return isBlackjack(cards) ? "blackjack" : isSoft && total < 21 ? `${total - 10} or ${total}` : `${total}`;
};
// The dealer takes cards up to 17, but only when someone is left to beat.
const dealerTurn = (cards, deck, isNeeded) => {
  const start = `The dealer has ${namesOf(cards)}, ${isBlackjack(cards) ? "blackjack" : totalOf(cards)}`;
  const taken = [];
  while (isNeeded && totalOf(cards) < 17) {
    taken.push(deck.shift());
    cards.push(taken.at(-1));
  }

  const total = totalOf(cards);
  return taken.length === 0 ? `${start}.` : `${start}, takes ${namesOf(taken)}, and ${total > 21 ? `goes over with ${total}` : `has ${total}`}.`;
};
// What a hand gives against the dealer's: 2 for blackjack, 1 for a win, 0 for a tie, and -1 when it lost.
const pointsOf = (cards, dealer) => {
  const [mine, its] = [totalOf(cards), totalOf(dealer)];
  return mine > 21 ? -1 : isBlackjack(cards) ? isBlackjack(dealer) ? 0 : 2 : isBlackjack(dealer) ? -1 : its > 21 || mine > its ? 1 : mine === its ? 0 : -1;
};

const games = channelGames({
  name: "Blackjack",
  people: ["players", "scores"],
  seats: "players",
  replaced(game, player) {
    game.players = game.players.filter(p => p !== player);
    if (game.turn === player) games.soon(game, where => goOn(where, game, []));
  },
  // Who is behind a bridge isn't in the channel, and would lose the place when the cards come.
  bridged: false,
  // Everything else is left alone.
  heard(game, { text, key, nick }) {
    const word = /^[\s"'(]*(in|out|hit|stay|stand)[\s"').!]*$/i.exec(text)?.[1].toLowerCase();
    if (word) {
      // What someone says before their turn is no move, also when it is their turn by the time of the answer.
      const isTurn = game.turn?.key === key;
      games.soon(game, where => play(where, game, word, key, nick, isTurn));
    }
  },
  help: game => howToPlay(game.seconds),
  helps: () => helps.value,
  again: game => game.phase === "play" ? `${game.turn.nick}, you have ${worthOf(game.turn.cards)}. Hit or stay?` : "Say in to join, or out to leave.",
});
const { drop, later, time: timeFor, leftOf } = games;

// In as few messages as they fit into. Gives whether that went out.
const tell = (where, sentences) => Promise.all(applecat.messages(sentences.map(s => inkOf(s ?? ""))).map(m => where.say(m))).then(sent => sent.every(s => s !== false));
const scoresOf = game => {
  const all = [...game.scores.values()].filter(s => s.points > 0).sort((a, b) => b.points - a.points);
  return all.length === 0 ? "" : `Points: ${join(all.map(s => `${s.nick} ${s.points}`))}.`;
};

const seat = (game, key, nick) => {
  if (game.players.some(p => p.key === key)) {
    return true;
  }

  if (game.players.length >= mostPlayers) {
    return false;
  }

  game.players.push({ key, nick, cards: [], isDone: true });
  return true;
};

const deal = (where, game) => {
  game.players = game.players.filter(p => games.here(game, p));
  if (game.players.length === 0) {
    drop(game);
    return tell(where, ["Nobody is at the table, so the game is over.", scoresOf(game)]);
  }

  game.phase = "play";
  game.round++;
  game.deck = newDeck();
  game.toldFull = false;
  for (const player of game.players) {
    player.cards = game.deck.splice(0, 2);
    player.isDone = totalOf(player.cards) === 21;
  }

  game.dealer = game.deck.splice(0, 2);
  const start = [
    `${game.rounds > 1 ? `Round ${game.round} of ${game.rounds}. ` : ""}The dealer shows ${nameOf(game.dealer[0])}.`,
    ...game.players.map(p => `${p.nick} has ${namesOf(p.cards)}, ${worthOf(p.cards)}.`),
  ];
  // Nobody has to choose when the dealer has won already.
  return isBlackjack(game.dealer) ? finish(where, game, start) : goOn(where, game, start);
};

// Asks the next player who can still take a card, or lets the dealer play.
const goOn = (where, game, start) => {
  const gone = game.players.filter(p => !p.isDone && !games.here(game, p));
  for (const player of gone) {
    player.isDone = player.isLeaving = true;
  }

  game.turn = game.players.find(p => !p.isDone);
  if (!game.turn) {
    return finish(where, game, start);
  }

  wait(game);
  return tell(where, [...start, `${game.turn.nick}, you have ${worthOf(game.turn.cards)}. Hit or stay?`]);
};
const wait = game => timeFor(game, game.seconds, where => stay(where, game, `${game.turn.nick} didn't answer, stays with ${totalOf(game.turn.cards)}, and leaves the table after this round.`, true), {
  warning: warning.value, warn: () => `${game.turn.nick}, ${count(warning.value, "second")} left. Hit or stay?`,
});
const stay = (where, game, text, isLeaving = false) => {
  game.turn.isDone = true;
  game.turn.isLeaving ||= isLeaving;
  return goOn(where, game, [text]);
};
const hit = (where, game) => {
  const player = game.turn;
  const card = game.deck.shift();
  player.cards.push(card);
  const total = totalOf(player.cards);
  const gets = `${player.nick} gets ${nameOf(card)}`;
  if (total >= 21) {
    player.isDone = true;
    return goOn(where, game, [total > 21 ? `${gets} and goes over 21, with ${total}.` : `${gets} and has 21.`]);
  }

  wait(game);
  return where.say(inkOf(`${gets} and has ${worthOf(player.cards)}. Hit or stay?`));
};
const choose = (where, game, what) => what === "hit" ? hit(where, game) : stay(where, game, `${game.turn.nick} stays with ${totalOf(game.turn.cards)}.`);

const finish = (where, game, start) => {
  game.turn = undefined;
  game.phase = "pause";
  // Who joined during the round has no cards yet.
  const played = game.players.filter(p => p.cards.length > 0);
  const dealer = dealerTurn(game.dealer, game.deck, played.some(p => totalOf(p.cards) <= 21 && !isBlackjack(p.cards)));
  const results = new Map([[2, []], [1, []], [0, []], [-1, []]]);
  for (const player of played) {
    const points = pointsOf(player.cards, game.dealer);
    results.get(points).push(player.nick);
    const score = game.scores.get(player.key) ?? { points: 0 };
    game.scores.set(player.key, { nick: player.nick, points: score.points + Math.max(0, points) });
    player.cards = [];
  }

  game.players = game.players.filter(p => !p.isLeaving);
  const said = (points, one, several) => {
    const who = results.get(points);
    return who.length === 0 ? "" : `${join(who)} ${who.length === 1 ? one : several}.`;
  };
  const isLast = game.round >= game.rounds;
  const sentences = [
    ...start, dealer,
    said(2, "wins with blackjack, for 2 points", "win with blackjack, for 2 points each"),
    said(1, "wins", "win"), said(0, "ties with the dealer", "tie with the dealer"), said(-1, "loses", "lose"),
    isLast ? `The game is over. ${scoresOf(game) || "Nobody got a point."}` : `Round ${game.round + 1} comes in ${count(pause.value, "second")}. Say in to join, or out to leave.`,
  ];
  if (isLast) {
    drop(game);
  } else {
    later(game, pause.value, where => deal(where, game));
  }

  return tell(where, sentences);
};

// By yourself, in a window. The last thing that happened is spoken there.
const mine = { cards: [], dealer: [], deck: [], isOver: true, won: 0, tied: 0, lost: 0, points: 0 };
const table = applecat.screen("Blackjack");
const show = text => {
  const buttons = {
    _Hit: () => choice(() => {
      const card = mine.deck.shift();
      mine.cards.push(card);
      const total = totalOf(mine.cards);
      const gets = `You get ${nameOf(card)}`;
      return total > 21 ? end(`${gets} and go over 21, with ${total}.`) : total === 21 ? end(`${gets} and have 21.`) : `${gets} and have ${worthOf(mine.cards)}. The dealer shows ${nameOf(mine.dealer[0])}.`;
    }),
    _Stay: () => choice(() => end(`You stay with ${totalOf(mine.cards)}.`)),
    "_New cards": () => mine.isOver ? show(begin()) : applecat.speak("This round isn't over. Choose Hit or Stay"),
  };
  const parts = [
    { key: "table", text, live: true, buttons },
    { key: "score", text: `${count(mine.points, "point")}. ${mine.won} won, ${mine.tied} tied, ${mine.lost} lost.` },
  ];
  if (table.isOpen) {
    table.parts = parts;
  } else {
    table.show(parts);
  }
};
const choice = run => mine.isOver ? applecat.speak("This round is over. New cards starts another") : show(run());
const begin = () => {
  mine.deck = newDeck();
  mine.cards = mine.deck.splice(0, 2);
  mine.dealer = mine.deck.splice(0, 2);
  mine.isOver = false;
  const text = `You have ${namesOf(mine.cards)}, ${worthOf(mine.cards)}. The dealer shows ${nameOf(mine.dealer[0])}.`;
  return isBlackjack(mine.cards) || isBlackjack(mine.dealer) ? end(text) : `${text} Hit or stay?`;
};
const end = text => {
  mine.isOver = true;
  const dealer = dealerTurn(mine.dealer, mine.deck, totalOf(mine.cards) <= 21 && !isBlackjack(mine.cards));
  const points = pointsOf(mine.cards, mine.dealer);
  mine[points > 0 ? "won" : points === 0 ? "tied" : "lost"]++;
  mine.points += Math.max(0, points);
  return `${text} ${dealer} ${points === 2 ? "You win with blackjack, for 2 points!" : points === 1 ? "You win!" : points === 0 ? "It's a tie." : "You lose."}`;
};

// For everyone in the channel, in one message.
const howToPlay = time => `How to play Blackjack: get closer to 21 than the dealer, not over it. Say in to join, or out to leave. On your turn, say hit for another card or stay to keep what you have, within ${count(time, "second")}. A jack, queen or king is 10, an ace 1 or 11. The dealer stops at 17. A win is 1 point. An ace and a 10 at the start is blackjack, for 2.`;
const helpPage = () => `# How to play Blackjack

Get closer to 21 than the dealer, but not over it. Everyone plays against the dealer, which is AppleCat, and not against each other. There is no money in it, only points.

- Everyone gets two cards that all can hear. The dealer has two too, and shows only one of them.
- On your turn, hit gives you another card, and stay keeps what you have. Over 21 you have lost.
- Cards from 2 to 10 count what they say. A jack, queen or king is 10. An ace is 11, or 1 when 11 would be too much. "7 or 17" means that you have such an ace.
- When everyone is done, the dealer takes cards until it has 17 or more.
- A win is 1 point. An ace with a 10, jack, queen or king as your first two cards is blackjack, for 2 points. The same number as the dealer is a tie.

## By yourself

- \`/blackjack alone\`: opens a window with the buttons Hit, Stay and New cards. Nobody else sees it, and it works anywhere

## In a channel

- \`/blackjack\`: starts a game of ${count(rounds.value, "round")} in this channel. You are in it
- \`/blackjack 5\`: plays 5 rounds. \`/blackjack 5 time 45\` gives 45 seconds for each choice too

People say these as ordinary messages, with nothing else in them. You can too.

- in: join the table, before the cards or during a round for the next one. There is room for ${mostPlayers}
- hit: take another card, on your turn
- stay: keep what you have, on your turn
- out: leave the table

Who doesn't answer in ${count(seconds.value, "second")} stays, and leaves the table after the round.

## During a game

- \`/blackjack hit\` and \`/blackjack stay\`: the same as saying it, on your turn
- \`/blackjack next\`: deals the cards now, or goes on when someone doesn't answer
- \`/blackjack again\`: tells only you the cards, and whose turn it is
- \`/blackjack stop\`: ends the game
- \`/blackjack help channel\`: tells the channel how to play${helps.value ? ". So does anyone there who says: blackjack help" : ""}

## At any time

- \`/set blackjack.suits off\`: says only 8, and not 8 of hearts. The page of blackjack in the settings has the rest
`;

const play = (where, game, word, key, nick, isTurn) => {
  const player = game.players.find(p => p.key === key);
  if (word === "in") {
    if (player) {
      if (player.isLeaving && game.turn && game.players.indexOf(player) > game.players.indexOf(game.turn)) {
        player.isDone = player.cards.length === 0 || totalOf(player.cards) >= 21;
      }

      player.isLeaving = false;
    } else if (!seat(game, key, nick) && !game.toldFull) {
      game.toldFull = true;
      where.say(`The table is full, with ${count(mostPlayers, "player")}.`);
    }
  } else if (word === "out") {
    if (player === game.turn && player) {
      stay(where, game, `${nick} stays with ${totalOf(player.cards)}, and leaves the table after this round.`, true);
    } else if (player?.cards.length > 0) {
      player.isDone = player.isLeaving = true;
    } else {
      game.players = game.players.filter(p => p !== player);
    }
  } else if (isTurn && player && player === game.turn) {
    choose(where, game, word);
  }
};

const stateOf = game => game.phase !== "play"
  ? `${game.players.length === 0 ? "Nobody is" : `${join(game.players.map(p => p.nick))} ${game.players.length === 1 ? "is" : "are"}`} at the table. The cards come in ${count(leftOf(game), "second")}. ${scoresOf(game)}`.trim()
  : [
    `The dealer shows ${nameOf(game.dealer[0])}.`,
    ...game.players.filter(p => p.cards.length > 0).map(p => `${p.nick} has ${namesOf(p.cards)}, ${worthOf(p.cards)}.`),
    `It is ${game.turn.nick}'s turn.`, scoresOf(game),
  ].filter(s => s).join(" ");

applecat.command("blackjack", {
  usage: "[ROUNDS] [time SECONDS], or alone, hit, stay, next, again, stop, help, or help channel",
  about: "Plays the card game Blackjack in this channel. People say in to join, and then hit for another card or stay to keep what they have. Who is closer to 21 than the dealer, and not over it, gets a point. alone plays it with only you, in a window. hit and stay are your own choice, next deals now or goes on without an answer, again tells only you the cards, and stop ends the game. help tells you how to play, or everyone here with help channel",
  complete: ws => ws.length === 1 ? ["alone", "hit", "stay", "next", "again", "stop", "time", "help"] : ws.length === 2 && ws[1].toLowerCase() === "help" ? ["channel"] : null,
  async run(text, where) {
    const what = text.trim().toLowerCase().replace(/\s+/g, " ");
    if (what === "help") {
      applecat.page("Blackjack", helpPage());
      return;
    }

    if (what === "alone") {
      show(mine.isOver ? begin() : `You have ${namesOf(mine.cards)}, ${worthOf(mine.cards)}. The dealer shows ${nameOf(mine.dealer[0])}. Hit or stay?`);
      return;
    }

    if (where.kind !== "channel") {
      return "This is for a channel. /blackjack alone is for you alone, and works anywhere";
    }

    const place = where.key;
    const game = games.get(place);

    if (game && /^(hit|stay|stand|next)$/.test(what)) {
      const problem = games.whyWait(game);
      if (problem) return problem;
    }

    if (/^(hit|stay|stand|stop|again|next)$/.test(what) && !game) {
      return "There is no game here";
    }

    switch (what) {
      case "help channel":
      case "help chan":
        return where.say(howToPlay(game?.seconds ?? seconds.value));
      case "stop":
        drop(game);
        return tell(where, ["The game was stopped.", scoresOf(game)]);
      case "again":
        where.print(stateOf(game));
        return;
      case "next":
        return game.phase === "play" ? stay(where, game, `${game.turn.nick} stays with ${totalOf(game.turn.cards)}.`) : deal(where, game);
      case "hit":
      case "stay":
      case "stand":
        return game.turn && game.turn.key === where.network.fold(where.network.nick) ? choose(where, game, what) : "It isn't your turn";
    }

    const found = /^(\d{1,4})?(?: ?\btime (\d{1,4}))?$/.exec(what);
    if (!found) {
      return "Usage: /blackjack, /blackjack 5 time 45, or /blackjack alone. /blackjack help tells more";
    }

    const many = Number(found[1] ?? rounds.value);
    const time = Number(found[2] ?? seconds.value);
    if (many < 1 || many > 20) {
      return "A game can have 1 to 20 rounds, such as /blackjack 5";
    }

    if (time < 10 || time > 300) {
      return "The time for each choice can be from 10 to 300 seconds, such as /blackjack time 45";
    }

    const problem = games.whyNot(where);
    if (problem) {
      return problem;
    }

    const { network } = where;
    const started = { seconds: time, rounds: many, round: 0, phase: "join", players: [], scores: new Map(), dealer: [], deck: [], toldFull: false };
    seat(started, network.fold(network.nick), network.nick);
    return games.begin(where, started, () => {
      timeFor(started, joining.value, where => deal(where, started));
      return where.say(`Blackjack! Get closer to 21 than the dealer, but not over it. Say in to join ${network.nick}. The cards come in ${count(joining.value, "second")}.${helps.value ? " For help, say: blackjack help." : ""}`);
    });
  },
});
