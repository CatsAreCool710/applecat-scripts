// Play the card game Last Card in a channel with /lastcard, or against AppleCat with /lastcard alone
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses game_functions 1.1.0
// @group Channel games
// @apps gui cli
// @file turn.wav Sound of your turn; made for this script; GPL-3.0-or-later
// @file skip.wav Sound of a turn that you miss; made for this script; GPL-3.0-or-later
// @file draw.wav Sound of cards that you have to take; made for this script; GPL-3.0-or-later
// @file call.wav Sound of someone who says last card; made for this script; GPL-3.0-or-later
// @file won.wav Sound of a game that you win; made for this script; GPL-3.0-or-later
// @file lost.wav Sound of a game that you don't win; made for this script; GPL-3.0-or-later
//
// While you have a game on, messages in that channel that are only in, out, draw, pass, last card, catch, challenge
// or a card are for the game. If a setting lets others start one, last card start does that. The channel is told what
// is played, and each player gets their own cards in a notice that isn't shown to you. It asks no site. A game
// against AppleCat and who has won are kept on this computer only if the settings say so.

applecat.help(`
While a game is on, messages in that channel that are only in, out, draw, pass, last card, catch, challenge or a card are moves. The private notices with cards are sent by you. AppleCat doesn't show you those, since you play too.
- \`/set lastcard.mode party\`: always plays with stacking, swapping hands and jumping in
- \`/set lastcard.stacking any\`: draw cards can be answered with draw cards, in all your games. Every rule is a setting like this
- \`/set lastcard.points 500\`: always plays rounds, until someone has 500 points
- \`/set lastcard.starters known\`: others can start a game too, by saying last card start, in channels where you did since AppleCat was opened. \`all\` is for every channel, \`ops\` for its operators only, and \`me\` only for you
- \`/set lastcard.colors on\`: the channel sees the names of cards on a background of their color. Some channels don't let colored messages through, so leave it off there
- \`/set lastcard.keeps on\`: a game against AppleCat goes on after AppleCat was closed
- \`/set lastcard.sounds some\`: plays a sound for last card, for draw cards and skips against you, and at the end. \`all\` does for your turn too
- \`/set lastcard.scores on\`: remembers who has won how many games, for \`/lastcard scores\`
- \`/set lastcard.tasks 2\`: puts two wild task cards in the deck, which ask something of everyone. \`/set lastcard.task joke\` asks for a joke
- \`/set lastcard.choosing ask\`: after a wild card, a window asks for the color
See: eights, blackjack, tribes

## /lastcard
The channel is told what is played, whose turn it is and who won. People play a card by saying it, such as red 5, or wild blue. Up to 10 people can play, and when nobody joins, AppleCat plays against you.
Every rule in the settings can be typed after /lastcard or /lastcard alone, by its name, for one game only. Those with choices need one of them after the name, as in stacking any. What isn't typed is as in the settings.
- \`/lastcard\`: starts a game here. The others say in to join
- \`/lastcard alone\`: plays against AppleCat, anywhere, also when you aren't connected
- \`/lastcard alone party\`: the same with the party rules. classic, party, harsh, flip and all are such sets
- \`/lastcard alone others 4 hard\`: against four strong players
- \`/lastcard stacking any sevens jump time 60\`: starts one here with three more rules, and 60 seconds for each turn
- \`/lastcard time 90\`: during a game, changes its time. \`/lastcard time 0\` is no limit
- \`/lastcard new\`: asks how you want to play against AppleCat
- \`/lastcard cards\`: opens your cards, to choose one there
- \`/lastcard play red 5\`: plays it on your turn, the same as saying it. \`/lastcard play wild blue\` chooses blue
- \`/lastcard draw\`: takes a card, or passes after you took one
- \`/lastcard call\`: says last card for you
- \`/lastcard catch\`: catches someone who forgot to say last card
- \`/lastcard challenge\`: says that whoever played a wild draw four had another card to play
- \`/lastcard hint\`: tells what AppleCat would play with your cards, and why
- \`/lastcard watch\`: lets AppleCat's players play against each other, while you listen
- \`/lastcard flip\`: starts one with two-sided cards. \`/lastcard alone flip\` is the same against AppleCat
- \`/lastcard scores\`: tells the channel who has won most games there, and \`/lastcard scores alone\` tells you your own
- \`/lastcard next\`: deals now, or goes on without someone who doesn't answer
- \`/lastcard again\`: tells only you what is on the table, your cards and whose turn it is
- \`/lastcard stop\`: ends the game
- \`/lastcard settings\`: opens the settings of Last Card
- \`/lastcard help\`: opens the rules, and \`/lastcard help channel\` tells them to everyone here

## words
AppleCat reads these out when someone plays a wild task card, if \`lastcard.task\` is own and \`lastcard.tasks\` puts such cards in the deck. Up to 200 letters are used.
- \`/set lastcard.words Everyone sings.\`: that is what the card says
`);

const { count, join } = applecat.phrases;
const { channelGames, keptScores, shuffled, nextOf: afterOf } = applecat.use("game_functions");
const mostPlayers = 10;

// ---- The settings. Each is a check box, or a list to choose from. Those in rules can also be typed after /lastcard.
const numbered = (what, ...values) => Object.fromEntries(values.map(v => [v, count(v, what)]));
const many = { 0: "None", 1: "1", 2: "2", 3: "3", 4: "4" };
const rules = {
  deal: { tab: "New game", about: "Cards for everyone at the start", default: "7", choices: numbered("card", 3, 4, 5, 6, 7, 8, 9, 10, 12, 15) },
  points: { tab: "New game", about: "How long a game goes on", default: "0", choices: { 0: "One round", ...Object.fromEntries([100, 200, 300, 500, 1000].map(n => [n, `Rounds until someone has ${n} points`])) } },
  scoring: { tab: "New game", about: "Who gets points after a round", default: "winner", choices: { winner: "The winner, for the cards of the others", each: "Everyone, for their own cards, and the fewest points win" } },
  starts: { tab: "New game", about: "Who begins the next round", default: "next", choices: { next: "Each player in turn", winner: "Whoever won the last one", random: "Anyone, by chance" } },
  teams: { tab: "New game", about: "Play in two teams, when 4, 6, 8 or 10 play", default: false },
  places: { tab: "New game", about: "In a game of one round, go on until only one player has cards", default: false },
  draws: { tab: "Drawing cards", about: "Who can't play draws", default: "one", choices: { one: "One card", until: "Cards until one fits" } },
  drawn: { tab: "Drawing cards", about: "After drawing a card that fits", default: "drawn", choices: { drawn: "That card can be played, or kept", any: "Any card that fits can be played", must: "It is played at once", keep: "It is kept, and the turn is over" } },
  must: { tab: "Drawing cards", about: "Who has a card that fits has to play it", default: false },
  stacking: { tab: "Drawing cards", about: "Answering a draw card with a draw card, so that the next one takes them all", default: "off", choices: { off: "Not allowed", same: "With the same kind", up: "With the same kind or a stronger one", any: "With any draw card" } },
  bounce: { tab: "Drawing cards", about: "A reverse of the right color sends draw cards back", default: false },
  dodge: { tab: "Drawing cards", about: "A skip of the right color passes draw cards on", default: false },
  after: { tab: "Drawing cards", about: "Who takes cards for a draw card can still play", default: false },
  limit: { tab: "Drawing cards", about: "Who has too many cards is out", default: "0", choices: { 0: "Never", ...Object.fromEntries([15, 20, 25, 30, 40].map(n => [n, `With ${n} cards`])) } },
  calling: { tab: "Playing cards", about: "Saying last card with one card left", default: "catch", choices: { off: "Nobody has to", catch: "Who forgets can be caught", always: "Who forgets always takes cards" } },
  forgot: { tab: "Playing cards", about: "Who forgot to say last card takes", default: "2", choices: numbered("card", 1, 2, 3, 4, 5, 6) },
  four: { tab: "Playing cards", about: "A wild draw four while having the right color", default: "challenge", choices: { challenge: "Allowed, but the next one can challenge it", strict: "Not allowed", free: "Allowed" } },
  together: { tab: "Playing cards", about: "Playing several cards at once", default: "off", choices: { off: "Not allowed", same: "Cards that are the same", number: "Cards with the same number or sign, in any color" } },
  jump: { tab: "Playing cards", about: "Who has the same card as the last one can jump in, also when it isn't their turn", default: false },
  sevens: { tab: "Playing cards", about: "Who plays a 7 swaps hands with someone", default: false },
  zeros: { tab: "Playing cards", about: "After a 0, everyone passes their hand on", default: false },
  finish: { tab: "Playing cards", about: "The last card can be", default: "any", choices: { any: "Any card", number: "Only a number" } },
  first: { tab: "Playing cards", about: "The first card on the table", default: "usual", choices: { usual: "Can be a skip, reverse, draw two or wild, which counts", number: "Is always a number" } },
  skips: { tab: "Cards in the deck", about: "Skips of each color", default: "2", choices: many },
  reverses: { tab: "Cards in the deck", about: "Reverses of each color", default: "2", choices: many },
  twos: { tab: "Cards in the deck", about: "Draw twos of each color", default: "2", choices: many },
  wilds: { tab: "Cards in the deck", about: "Wilds", default: "4", choices: { ...many, 6: "6", 8: "8" } },
  fours: { tab: "Cards in the deck", about: "Wild draw fours", default: "4", choices: { ...many, 6: "6", 8: "8" } },
  everyones: { tab: "Cards in the deck", about: "Skip everyone cards of each color, to play once more", default: "0", choices: many },
  discards: { tab: "Cards in the deck", about: "Discard all cards of each color, to get rid of that color", default: "0", choices: many },
  swaps: { tab: "Cards in the deck", about: "Wild swap hands cards, to swap with someone", default: "0", choices: many },
  shuffles: { tab: "Cards in the deck", about: "Wild shuffle hands cards, to mix the cards of all and deal them again", default: "0", choices: many },
  sixes: { tab: "Cards in the deck", about: "Wild draw sixes", default: "0", choices: many },
  tens: { tab: "Cards in the deck", about: "Wild draw tens", default: "0", choices: many },
  roulettes: { tab: "Cards in the deck", about: "Wild roulettes, after which the next one draws until the chosen color comes", default: "0", choices: many },
  tasks: { tab: "Cards in the deck", about: "Wild task cards, which ask something of everyone", default: "0", choices: many },
  flips: { tab: "Cards in the deck", about: "Flip cards of each color, which turn all cards over to a second side", default: "0", choices: many },
  decks: { tab: "Cards in the deck", about: "How many decks", default: "0", choices: { 0: "As many as the players need", ...numbered("deck", 1, 2, 3, 4) } },
};
// What the sets of rules change. The rest is as at first, but how long a game goes on and such is always as in the settings.
const party = { stacking: "any", draws: "until", together: "number", jump: true, sevens: true, zeros: true };
const harsh = { stacking: "up", draws: "until", sevens: true, zeros: true, limit: "25", everyones: "2", discards: "2", sixes: "2", tens: "2", roulettes: "4" };
const modes = { classic: {}, party, harsh, flip: { flips: "2" }, all: { ...party, ...harsh, stacking: "any", bounce: true, dodge: true, swaps: "2", shuffles: "2" } };
const modeNames = { own: "As in the settings", classic: "Classic", party: "Party, with stacking, swapping hands, several cards at once and jumping in", harsh: "Harsh, with strong cards, and who has 25 cards is out", flip: "Two-sided cards, with flip cards that turn them all over", all: "Everything at once, but with one side" };
const mode = applecat.setting("mode", {
  tab: "New game", about: "Rules of a new game", default: "own",
  choices: modeNames,
});
const ruleSettings = Object.fromEntries(Object.entries(rules).map(([name, options]) => [name, applecat.setting(name, options)]));
const taskTexts = {
  nice: "Everyone says something nice about someone here.", joke: "Whoever played this tells a joke.", ate: "Everyone says what they ate last.", song: "Everyone names a song they like.",
  story: "Everyone adds a sentence to a story.", question: "Whoever played this asks a question, and everyone answers.",
};
const task = applecat.setting("task", { tab: "Cards in the deck", about: "What a wild task card asks", default: "nice", choices: { ...taskTexts, own: "Your own words, from the next box" } });
const ownTask = applecat.setting("words", { tab: "Cards in the deck", about: "Your own words for a wild task card", default: "Everyone says something nice about someone here." });
const taskNow = () => {
  const text = task.value === "own" ? [...applecat.plain(ownTask.value).replace(/[\x00-\x1f\x7f]+/g, " ").trim()].slice(0, 200).join("") : taskTexts[task.value];
  return !text ? taskTexts.nice : /[.!?]$/.test(text) ? text : `${text}.`;
};
const others = applecat.setting("others", { tab: "Against AppleCat", about: "How many play against you", default: "2", choices: Object.fromEntries(Array.from({ length: mostPlayers - 1 }, (_, i) => [i + 1, String(i + 1)])) });
const level = applecat.setting("level", { tab: "Against AppleCat", about: "How well AppleCat plays, also with a channel", default: "normal", choices: { easy: "Easy", normal: "Normal", hard: "Hard" } });
const colorsBy = applecat.setting("choosing", { tab: "Against AppleCat", about: "Choosing the color of a wild card in the window", default: "rows", choices: { rows: "Each color is a row in the list", ask: "A window asks after you chose the card" } });
const orderBy = applecat.setting("order", { tab: "Against AppleCat", about: "Order of your cards in the window, also with a channel", default: "fits", choices: { fits: "Those that fit first", color: "By color", kind: "By number or sign" } });
const keeps = applecat.setting("keeps", { tab: "Against AppleCat", about: "Keep the game, so that it goes on after AppleCat was closed", default: false });
const watching = applecat.setting("watching", { tab: "Against AppleCat", about: "Time between moves when you watch AppleCat play", default: "6", choices: { 0: "Until you choose Next move", ...numbered("second", 2, 3, 4, 5, 6, 8, 10, 15, 20, 30) } });
const explains = applecat.setting("explains", { tab: "Against AppleCat", about: "When you watch, tell why each card is played", default: false });
const scoresKept = applecat.setting("scores", { tab: "New game", about: "Remember who has won how many games, in each channel and against AppleCat", default: false });
const soundsBy = applecat.setting("sounds", { tab: "What you hear", about: "Sounds", default: "off", choices: { off: "None", some: "For last card, for draw cards and skips against you, and at the end", all: "The same, and for your turn" } });
const tellsBy = applecat.setting("tells", { tab: "What you hear", about: "On your turn against AppleCat", default: "count", choices: { count: "How many of your cards fit", names: "Which of your cards fit", all: "All your cards" } });
const reminds = applecat.setting("reminds", { tab: "What you hear", about: "Remind you to say last card, against AppleCat", default: true });
const leftBy = applecat.setting("left", { tab: "What you hear", about: "How many cards someone has left, also with a channel", default: "always", choices: { always: "After each card", few: "Only when there are 3 or fewer" } });
const lengths = (zero, ...values) => ({ ...(zero ? { 0: zero } : {}), ...numbered("second", ...values) });
const joining = applecat.setting("joining", { tab: "With a channel", about: "Time to join before the cards are dealt", default: "20", choices: lengths("", 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300) });
const seconds = applecat.setting("seconds", { tab: "With a channel", about: "Time for each turn", default: "45", choices: lengths("No limit", 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 600) });
const passing = applecat.setting("passing", { tab: "With a channel", about: "Time to play or pass after drawing", default: "0", choices: lengths("As long as a turn", 5, 10, 15, 20, 30, 45, 60, 90, 120) });
const pause = applecat.setting("pause", { tab: "With a channel", about: "Time between two rounds", default: "10", choices: lengths("", 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300) });
const warning = applecat.setting("warning", { tab: "With a channel", about: "Warning before the time is over", default: "15", choices: lengths("None", 5, 10, 15, 20, 30, 45, 60) });
const misses = applecat.setting("misses", { tab: "With a channel", about: "Who doesn't answer leaves the game", default: "2", choices: { 1: "The first time", 2: "The second time in a row", 3: "The third time in a row", 5: "The fifth time in a row", 0: "Never" } });
const fill = applecat.setting("fill", { tab: "With a channel", about: "AppleCat plays too", default: "0", choices: { 0: "Only when nobody else joins", ...Object.fromEntries([3, 4, 5, 6, 8, 10].map(n => [n, `Until there are ${n} players`])) } });
const helps = applecat.setting("helps", { tab: "With a channel", about: "Tell the channel how to play when someone there says last card help during a game", default: true });
const starters = applecat.setting("starters", { tab: "With a channel", about: "Who can start a game, by saying last card start", default: "me", choices: { me: "Only you", known: "Everyone, in channels where you started one since AppleCat was opened", ops: "You and the operators, in all your channels", all: "Everyone, in all your channels" } });
const showsColors = applecat.setting("colors", { tab: "With a channel", about: "Show cards in their colors to those who see the channel, with the same words", default: false });

// The words for a time in the command. Nobody can play in less than 5 seconds.
const timeWords = { time: seconds, pass: passing, join: joining, pause, warning };
const timesOf = () => Object.fromEntries(Object.entries(timeWords).map(([word, setting]) => [word, Number(setting.value)]));
const wrongTime = (word, value) => {
  const most = word === "time" || word === "pass" ? 600 : 300;
  const zero = word !== "join" && word !== "pause";
  return Number.isInteger(value) && value <= most && (value >= 5 || (zero && value === 0)) ? null : `${word} can be from 5 to ${most} seconds${zero ? ", or 0" : ""}`;
};
// Numbers are chosen as texts.
const asValue = value => typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
const usualRules = name => Object.fromEntries(Object.entries(rules).map(([rule, { default: usual }]) => [rule, name === "own" ? ruleSettings[rule].value : modes[name][rule] ?? (rules[rule].tab === "New game" ? ruleSettings[rule].value : usual)]));
// How a game is to be, from the words after /lastcard. Gives a text as problem when one isn't known.
const wantedOf = (words = []) => {
  const wanted = { mode: mode.value, chosen: {}, times: {}, others: Number(others.value), level: level.value };
  const left = [...words];
  while (left.length > 0) {
    const word = left.shift();
    const rule = Object.hasOwn(rules, word) ? rules[word] : null;
    if (word === "own" || Object.hasOwn(modes, word)) {
      wanted.mode = word;
    } else if (/^(easy|normal|hard)$/.test(word)) {
      wanted.level = word;
    } else if (word === "others") {
      wanted.others = Number(left.shift());
      if (!(Number.isInteger(wanted.others) && wanted.others >= 1 && wanted.others < mostPlayers)) {
        return { problem: `others can be from 1 to ${mostPlayers - 1}` };
      }
    } else if (Object.hasOwn(timeWords, word)) {
      wanted.times[word] = /^\d{1,4}$/.test(left[0] ?? "") ? Number(left.shift()) : NaN;
      const problem = wrongTime(word, wanted.times[word]);
      if (problem) {
        return { problem };
      }
    } else if (rule?.choices) {
      const choice = left.shift() ?? "";
      if (!Object.hasOwn(rule.choices, choice)) {
        return { problem: `${word} can be ${Object.keys(rule.choices).slice(0, -1).join(", ")} or ${Object.keys(rule.choices).at(-1)}` };
      }

      wanted.chosen[word] = choice;
    } else if (rule) {
      wanted.chosen[word] = /^(on|off)$/.test(left[0] ?? "") ? left.shift() === "on" : true;
    } else {
      return { problem: `${word} is no rule of Last Card. /lastcard help tells what there is` };
    }
  }

  const its = Object.fromEntries(Object.entries({ ...usualRules(wanted.mode), ...wanted.chosen }).map(([rule, value]) => [rule, asValue(value)]));
  // Nobody is out with the cards of the start.
  return { ...wanted, rules: { ...its, limit: its.limit && Math.max(its.limit, its.deal + 5) } };
};

// ---- The cards.
let random = Math.random;
let shuffle = shuffled;
const colors = ["red", "yellow", "green", "blue"];
// The second side of cards, in a game with flip cards.
const darkColors = ["orange", "teal", "pink", "purple"];
const allColors = [...colors, ...darkColors];
const colorsOf = game => game.isDark ? darkColors : colors;
const darkKinds = { "draw two": "draw five", skip: "skip everyone", "wild draw four": "wild roulette" };
const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const signs = { skip: "skips", reverse: "reverses", "draw two": "twos", "skip everyone": "everyones", "discard all": "discards", flip: "flips" };
const plainKinds = [...digits, ...Object.keys(signs), "draw five"];
const wildKinds = { wild: "wilds", "wild draw four": "fours", "wild draw six": "sixes", "wild draw ten": "tens", "wild swap hands": "swaps", "wild shuffle hands": "shuffles", "wild roulette": "roulettes", "wild task": "tasks" };
const kinds = [...plainKinds, ...Object.keys(wildKinds)];
const draws = { "draw two": 2, "draw five": 5, "wild draw four": 4, "wild draw six": 6, "wild draw ten": 10 };
const isWild = card => card.color === null;
const isDigit = card => card.kind.length === 1;
const same = (one, other) => one.color === other.color && one.kind === other.kind;
const nameOf = card => isWild(card) ? card.kind : `${card.color} ${card.kind}`;
const several = (kind, n) => ({ color: kind.startsWith("wild") ? null : undefined, kind, n });
// One deck has one 0 and two of each other number in each color.
const oneDeck = its => [
  ...[...digits.map(d => several(d, d === "0" ? 1 : 2)), ...Object.entries(signs).map(([kind, rule]) => several(kind, its[rule]))].flatMap(({ kind, n }) => colors.flatMap(color => Array.from({ length: n }, () => ({ color, kind })))),
  ...Object.entries(wildKinds).flatMap(([kind, rule]) => Array.from({ length: its[rule] }, () => ({ color: null, kind }))),
];
let newDeck = (its, players) => {
  const size = oneDeck(its).length;
  const decks = its.decks || Math.min(4, Math.ceil((players * (its.deal + 6) + 10) / size));
  // With one deck for many people, there may not be enough to begin with.
  const enough = Math.max(decks, Math.ceil((players * its.deal + 20) / size));
  const cards = shuffle(Array.from({ length: enough }, () => oneDeck(its)).flat());
  if (its.flips > 0) {
    addBacks(cards);
  }

  return cards;
};
// Which second side goes with which first one is chance.
const addBacks = cards => {
  const backs = shuffle(cards.map(c => ({ color: isWild(c) ? null : darkColors[colors.indexOf(c.color)], kind: darkKinds[c.kind] ?? c.kind })));
  cards.forEach((c, i) => { c.back = backs[i]; });
};
const colorAt = card => isWild(card) ? allColors.length : allColors.indexOf(card.color);
const inOrder = (a, b) => colorAt(a) - colorAt(b) || kinds.indexOf(a.kind) - kinds.indexOf(b.kind);
const sorted = cards => cards.slice().sort(inOrder);
const distinct = cards => cards.filter((c, i) => cards.findIndex(other => same(c, other)) === i);
const namesOf = cards => join(distinct(sorted(cards)).map(c => {
  const n = cards.filter(other => same(c, other)).length;
  return n > 1 ? `${n} times ${nameOf(c)}` : nameOf(c);
}));
// "Red: 3, 5 and skip. Wild: wild draw four." is much shorter to hear than every card with its color.
const byColor = cards => [...allColors, null]
  .map(color => [color, sorted(cards).filter(c => c.color === color)]).filter(([, its]) => its.length > 0)
  .map(([color, its]) => `${color ? color[0].toUpperCase() + color.slice(1) : "Wild"}: ${join(its.map(c => color ? c.kind : c.kind === "wild" ? "plain" : c.kind.slice(5)))}.`).join(" ");
// The names of cards on their color, for who looks at them. The words stay, since many people listen or see no colors.
const inks = { red: "00,04", yellow: "01,08", green: "00,03", blue: "00,02", orange: "01,07", teal: "00,10", pink: "01,13", purple: "00,06", wild: "00,01" };
const longFirst = names => names.slice().sort((a, b) => b.length - a.length).join("|");
const cardWords = new RegExp(`\\b(?:(${allColors.join("|")}|wild): [^.:]+\\.|(${allColors.join("|")}) (?:${longFirst(plainKinds)})|(${longFirst(Object.keys(wildKinds))})|(?<=\\b(?:chooses|on|takes) )(${allColors.join("|")}))(?![\\p{L}\\p{N}])`, "giu");
const inkOf = text => text.replace(cardWords, (found, group, card, wild, chosen) => `\x03${inks[(card || chosen || group || "wild").toLowerCase()]}${found}\x0f`);
// Each color of a hand is a sentence of its own then, so that no message is cut inside one.
const inColor = sentences => showsColors.value ? sentences.flatMap(s => inkOf(s).split(/(?<=\x0f) (?=\x03)/)) : sentences;
const worth = card => isDigit(card) ? Number(card.kind) : isWild(card) ? 50 : 20;
// The color that someone has most of, for a wild card played without saying which.
const bestColor = (game, cards) => {
  const has = color => cards.filter(c => c.color === color).length;
  return colorsOf(game).reduce((best, color) => has(color) > has(best) ? color : best);
};

// ---- What can be played.
// While cards are waiting to be taken, only some cards pass them on.
const stacks = (game, card) => {
  const n = draws[card.kind] ?? 0;
  const { stacking, bounce, dodge } = game.rules;
  return n > 0 ? stacking === "any" || (stacking === "same" && n === game.lastDraw) || (stacking === "up" && n >= game.lastDraw)
    : card.color === game.color && ((bounce && card.kind === "reverse") || (dodge && card.kind === "skip"));
};
const fits = (game, card) => game.penalty > 0 ? stacks(game, card) : game.color === null || isWild(card) || card.color === game.color || card.kind === game.top.kind;
// How many cards someone has left after these.
const leftAfter = (player, cards) => player.cards.filter(c => !cards.includes(c) && !(cards[0].kind === "discard all" && cards.some(d => d.color === c.color))).length;
const canPlay = (game, player, card, cards = [card]) => fits(game, card)
  && (!player.only || player.only === card)
  && !(game.offered && !same(card, game.top))
  && !(game.rules.finish === "number" && !isDigit(card) && leftAfter(player, cards) === 0)
  && !(game.rules.four === "strict" && card.kind === "wild draw four" && game.penalty === 0 && player.cards.some(c => c.color === game.color));
const playable = (game, player) => player.cards.filter(c => canPlay(game, player, c));
// Cards go together when one that fits comes first. These can be the last one, whose color counts.
const goTogether = (game, cards) => cards.length > 1 && !/^(skip everyone|discard all|wild swap hands|wild shuffle hands|wild roulette)$/.test(cards[0].kind)
  && (game.rules.together === "number" ? cards.every(c => c.kind === cards[0].kind) : game.rules.together === "same" && cards.every(c => same(c, cards[0])));
const endings = (game, player, cards) => player.only || game.offered || !goTogether(game, cards) ? [] : cards.filter(c => cards.some(other => other !== c && canPlay(game, player, other, cards)));
const arranged = (game, player, cards, last) => {
  const first = cards.find(c => c !== last && canPlay(game, player, c, cards));
  return [first, ...cards.filter(c => c !== first && c !== last), last];
};
const groupsOf = (game, player) => game.rules.together === "off" ? [] : distinct(player.cards)
  .filter((c, i, all) => game.rules.together === "same" || all.findIndex(other => other.kind === c.kind) === i)
  .map(c => player.cards.filter(other => game.rules.together === "same" ? same(other, c) : other.kind === c.kind))
  .filter(its => endings(game, player, its).length > 0);
// Whether someone has to be chosen for this card. With only one other there is no choice.
const swapsWith = (game, player, cards) => ((game.rules.sevens && cards.at(-1).kind === "7") || cards.at(-1).kind === "wild swap hands") && leftAfter(player, cards) > 0;
const fewest = players => players.reduce((best, p) => p.cards.length < best.cards.length ? p : best);

// ---- What someone means with "red 5", "r5", "skip", "wild blue", "+4 red", "red 7 bob", "all 5" or "draw". Nothing when it is only talk.
const colorPattern = `(${allColors.join("|")}|r|y|g|b|o|t)`;
const signWords = [["skip everyone", "skip (?:everyone|all)"], ["discard all", "discard(?: all)?"], ["draw two", "draw (?:two|2)|\\+2"], ["draw five", "draw (?:five|5)|\\+5"], ["flip", "flip"], ["skip", "skip"], ["reverse", "reverse"], ...digits.map(d => [d, d])];
const wildWords = [["wild draw four", "(?:wild )?(?:draw (?:four|4)|\\+4)"], ["wild draw six", "(?:wild )?(?:draw (?:six|6)|\\+6)"], ["wild draw ten", "(?:wild )?(?:draw (?:ten|10)|\\+10)"], ["wild swap hands", "(?:wild )?swap hands|wild swap"], ["wild shuffle hands", "(?:wild )?shuffle hands|wild shuffle"], ["wild roulette", "(?:wild )?roulette"], ["wild task", "(?:wild )?task"], ["wild", "wild"]];
const patternOf = words => words.map(([, pattern]) => pattern).join("|");
const kindOf = text => [...signWords, ...wildWords].find(([, pattern]) => new RegExp(`^(?:${pattern})$`).test(text))[0];
const colorOf = text => text ? allColors.find(c => text.length === 1 ? c[0] === text : c === text) : undefined;
const cardAt = new RegExp(`(?:(?:${colorPattern} |([rygbot])(?=\\d|\\+[25]))?(${patternOf(signWords)})|(${patternOf(wildWords)})(?: ${colorPattern})?)(?: |$)`, "y");
const parse = (text, isPlayer = () => false) => {
  const said = text.trim().toLowerCase().replace(/^[\s"'(]+|[\s"').!]+$/g, "").replace(/\s+/g, " ");
  if (/^(draw|pass)$/.test(said)) {
    return { isDraw: true };
  }

  if (said === "challenge") {
    return { isChallenge: true };
  }

  if (/^last ?card$/.test(said)) {
    return { isLastCard: true };
  }

  const caught = /^catch(?: (.+))?$/.exec(said);
  if (caught) {
    return !caught[1] || isPlayer(caught[1]) ? { isCatch: true, who: caught[1] } : null;
  }

  // "red 5, last card" does both, and so does "red 5 last".
  const both = /^(.+?)[,.!]? (?:and )?last(?: ?card)?$/.exec(said);
  if (both) {
    const card = parse(both[1], isPlayer);
    return card?.kind ? { ...card, saysLast: true } : null;
  }

  const row = said.replace(/^play (the |a )?/, "").replace(/ ?(?:[,&]| and | then ) ?/g, " ").replace(/\s+/g, " ")
    .replace(/^all (my |the )?/, "all ").replace(new RegExp(`^(\\d|skip|reverse|flip) (${allColors.join("|")})$`), "$2 $1");
  const isAll = row.startsWith("all ");
  const cards = [];
  for (let at = isAll ? 4 : 0; at < row.length;) {
    cardAt.lastIndex = at;
    const found = cardAt.exec(row);
    if (!found) {
      return null;
    }

    at += found[0].length;
    cards.push(found[3] ? { color: colorOf(found[1] ?? found[2]), kind: kindOf(found[3]) } : { kind: kindOf(found[4]), chosen: colorOf(found[5]), isWild: true });

    // What comes after a card may be who to swap with.
    const target = row.slice(at).replace(/^(?:with|swap(?: with)?) /, "");
    if (cards.length === 1 && target && /^(7|wild swap hands)$/.test(cards[0].kind) && isPlayer(target)) {
      return { ...cards[0], target, ...(isAll ? { isAll } : {}) };
    }
  }

  // "5 4 3" is someone counting, and no cards.
  if (cards.length === 0 || cards.some(c => c.kind !== cards[0].kind) || (cards.length > 1 && (isAll || cards.some(c => !c.color && !c.isWild)))) {
    return null;
  }

  return cards.length > 1 ? { ...cards.at(-1), cards } : isAll ? { ...cards[0], isAll } : cards[0];
};

// ---- What is said.
const bots = ["AppleCat", "Mia", "Leo", "Nina", "Oscar", "Ruby", "Sam", "Tess", "Walt", "Zoe"];
const big = text => text[0].toUpperCase() + text.slice(1);
const aCard = card => isWild(card) ? `a ${card.kind}` : nameOf(card);
const someCards = cards => cards.length === 1 ? "a card" : count(cards.length, "card");
const topOf = game => game.color === null ? "a wild, so any card fits" : isWild(game.top) ? game.color : nameOf(game.top);
const tableOf = game => game.color === null ? "A wild is on top, and any card fits." : isWild(game.top) ? `${big(aCard(game.top))} is on top, and it takes ${game.color}.` : `${big(nameOf(game.top))} is on top.`;
const hasStack = game => game.rules.stacking !== "off";
const stackWords = game => [
  !hasStack(game) ? "" : game.rules.stacking === "same" ? `another ${Object.keys(draws).find(k => draws[k] === game.lastDraw)}` : game.rules.stacking === "up" && game.lastDraw > 2 ? `a card for ${game.lastDraw} or more` : "a draw card",
  game.rules.bounce ? `a ${game.color} reverse` : "", game.rules.dodge ? `a ${game.color} skip` : "",
].filter(w => w);
const neededOf = game => game.penalty > 0 ? stackWords(game).join(" or ") || "no card now" : isWild(game.top) ? `${game.color} or a wild` : `${game.color}, another ${game.top.kind}, or a wild`;
const youOr = (game, player, one, you) => game.isAlone && player.isYou ? `You ${you}` : `${player.nick} ${one}`;
// Who does what, in one sentence, where You isn't always first.
const together = parts => big(join(parts.map(part => part.replace(/^You(?= |$)/, "you"))));
const namesIn = (game, players) => join(players.map(p => game.isAlone && p.isYou ? "you" : p.nick));
const eachHas = (game, players, what) => together(players.map(p => `${youOr(game, p, "has", "have")} ${what(p)}`));
const cardsOf = p => count(p.cards.length, "card");
const matesOf = (game, player) => game.hasTeams ? game.seats.filter(p => p.team === player.team) : [player];

const placeAlone = "alone";
const placeWatched = "watched";
const games = channelGames({
  name: "Last Card",
  command: "lastcard",
  calls: ["last card"],
  people: ["seats"],
  seats: "seats",
  replaced: (game, player) => leave(game, player),
  // Who is behind a bridge isn't in the channel, and would lose the place when the cards come.
  bridged: false,
  // Everything else is left alone.
  heard(game, { text, key, nick, isOwn }) {
    const word = /^[\s"'(]*(in|out)[\s"').!]*$/i.exec(text)?.[1].toLowerCase();
    const wanted = word ? null : parse(text, name => Boolean(playerCalled(game, name)));
    if (word || wanted) {
      // What someone says before their turn is no move, also when it is their turn by the time of the answer.
      const isTurn = game.turn?.key === key;
      games.soon(game, () => act(game, word, wanted, { key, nick, isYou: isOwn, isTurn }));
    }
  },
  help: game => howToPlay(turnSeconds(game), game.rules),
  helps: () => helps.value,
  again: game => game.phase === "play" ? inColor([turnOf(game, game.turn)]).join(" ") : "",
  ended: game => {
    game.turn = undefined;
    if (game.place === placeAlone) {
      store.remove("game");
    }

    refresh(game);
  },
});
const { isOn: isPlaying, channelOf, drop, later, leftOf } = games;
const playerCalled = (game, name) => game.players.find(p => p.nick.toLowerCase() === name.toLowerCase());

// ---- The user's own cards, in a window: those that fit come first, and Enter plays one.
let viewed = null;
const youIn = game => game.players.find(p => p.isYou);
const times = (player, card) => {
  const n = player.cards.filter(c => same(c, card)).length;
  return n > 1 ? `, ${n} times` : "";
};
const rowsOf = game => {
  const you = isPlaying(game) && game.phase === "play" ? youIn(game) : null;
  if (!you) {
    return [];
  }

  const shownOrder = orderBy.value === "kind" ? (a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || colorAt(a) - colorAt(b) : inOrder;
  const cards = distinct(you.cards.slice().sort(shownOrder));
  if (game.turn !== you) {
    return cards.map(c => ({ key: nameOf(c), text: `${nameOf(c)}${times(you, c)}`, wanted: c }));
  }

  // A wild card is there once for each color, unless a window asks for it.
  const inColors = (key, text, wanted) => colorsBy.value === "ask" ? [{ key, text: `${text}, and choose a color`, wanted, asksColor: true }]
    : colorsOf(game).map(color => ({ key: `${key} ${color}`, text: `${text}, and then ${color}`, wanted: { ...wanted, chosen: color } }));
  const swap = its => its[0].kind === "7" && swapsWith(game, you, its) ? ", and swap hands" : "";
  const good = distinct(sorted(playable(game, you)));
  const rows = [
    ...good.filter(c => !isWild(c)).map(c => ({ key: nameOf(c), text: `${nameOf(c)}${times(you, c)}${swap([c])}`, wanted: { color: c.color, kind: c.kind }, card: c })),
    ...groupsOf(game, you).flatMap(its => isWild(its[0]) ? inColors(`all ${its[0].kind}`, `All ${its.length}: ${its[0].kind}`, { cards: its, kind: its[0].kind }).map(row => ({ ...row, card: its[0] }))
      : distinct(endings(game, you, its)).map(last => {
        const row = arranged(game, you, its, last);
        return { key: `all ${nameOf(last)}`, text: `Together: ${join(row.map(nameOf))}${swap(row)}`, wanted: { cards: row, kind: last.kind, color: last.color }, card: last };
      })),
    ...good.filter(isWild).flatMap(c => inColors(c.kind, `${c.kind}${times(you, c)}${swap([c])}`, { kind: c.kind }).map(row => ({ ...row, card: c }))),
    ...cards.filter(c => !good.some(g => same(g, c))).map(c => ({ key: `${nameOf(c)} no`, text: `${nameOf(c)}${times(you, c)}, doesn't fit`, wanted: { color: c.color ?? undefined, kind: c.kind }, card: c })),
  ];
  return orderBy.value === "fits" ? rows : rows.sort((a, b) => shownOrder(a.card, b.card));
};
// What is on the table and what happened, below the cards, for who reads it and doesn't only hear it. In a channel the messages tell the rest.
const shownOf = game => {
  const news = game.isAlone ? game.heard.length > 0 ? game.heard.join(" ") : game.last : "";
  const isOn = isPlaying(game) && game.phase === "play";
  return [
    ...(game.isAlone && !isOn ? [{ key: "again", text: game.isWatched ? "Watch another game with the same rules" : "New game with the same rules", run: () => begin(game.wanted, game.isWatched) }] : []),
    ...(game.isWatched && isOn ? [{ key: "next", text: "Next move", run: () => nextMove(game) }, ...game.players.map(p => ({ key: `hand ${p.nick}`, text: `${p.nick}. ${byColor(p.cards)}` }))] : []),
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

// One sound for all that happened at once: the one that matters most.
const soundOrder = ["turn", "skip", "draw", "call", "lost", "won"];
const note = (game, sound) => {
  if (soundOrder.indexOf(sound) > soundOrder.indexOf(game.sound)) {
    game.sound = sound;
  }
};
const ring = game => {
  const { sound } = game;
  game.sound = null;
  if (sound && soundsBy.value !== "off" && (sound !== "turn" || soundsBy.value === "all")) {
    applecat.play(`${sound}.wav`);
  }
};

// Everyone hears this. Alone it is spoken once the move is done, all together.
const tell = (game, sentences) => {
  if (game.isAlone) {
    game.heard.push(...sentences.filter(s => s));
    return true;
  }

  ring(game);
  return games.say(game, inColor(sentences.filter(s => s)));
};
// Only this player hears it.
const whisper = (game, player, sentences) => {
  if (game.isAlone) {
    game.heard.push(...sentences.filter(s => s));
  } else if (!player.isBot) {
    games.whisper(game, player, inColor(sentences.filter(s => s)));
  }
};
// What someone did wrong. Not again and again, so that nobody can make you flood the network with answers.
const correct = (game, player, problem) => {
  const text = `${problem}${/[?.]$/.test(problem) ? "" : "."}`;
  const rest = (player.told ?? 0) + 4_000 - Date.now();
  if (game.isAlone || player.isYou || rest <= 0) {
    player.told = Date.now();
    whisper(game, player, [text]);
    return;
  }

  // Only the last one is told when it is time.
  if (!player.problem) {
    applecat.after(rest / 1000, () => {
      const last = player.problem;
      player.problem = null;
      if (last && isPlaying(game) && game.players.includes(player)) {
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
    ring(game);
    refresh(game);
    keep(game);
  }
};

// ---- What cards do.
const nextOf = (game, player) => afterOf(game.players, player, game.isBack);
const clear = game => Object.assign(game, { penalty: 0, lastDraw: 0, skips: 0, bluff: null, roulette: false, isAgain: false });
// Out of this round, with the cards back in the deck.
const putAway = (game, player) => {
  player.lost = worthOf(player.cards);
  game.bluff = game.bluff?.by === player ? null : game.bluff;
  game.used.push(...player.cards);
  player.cards = [];
  game.players = game.players.filter(p => p !== player);
};
// Out of the whole game. What was waiting for them isn't for the next one.
const remove = (game, player) => {
  if (game.turn === player) {
    clear(game);
    game.offered = null;
  }

  putAway(game, player);
  game.seats = game.seats.filter(p => p !== player);
};
// A card from the deck, which is made again of what was played when it is empty. Nothing when all are in people's hands.
const take = (game, player) => {
  if (game.deck.length === 0) {
    game.deck = shuffle(game.used.splice(0));
  }

  const card = game.deck.shift();
  if (card) {
    player.cards.push(card);
    Object.assign(player, { hasSaid: false, saysLast: false, forgot: null });
    game.stuck = 0;
  } else {
    game.stuck++;
    game.empty++;
  }

  return card;
};
const hasTooMany = (game, player) => game.rules.limit > 0 && player.cards.length >= game.rules.limit;
// Takes cards until there are enough, or none are left, or it is too many.
const takeWhile = (game, player, isMore) => {
  const cards = [];
  while (isMore(cards) && !hasTooMany(game, player)) {
    const card = take(game, player);
    if (!card) {
      break;
    }

    cards.push(card);
  }

  return cards;
};
const takeMany = (game, player, n) => takeWhile(game, player, cards => cards.length < n);
// "bob takes 2 cards", of which only bob hears which ones.
const taking = (game, player, cards) => {
  const names = join(cards.map(nameOf));
  if (player.isYou && cards.length > 1) {
    note(game, "draw");
  }

  if (!game.isAlone && cards.length > 0) {
    whisper(game, player, [`You get ${names}.`]);
  }

  return cards.length === 0 ? youOr(game, player, "can't take a card", "can't take a card") : `${youOr(game, player, "takes", "take")} ${someCards(cards)}${game.isAlone && player.isYou ? `, ${names},` : ""}`;
};
// Which cards someone took is between commas, and none belongs before the full stop.
const dot = text => `${text.replace(/,$/, "")}.`;
const missing = (game, player) => game.isAlone && player.isYou ? "miss a turn" : "misses a turn";
// Whoever has too many cards is out. Gives whether that is so.
const isOut = (game, player, news) => {
  if (!hasTooMany(game, player)) {
    return false;
  }

  news.push(`${youOr(game, player, "has", "have")} ${count(player.cards.length, "card")}, and ${game.isAlone && player.isYou ? "are" : "is"} out.`);
  putAway(game, player);
  return true;
};
// Takes all the cards that the draw cards were for.
const pay = (game, player) => {
  const cards = takeMany(game, player, game.penalty);
  Object.assign(game, { penalty: 0, lastDraw: 0, bluff: null });
  return dot(`${taking(game, player, cards)}${game.rules.after ? "" : ` and ${missing(game, player)}`}`);
};
// Says that a wild draw four was played with a card of the right color in the hand. Gives whether that is true.
const callBluff = (game, player, news) => {
  const { by, had, color } = game.bluff;
  const start = `${youOr(game, player, "challenges", "challenge")} ${game.isAlone && by.isYou ? "you" : by.nick}.`;
  if (had) {
    const cards = takeMany(game, by, game.penalty);
    Object.assign(game, { penalty: 0, lastDraw: 0, bluff: null });
    news.push(`${start} ${youOr(game, by, "had", "had")} ${color}.`, dot(taking(game, by, cards)));
    isOut(game, by, news);
    return true;
  }

  game.penalty += 2;
  news.push(`${start} ${youOr(game, by, "had", "had")} no ${color}.`, pay(game, player));
  return false;
};

// Whoever has other cards now hears which, and needs to say nothing of them.
const otherCards = "You have other cards now.";
const newHands = (game, players, isOther = true) => players.filter(p => !p.isBot).forEach(p => {
  // Against AppleCat the window has them, and they are told once, when it is the user's turn.
  if (game.isAlone) {
    game.newCards = isOther || game.newCards === otherCards ? otherCards : "Your cards are turned over.";
  } else {
    whisper(game, p, [isOther ? otherCards : "Your cards are turned over.", byColor(p.cards)]);
  }
});
// With cards of someone else, nobody has to say last card for them.
const otherHands = (game, players) => {
  players.forEach(p => Object.assign(p, { hasSaid: true, saysLast: false, forgot: null }));
  newHands(game, players);
};
// Every card shows its other side, in hands, in the deck and on the table.
const turnOver = game => {
  for (const card of [game.top, ...game.deck, ...game.used, ...game.players.flatMap(p => p.cards)]) {
    const { color, kind, back } = card;
    if (back) {
      Object.assign(card, back, { back: { color, kind } });
    }
  }

  Object.assign(game, { isDark: !game.isDark, color: game.top.color, canJump: false, bluff: null });
  newHands(game, game.players, false);
  return `All cards are turned over, and the colors are ${join(colorsOf(game))} now. ${tableOf(game)}`;
};
const swapHands = (game, player, target) => {
  [player.cards, target.cards] = [target.cards, player.cards];
  otherHands(game, [player, target]);
  return `${youOr(game, player, "swaps", "swap")} hands with ${game.isAlone && target.isYou ? "you" : target.nick}. ${eachHas(game, [player, target], cardsOf)} now.`;
};
const passHands = game => {
  const before = new Map(game.players.map(p => [p, p.cards]));
  game.players.forEach(p => { nextOf(game, p).cards = before.get(p); });
  otherHands(game, game.players);
  return `Everyone passes their hand on. ${eachHas(game, game.players, p => p.cards.length)} now.`;
};
const shuffleHands = (game, player) => {
  const cards = shuffle(game.players.flatMap(p => p.cards));
  game.players.forEach(p => { p.cards = []; });
  for (let to = player; cards.length > 0;) {
    to = nextOf(game, to);
    to.cards.push(cards.shift());
  }

  otherHands(game, game.players);
  return `All hands are shuffled and dealt again. ${eachHas(game, game.players, p => p.cards.length)} now.`;
};

// Puts cards on the table, and gives what is told of it. What they do to the next one is kept in the game.
const put = (game, player, cards, chosen, why) => {
  const wasPenalty = game.penalty;
  const [first, last] = [cards[0], cards.at(-1)];
  const others = first.kind === "discard all" ? player.cards.filter(c => !cards.includes(c) && c.color === first.color) : [];
  const had = game.color !== null && player.cards.some(c => !cards.includes(c) && c.color === game.color);
  const bluff = first.kind === "wild draw four" && wasPenalty === 0 && game.color !== null && game.rules.four === "challenge" ? { by: player, had, color: game.color } : null;
  player.cards = player.cards.filter(c => !cards.includes(c) && !others.includes(c));
  game.used.push(...(game.top ? [game.top] : []), ...others, ...cards.slice(0, -1));
  Object.assign(game, { top: last, color: isWild(last) ? chosen ?? bestColor(game, player.cards) : last.color, stuck: 0, bluff, canJump: true, haveLooked: false, offered: null });

  let more = "";
  const n = draws[first.kind];
  if (n) {
    game.penalty += n * cards.length;
    game.lastDraw = n;
    more = wasPenalty > 0 ? ` That makes ${count(game.penalty, "card")}.` : "";
  } else if (first.kind === "reverse" && (game.players.length > 2 || wasPenalty > 0)) {
    // With two players there is no other way around.
    if (cards.length % 2 === 1) {
      game.isBack = !game.isBack;
      more = wasPenalty > 0 ? ` The ${count(game.penalty, "card")} go back.` : " Now it goes the other way.";
    }
  } else if ((first.kind === "skip" || first.kind === "reverse") && wasPenalty === 0) {
    game.skips = first.kind === "skip" ? Math.min(cards.length, game.players.length - 1) : 1;
  } else if (first.kind === "skip everyone") {
    game.isAgain = true;
    more = " Everyone else misses a turn.";
  } else if (first.kind === "wild roulette") {
    game.roulette = true;
  } else if (first.kind === "wild task") {
    more = ` ${taskNow()}`;
  }

  const what = cards.length === 1 ? aCard(last) : isWild(last) ? `${cards.length} times ${last.kind}` : join(cards.map(nameOf));
  const you = game.isAlone && player.isYou;
  const left = player.cards.length;
  return `${youOr(game, player, "plays", "play")} ${what}${isWild(last) ? ` and ${you ? "choose" : "chooses"} ${game.color}` : ""}${why ? `, since ${why}` : ""}${left > 0 && (leftBy.value === "always" || left <= 3) ? `, with ${count(left, "card")} left` : ""}.${others.length > 0 ? ` ${count(others.length, "other card")} of that color ${others.length === 1 ? "goes" : "go"} too.` : ""}${left > 0 ? more : ""}`;
};

// ---- Saying last card, and catching who forgot it.
const forget = (game, player, news) => {
  const cards = takeMany(game, player, game.rules.forgot);
  news.push(dot(taking(game, player, cards)));
  return isOut(game, player, news);
};
const chanceOf = (game, easy, normal, hard) => ({ easy, normal, hard })[game.level];
const sayLast = (game, player, news) => {
  if (game.rules.calling === "off" || player.cards.length !== 1) {
    player.saysLast = false;
    return;
  }

  if (player.isBot ? random() >= chanceOf(game, 0.3, 0.1, 0) : player.saysLast) {
    player.hasSaid = true;
    note(game, "call");
    if (player.saysLast !== "told") {
      news.push(`${youOr(game, player, "says", "say")} last card!`);
    }

    return;
  }

  const forgot = youOr(game, player, "forgot to say last card", "forgot to say last card");
  if (game.rules.calling === "always") {
    news.push(`${forgot}.`);
    forget(game, player, news);
    return;
  }

  // Others can catch them until the next one has played.
  const chance = player.forgot = {};
  const catcher = player.isBot ? null : game.players.find(p => p.isBot && !(game.hasTeams && p.team === player.team));
  if (!catcher) {
    return;
  }

  if (!game.isAlone) {
    // People get some time to say it in a message of its own.
    games.soon(game, () => {
      if (player.forgot === chance && game.players.includes(catcher) && random() < chanceOf(game, 0.25, 0.5, 1)) {
        catchOne(game, catcher, player);
      }
    }, 5);
  } else if (random() < chanceOf(game, 0.25, 0.5, 1)) {
    news.push(`${forgot}, and ${catcher.nick} catches you.`);
    forget(game, player, news);
  } else {
    player.forgot = null;
    news.push(`${forgot}, and nobody noticed.`);
  }
};
// Gives a text when there is nobody to catch.
const catchOne = (game, player, who) => {
  const caught = who ?? game.players.find(p => p !== player && p.forgot);
  if (game.rules.calling !== "catch" || !caught?.forgot || caught === player) {
    return game.rules.calling === "catch" ? `${caught && caught !== player ? caught.nick : "Nobody"} ${caught && caught !== player ? "didn't forget" : "forgot"} to say last card` : "Nobody can be caught in this game";
  }

  const news = [`${youOr(game, player, "catches", "catch")} ${caught.nick}, who forgot to say last card.`];
  const after = nextOf(game, caught);
  const wasTurn = game.turn === caught;
  if (forget(game, caught, news) && (wasTurn || ending(game))) {
    return void goOn(game, news, wasTurn ? after : game.turn);
  }

  tell(game, news);
  refresh(game);
};
// At any time with one card left, or before playing the second to last one.
const callLast = (game, player, isHeard) => {
  const isNearly = player.cards.length <= 2 || game.rules.together !== "off" || game.rules.discards > 0;
  if (game.rules.calling === "off") {
    return "Nobody has to say that in this game";
  }

  if (player.cards.length === 1) {
    if (player.hasSaid) {
      return "You said it already";
    }

    Object.assign(player, { hasSaid: true, forgot: null });
  } else if (game.turn === player && isNearly) {
    player.saysLast = "told";
  } else {
    return `You have ${count(player.cards.length, "card")}`;
  }

  if (!isHeard) {
    tell(game, [`${youOr(game, player, "says", "say")} last card${game.isAlone && player.saysLast ? ". Now play your card." : "!"}`]);
  }
};

// ---- The end of a round, and of the game.
const worthOf = cards => cards.reduce((sum, card) => sum + worth(card), 0);
// Games against AppleCat, and how many each person has won in each channel.
const score = { played: 0, won: 0, ...store.get("alone", {}) };
const points = keptScores();
const ownScore = () => `You have won ${score.won} of ${count(score.played, "game")} against AppleCat`;
const pointsOf = game => {
  const teams = game.hasTeams ? [1, 2].map(t => game.seats.filter(p => p.team === t)).filter(t => t.length > 0) : game.seats.map(p => [p]);
  return `${together(teams.map(t => t.length === 1 ? `${youOr(game, t[0], "has", "have")} ${count(t[0].points, "point")}` : `${namesIn(game, t)} have ${count(t[0].points, "point")}`))}.`;
};
const over = (game, winners, news, what = "") => {
  const isWon = winners.some(p => p.isYou);
  if (game.isAlone && !game.isWatched) {
    score.played++;
    score.won += isWon ? 1 : 0;
    if (scoresKept.value) {
      store.set("alone", score);
    }
  } else if (!game.isAlone && scoresKept.value && game.seats.length > 1) {
    // Whoever is left when everyone else went away didn't win much.
    winners.filter(p => !p.isBot).forEach(p => points.give(game.place, p.key, p.nick));
  }

  if (game.seats.some(p => p.isYou)) {
    note(game, isWon ? "won" : "lost");
  }

  const told = tell(game, [
    ...news, winners.length === 0 ? "Nobody is left, so the game is over." : winners.length === 1 ? `${youOr(game, winners[0], "wins", "win")}${what}!` : `${big(namesIn(game, winners))} win${what}!`,
    game.isAlone && !game.isWatched ? `You have won ${score.won} of ${count(score.played, "game")}.` : "",
  ]);
  drop(game);
  return told;
};
const win = (game, player, news) => {
  const mates = matesOf(game, player);
  // When all others left there is nobody to play another round with.
  if (!(game.rules.points > 0 && game.seats.length > 1 && (game.isWatched || game.seats.some(p => !p.isBot)))) {
    return over(game, mates, news);
  }

  // The cards of the last one still count.
  if (game.penalty > 0 && player.cards.length === 0) {
    const next = nextOf(game, player);
    if (next !== player) {
      news.push(dot(taking(game, next, takeMany(game, next, game.penalty))));
    }
  }

  const handOf = p => p.lost || worthOf(p.cards);
  const you = game.isAlone && player.isYou && mates.length === 1;
  const wins = mates.length > 1 ? `${big(namesIn(game, mates))} win` : youOr(game, player, "wins", "win");
  const isEach = game.rules.scoring === "each";
  if (isEach) {
    const got = new Map(game.seats.map(p => [p, matesOf(game, p).reduce((sum, m) => sum + handOf(m), 0)]));
    got.forEach((points, p) => { p.points += points; });
    news.push(`${wins} this round. Everyone gets points for their cards.`);
  } else {
    const got = game.seats.filter(p => !mates.includes(p)).reduce((sum, p) => sum + handOf(p), 0);
    mates.forEach(p => { p.points += got; });
    news.push(`${wins} this round and ${you || mates.length > 1 ? "get" : "gets"} ${count(got, "point")}.`);
  }

  news.push(pointsOf(game));
  if (game.seats.some(p => p.points >= game.rules.points)) {
    const best = (isEach ? Math.min : Math.max)(...game.seats.map(p => p.points));
    return over(game, game.seats.filter(p => p.points === best), news, " the game");
  }

  const first = game.rules.starts === "winner" ? game.seats.indexOf(player) : game.rules.starts === "random" ? Math.floor(random() * game.seats.length) : 1;
  game.seats.push(...game.seats.splice(0, Math.max(0, first)));
  Object.assign(game, { phase: "join", turn: undefined, players: game.seats });
  if (game.isAlone) {
    tell(game, [...news, "New cards."]);
    return deal(game);
  }

  refresh(game);
  later(game, game.times.pause, () => deal(game));
  return tell(game, [...news, `The next cards come in ${count(game.times.pause, "second")}.`]);
};
// Whether the round can't go on.
// With many draw cards, people can hold nearly all cards between them, and take from each other for ever. When there was nothing
// left to take this many times for each player, the round is over.
const mostEmpty = 4;
const ending = game => {
  const { players } = game;
  return players.length <= 1 || (!game.isWatched && players.every(p => p.isBot)) || (game.hasTeams && players.every(p => p.team === players[0].team)) || game.stuck >= players.length || game.empty >= mostEmpty * players.length;
};
const end = (game, news) => {
  const { players } = game;
  if ((!game.isWatched && game.seats.every(p => p.isBot)) || players.length === 0) {
    return over(game, [], news);
  }

  if (game.places.length > 0) {
    const all = [...game.places, ...[...players].sort((a, b) => a.cards.length - b.cards.length)];
    return over(game, [all[0]], [...news, `${together(all.map((p, i) => `${youOr(game, p, "is", "are")} number ${i + 1}`))}.`]);
  }

  // With only AppleCat left, or when nobody can go on, whoever has the fewest cards wins.
  const best = fewest(players);
  const isEven = players.length === 1 || (game.hasTeams && players.every(p => p.team === players[0].team));
  return win(game, best, isEven ? news : [...news, `${!game.isWatched && players.every(p => p.isBot) ? "Only AppleCat's players are left." : game.stuck >= players.length ? "Nobody can go on." : "The cards keep running out."} ${youOr(game, best, "has", "have")} the fewest cards.`]);
};

// ---- Turns.
// Plays cards of someone and all that comes of it. Gives who is next, or what was told when that was the end.
const played = (game, player, cards, { chosen, target, why } = {}, news) => {
  const swap = swapsWith(game, player, cards);
  const { kind } = cards.at(-1);
  // Two flip cards at once turn everything over and back.
  const isFlip = kind === "flip" && cards.length % 2 === 1;
  news.push(put(game, player, cards, chosen, why));
  Object.assign(player, { hasDrawn: false, only: null });
  if (player.cards.length === 0) {
    if (!game.rules.places || game.rules.points > 0 || game.hasTeams || game.players.length <= 2) {
      return game.rules.places && game.places.length > 0 ? { told: finish(game, player, news) } : { told: win(game, player, news) };
    }

    const next = nextOf(game, player);
    game.places.push(player);
    game.players = game.players.filter(p => p !== player);
    game.bluff = null;
    game.isAgain = false;
    news.push(`${youOr(game, player, "is", "are")} number ${game.places.length}.`, isFlip ? turnOver(game) : "");
    return ending(game) ? { told: end(game, news) } : { next };
  }

  const after = nextOf(game, player);
  sayLast(game, player, news);
  // Who forgot it may be out now.
  const isIn = game.players.includes(player);
  if (isIn && player.cards.length > 0 && game.players.length > 1) {
    if (swap) {
      const others = game.players.filter(p => p !== player);
      news.push(swapHands(game, player, others.includes(target) ? target : player.isBot && game.level === "easy" ? others[Math.floor(random() * others.length)] : fewest(others)));
    } else if (game.rules.zeros && kind === "0") {
      news.push(passHands(game));
    } else if (kind === "wild shuffle hands") {
      news.push(shuffleHands(game, player));
    } else if (isFlip) {
      news.push(turnOver(game));
    }
  }

  const { isAgain } = game;
  game.isAgain = false;
  return { next: isIn ? isAgain ? player : nextOf(game, player) : after };
};
const finish = (game, player, news) => {
  game.places.push(player);
  game.players = game.players.filter(p => p !== player);
  return end(game, news);
};

// ---- How AppleCat plays.
const botPlays = (game, player, cards, news, why = "") => {
  const rest = player.cards.filter(c => !cards.includes(c));
  return played(game, player, cards, { chosen: game.level === "easy" ? colorsOf(game)[Math.floor(random() * 4)] : bestColor(game, rest), why }, news);
};
const isSwap = (game, card) => (game.rules.sevens && card.kind === "7") || card.kind === "wild swap hands";
const isHit = card => Boolean(draws[card.kind]) || /^(skip|skip everyone|reverse|wild roulette)$/.test(card.kind);
// Why these cards are a good choice, for a hint and for who watches. It only takes what a player can know.
const whyThese = (game, player, cards, how) => {
  const [card] = cards;
  const next = nextOf(game, player);
  const least = Math.min(...game.players.filter(p => p !== player).map(p => p.cards.length));
  const good = distinct(playable(game, player));
  return good.length === 1 && cards.length === 1 ? "nothing else fits"
    : how === "easy" ? "it was picked by chance"
      : game.penalty > 0 ? "it passes the draw cards on"
        : isSwap(game, card) && player.cards.length - 1 > least ? "it swaps for fewer cards"
          : cards.length > 1 ? `${count(cards.length, "card")} go at once`
            : isHit(card) && next.cards.length <= 2 ? `${next.nick} has only ${count(next.cards.length, "card")} left`
              : isWild(card) ? player.cards.length <= 2 ? "a wild counts for many points, and few cards are left" : "it is better than the ones with a color"
                : card.color === bestColor(game, player.cards) ? "it keeps the color with the most cards"
                  : player.cards.some(isWild) ? "it saves the wild cards for later" : "it is as good as the others";
};
const hintOf = (game, you) => {
  if (game.turn !== you) {
    return "It isn't your turn";
  }

  const cards = choose(game, you, "hard");
  if (!cards) {
    const { by } = game.bluff ?? {};
    return by ? `None of your cards helps. ${by.nick} still has ${count(by.cards.length, "card")}, so ${by.cards.length > 4 ? "a challenge may well be right" : "a challenge is a risk, and drawing is safer"}.`
      : game.penalty > 0 ? "None of your cards passes the draw cards on, so take them." : you.hasDrawn ? "Nothing fits, so pass." : "Nothing fits, so draw.";
  }

  const last = cards.at(-1);
  const reminder = game.rules.calling !== "off" && leftAfter(you, cards) === 1 && !you.saysLast ? " Say last card first." : "";
  return `AppleCat would play ${join(cards.map(aCard))}${isWild(last) ? ` and choose ${bestColor(game, you.cards.filter(c => !cards.includes(c)))}` : ""}, since ${whyThese(game, you, cards, "hard")}.${reminder}`;
};
// The cards that one of AppleCat's players puts down, or nothing.
const choose = (game, player, how = game.level) => {
  const good = playable(game, player);
  if (good.length === 0 || how === "easy") {
    return good.length === 0 ? null : [good[Math.floor(random() * good.length)]];
  }

  const next = nextOf(game, player);
  const isClose = how === "hard" && next.cards.length <= 2;
  const least = Math.min(...game.players.filter(p => p !== player).map(p => p.cards.length));
  const best = bestColor(game, player.cards);
  const scoreOf = card => {
    // Wild cards are worth keeping, and one's own few cards too.
    const base = isWild(card) ? player.cards.length <= 2 ? 5 : 0 : card.color === best ? 20 : 10;
    const [swaps, hits] = [isSwap(game, card), isHit(card)];
    const isBluff = card.kind === "wild draw four" && game.penalty === 0 && player.cards.some(c => c.color === game.color);
    return base + (swaps ? player.cards.length - 1 > least ? 15 : -15 : 0) + (isClose && hits ? 30 : 0) - (isBluff ? 12 : 0) + (how === "hard" ? worth(card) / 10 : 0);
  };
  const card = good.reduce((one, other) => scoreOf(other) > scoreOf(one) ? other : one);
  const group = isWild(card) && player.cards.length > 3 ? null : groupsOf(game, player).find(its => its.includes(card));
  const lasts = group ? endings(game, player, group) : [];
  return lasts.length > 0 ? arranged(game, player, group, lasts.find(c => c.color === best) ?? lasts[0]) : [card];
};
const botMoves = (game, player, news) => {
  const cards = choose(game, player);
  if (cards) {
    return botPlays(game, player, cards, news, game.isWatched && explains.value ? whyThese(game, player, cards, game.level) : "");
  }

  const next = nextOf(game, player);
  const drawn = takeUntil(game, player);
  if (isOut(game, player, news)) {
    return { next };
  }

  const last = drawn.at(-1);
  if (last && game.rules.drawn !== "keep" && canPlay(game, player, last)) {
    news.push(`${player.nick} takes ${someCards(drawn)}.`);
    return botPlays(game, player, [last], news);
  }

  news.push(`${player.nick} ${last ? `takes ${someCards(drawn)} and passes` : "can't take a card, and passes"}.`);
  return { next };
};
// One card, or with that rule as many as it takes to get one that fits.
const takeUntil = (game, player) => takeWhile(game, player, cards => cards.length === 0 || (game.rules.draws === "until" && !canPlay(game, player, cards.at(-1))));

// Someone who isn't next, and has the card that was just played.
const canJump = (game, player) => {
  const card = game.rules.jump && game.canJump && !isWild(game.top) && player.cards.find(c => same(c, game.top));
  return card && canPlay(game, player, card) ? card : null;
};

// Goes on with this player, past AppleCat and those who are gone.
const goOn = (game, news, first) => {
  // Nobody can be caught any more for what came before the last move.
  game.players.forEach(p => Object.assign(p, { hasDrawn: false, only: null, forgot: p === game.mover ? p.forgot : null }));
  for (let player = first; ;) {
    if (ending(game)) {
      return end(game, news);
    }

    if (!game.isAlone && !player.isBot && !games.here(game, player)) {
      const after = nextOf(game, player);
      news.push(`${player.nick} is gone.`);
      remove(game, player);
      clear(game);
      player = after;
      continue;
    }

    // In the window nobody is quicker than AppleCat, so it asks before it goes on.
    const you = game.isAlone ? youIn(game) : null;
    if (you && you !== player && canJump(game, you)) {
      game.offered = player;
      return ask(game, you, news);
    }

    const jumper = game.level === "easy" || game.haveLooked ? null : game.players.find(p => p.isBot && p !== player && canJump(game, p));
    game.haveLooked = true;
    if (jumper && random() < chanceOf(game, 0, 0.5, 1)) {
      news.push(`${jumper.nick} jumps in!`);
      const { told, next } = jumpIn(game, jumper, news);
      if (!next) {
        return told;
      }

      if (game.isWatched) {
        return rest(game, news, next);
      }

      player = next;
      continue;
    }

    const after = nextOf(game, player);
    if (game.roulette) {
      game.roulette = false;
      const cards = takeWhile(game, player, its => its.at(-1)?.color !== game.color);
      news.push(`${taking(game, player, cards)}${cards.length > 0 ? ` until one is ${game.color},` : ""} and ${missing(game, player)}.`);
      isOut(game, player, news);
      player = after;
      continue;
    }

    if (game.penalty > 0) {
      const { bluff } = game;
      const canAnswer = playable(game, player).length > 0;
      if (!player.isBot && (canAnswer || bluff)) {
        return ask(game, player, news);
      }

      if (bluff && random() < chanceOf(game, 0, 0.2, bluff.by.cards.length > 4 ? 0.5 : 0.2)) {
        if (!callBluff(game, player, news) && (isOut(game, player, news) || !game.rules.after)) {
          player = after;
          continue;
        }
      } else if (!canAnswer) {
        news.push(pay(game, player));
        if (isOut(game, player, news) || !game.rules.after) {
          player = after;
          continue;
        }
      }

      if (ending(game)) {
        continue;
      }
    } else if (game.skips > 0) {
      game.skips--;
      if (player.isYou) {
        note(game, "skip");
      }

      news.push(`${youOr(game, player, "", "").trim()} ${missing(game, player)}.`);
      player = after;
      continue;
    }

    if (!player.isBot) {
      return ask(game, player, news);
    }

    const { told, next } = botMoves(game, player, news);
    if (!next) {
      return told;
    }

    if (game.isWatched) {
      return rest(game, news, next);
    }

    player = next;
  }
};
// AppleCat's players have a pause between their moves when someone watches.
const rest = (game, news, next) => {
  game.turn = next;
  tell(game, news);
  rouse(game);
  return true;
};
const rouse = game => {
  applecat.stop(game.timer ?? 0);
  if (Number(watching.value) > 0) {
    later(game, Number(watching.value), () => nextMove(game));
  }
};
const nextMove = game => {
  if (isPlaying(game) && game.phase === "play") {
    applecat.stop(game.timer ?? 0);
    goOn(game, [], game.turn);
    speakNow(game);
  }
};
// Plays the same card as the last one out of turn. The turns go on after whoever did.
const jumpIn = (game, player, news, cards = [canJump(game, player)], options = {}) => {
  game.skips = 0;
  game.roulette = false;
  return player.isBot ? botPlays(game, player, cards, news) : played(game, player, cards, options, news);
};
const ask = (game, player, news) => {
  Object.assign(player, { hasDrawn: false, only: null });
  game.turn = player;
  if (player.isYou) {
    note(game, "turn");
  }

  wait(game);
  // Turned over and back again, they are what they were.
  const isNew = game.newCards === otherCards || (game.newCards && game.isDark !== game.heardDark);
  const told = tell(game, [...news, turnOf(game, player), isNew ? `${game.newCards} ${byColor(player.cards)}` : ""]);
  Object.assign(game, { newCards: "", heardDark: game.isDark });
  whisper(game, player, handOf(game, player));
  refresh(game);
  return told;
};
const turnOf = (game, player) => {
  if (game.offered) {
    return `You have ${nameOf(game.top)} too, and can jump in.`;
  }

  if (game.penalty > 0) {
    const ways = [playable(game, player).length > 0 ? `play ${stackWords(game).join(" or ")}` : "", game.bluff ? game.isAlone ? "choose Challenge" : "say challenge" : "", `draw ${count(game.penalty, "card")}`].filter(w => w);
    const text = `${ways.slice(0, -1).join(", ")}${ways.length > 1 ? ", or " : ""}${ways.at(-1)}.`;
    return game.isAlone ? big(text) : `${player.nick}, ${text}`;
  }

  return game.isAlone ? `Your turn on ${topOf(game)}.` : `${player.nick}, your turn on ${topOf(game)}.`;
};
const handOf = (game, player) => {
  const good = playable(game, player);
  const bad = player.cards.filter(c => !good.includes(c));
  const groups = groupsOf(game, player).map(its => `Together: ${join(its.map(nameOf))}.`);
  if (game.isAlone) {
    const reminder = reminds.value && game.rules.calling !== "off" && player.cards.length === 2 && good.length > 0 && !player.saysLast ? "Say last card before you play." : "";
    return game.offered || (game.penalty > 0 && tellsBy.value === "count") ? [reminder] : [
      good.length === 0 ? "None of your cards fits, so draw." : tellsBy.value !== "count" ? `You can play ${namesOf(good)}.` : player.cards.length === 1 ? "Your last card fits." : `${good.length} of your ${count(player.cards.length, "card")} ${good.length === 1 ? "fits" : "fit"}.`,
      ...(tellsBy.value === "count" ? [] : groups), tellsBy.value === "all" && bad.length > 0 ? `The others don't fit. ${byColor(bad)}` : "", reminder,
    ];
  }

  return good.length === 0 ? [game.penalty > 0 ? "" : `None of your cards fits ${topOf(game)}. Say draw.`, `Your cards. ${byColor(player.cards)}`]
    : [`You can play ${namesOf(good)}.`, ...groups, bad.length > 0 ? `The others don't fit. ${byColor(bad)}` : ""];
};
// On the deal, everyone's cards go out before the first player can answer.
const turnSeconds = game => game.times.time === 0 ? 0 : Math.max(game.times.time, 10 + 5 * game.seats.filter(p => !p.isBot).length);
const passSeconds = game => game.times.pass === 0 ? turnSeconds(game) : Math.max(game.times.pass, 10);
const wait = game => {
  if (game.isAlone) {
    return;
  }

  applecat.stop(game.timer ?? 0);
  const left = game.times.warning;
  const all = game.turn.hasDrawn ? passSeconds(game) : turnSeconds(game);
  if (all > 0) {
    games.time(game, all, () => missed(game), {
      warning: left, warn: () => `${game.turn.nick}, ${count(left, "second")} left. Play a card, or say ${game.turn.hasDrawn ? "pass" : "draw"}.`,
    });
  }
};
// Who doesn't answer takes a card like everyone who can't play, and is out after some times.
const missed = game => {
  const player = game.turn;
  const after = nextOf(game, player);
  player.missed++;
  game.mover = player;
  const most = Number(misses.value);
  if (most > 0 && player.missed >= most) {
    remove(game, player);
    return goOn(game, [`${player.nick} didn't answer${most > 1 ? " again" : ""}, and leaves the game.`], after);
  }

  // With nobody there it would go on for ever.
  if (game.players.every(p => p.isBot || p.missed >= 5)) {
    const told = tell(game, ["Nobody has answered for a while, so the game is over."]);
    drop(game);
    return told;
  }

  const news = [`${player.nick} didn't answer.`];
  if (game.penalty > 0) {
    news.push(pay(game, player));
  } else {
    const card = player.hasDrawn ? null : take(game, player);
    if (card) {
      whisper(game, player, [`You didn't answer in time, and get ${nameOf(card)}.`]);
    }

    news[0] = `${player.nick} didn't answer${card ? ", takes a card" : ""} and passes.`;
  }

  isOut(game, player, news);
  return goOn(game, news, after);
};

// ---- What a player does. Each gives a text when it can't be done.
const draw = game => {
  const player = game.turn;
  if (game.offered) {
    const next = game.offered;
    Object.assign(game, { offered: null, canJump: false });
    return void goOn(game, [], next);
  }

  if (game.rules.must && game.penalty === 0 && playable(game, player).length > 0) {
    return `You have a card that fits, and have to play it: ${namesOf(playable(game, player))}`;
  }

  player.missed = 0;
  game.mover = player;
  const after = nextOf(game, player);
  const news = [];
  if (player.hasDrawn) {
    return void goOn(game, [`${youOr(game, player, "passes", "pass")}.`], after);
  }

  if (game.penalty > 0) {
    news.push(pay(game, player));
    return void (isOut(game, player, news) || !game.rules.after ? goOn(game, news, after) : ask(game, player, news));
  }

  const drawn = takeUntil(game, player);
  const card = drawn.at(-1);
  if (isOut(game, player, news) || !card) {
    return void goOn(game, card ? news : [`${youOr(game, player, "can't take a card, and passes", "can't take a card, and pass")}.`], after);
  }

  const names = join(drawn.map(nameOf));
  const isGood = canPlay(game, player, card);
  const { drawn: how } = game.rules;
  if (how === "must" && isGood) {
    if (!game.isAlone) {
      whisper(game, player, [`You get ${names}.`]);
    }

    news.push(game.isAlone ? `You get ${names}.` : `${player.nick} takes ${someCards(drawn)}.`);
    return play(game, player, [card], {}, news);
  }

  if (how !== "keep" && how !== "must" && (isGood || (how === "any" && playable(game, player).length > 0))) {
    Object.assign(player, { hasDrawn: true, only: how === "drawn" ? card : null });
    wait(game);
    if (!game.isAlone) {
      tell(game, [`${player.nick} takes ${someCards(drawn)}.`]);
    }

    const what = `You get ${names}${!isGood ? ", which doesn't fit, but you have others" : drawn.length > 1 ? ". The last one fits" : ", which fits"}.`;
    whisper(game, player, [what, game.rules.must ? "" : game.isAlone ? `Play ${how === "any" ? "a card" : "it"}, or choose Draw or pass to keep it.` : `Say ${isGood ? isWild(card) ? `${card.kind} and a color` : nameOf(card) : "a card"} to play it, or pass to keep it.`]);
    refresh(game);
    return;
  }

  const none = drawn.length > 1 ? names : `${names}${isGood ? "" : ", which doesn't fit"}`;
  if (!game.isAlone) {
    whisper(game, player, [`You get ${none}.`]);
  }

  goOn(game, [game.isAlone ? `You get ${none}, and pass.` : `${player.nick} takes ${someCards(drawn)} and passes.`], after);
};
// Whose turn it is, or who jumps in.
const play = (game, player, cards, options, news = []) => {
  player.missed = 0;
  game.mover = player;
  let result;
  if (game.turn === player && !game.offered) {
    result = played(game, player, cards, options, news);
  } else {
    news.push(`${youOr(game, player, "jumps", "jump")} in!`);
    result = jumpIn(game, player, news, cards, options);
  }

  if (result.next) {
    goOn(game, news, result.next);
  }
};
const whyNot = (game, player, cards) => {
  const card = cards[0];
  const start = `${join(distinct(cards).map(aCard))} ${distinct(cards).length === 1 ? "doesn't" : "don't"} fit`;
  return big(game.offered ? `you can only jump in with ${nameOf(game.top)}, or let the game go on with draw`
    : player.only && fits(game, card) ? `you can only play the card you drew, ${nameOf(player.only)}`
      : game.penalty > 0 ? stackWords(game).length > 0 ? `${start}. It takes ${neededOf(game)}, or drawing ${count(game.penalty, "card")}` : `you can draw ${count(game.penalty, "card")}${game.bluff ? ", or challenge" : ""}`
        : fits(game, card) ? card.kind === "wild draw four" && game.rules.four === "strict" && player.cards.some(c => c.color === game.color) ? `you have ${game.color}, so a wild draw four can't be played` : "your last card has to be a number"
          : `${start}. It takes ${neededOf(game)}`);
};
const move = (game, player, wanted) => {
  if (wanted.isLastCard) {
    return callLast(game, player, false);
  }

  if (wanted.isCatch) {
    return catchOne(game, player, wanted.who ? playerCalled(game, wanted.who) : undefined);
  }

  // Out of turn there is only the same card as the last one.
  if (game.turn !== player) {
    const card = wanted.kind && !wanted.cards && !wanted.isAll ? canJump(game, player) : null;
    const target = playerCalled(game, wanted.target ?? "");
    return card && card.kind === wanted.kind && card.color === wanted.color ? play(game, player, [card], { target }) : "It isn't your turn";
  }

  if (wanted.isChallenge) {
    if (!game.bluff || game.penalty === 0) {
      return "There is nothing to challenge";
    }

    player.missed = 0;
    const after = nextOf(game, player);
    const news = [];
    const isRight = callBluff(game, player, news);
    const isGone = !isRight && isOut(game, player, news);
    return void (ending(game) || isGone || (!isRight && !game.rules.after) ? goOn(game, news, after) : ask(game, player, news));
  }

  if (wanted.isDraw) {
    return draw(game);
  }

  const target = wanted.target ? playerCalled(game, wanted.target) : undefined;
  if (target === player) {
    return "Swap with someone else";
  }

  if (wanted.chosen && !colorsOf(game).includes(wanted.chosen)) {
    return `The colors are ${join(colorsOf(game))} now`;
  }

  const options = { chosen: wanted.chosen, target };
  player.saysLast ||= wanted.saysLast ?? false;
  if (wanted.cards || (wanted.isAll && player.cards.filter(c => c.kind === wanted.kind).length > 1)) {
    return moveAll(game, player, wanted, options);
  }

  const its = player.cards.filter(c => c.kind === wanted.kind && (isWild(c) || !wanted.color || c.color === wanted.color));
  const good = its.filter(c => canPlay(game, player, c));
  return its.length === 0 ? `You don't have ${wanted.kind.startsWith("wild") ? `a ${wanted.kind}` : wanted.color ? `${wanted.color} ${wanted.kind}` : `a ${wanted.kind}`}`
    : good.length === 0 ? whyNot(game, player, its)
      : distinct(good).length > 1 ? `Which one, ${distinct(good).map(nameOf).join(" or ")}?`
        : play(game, player, [good[0]], options);
};
// Several cards at once. The last one said is the last one played.
const moveAll = (game, player, { kind, color, cards }, options) => {
  if (game.rules.together === "off") {
    return "Only one card at a time in this game";
  }

  // Without a name for each, those that fit come first.
  const its = player.cards.filter(c => c.kind === kind && !(game.rules.together === "same" && !cards && color && c.color !== color));
  if (its.length === 0) {
    return "You don't have such cards";
  }

  if (player.only || game.offered) {
    return whyNot(game, player, its);
  }

  const picked = [];
  for (const asked of cards ?? []) {
    const card = its.find(c => !picked.includes(c) && (isWild(c) || c.color === asked.color));
    if (!card) {
      return `You don't have ${cards.length} such cards`;
    }

    picked.push(card);
  }

  const row = cards ? picked : its;
  if (!goTogether(game, row)) {
    return game.rules.together === "same" ? "Only cards that are the same can go together" : "These cards can't go together";
  }

  if (!row.some(c => canPlay(game, player, c, row))) {
    return whyNot(game, player, row);
  }

  const lasts = endings(game, player, row);
  const last = cards ? row.at(-1) : lasts.find(c => c.color === color) ?? (color ? null : lasts[0]);
  return !last || !lasts.includes(last) ? `${last ? big(nameOf(last)) : big(`${color} ${kind}`)} can't be the last one of these, since another one has to fit first`
    : play(game, player, arranged(game, player, row, last), options);
};

// ---- The start of a round.
const seat = (game, key, nick, more) => {
  if (!game.seats.some(p => p.key === key)) {
    if (game.seats.length >= mostPlayers) {
      return false;
    }

    game.seats.push({ key, nick, cards: [], missed: 0, points: 0, lost: 0, team: 0, hasDrawn: false, only: null, hasSaid: false, saysLast: false, forgot: null, isYou: false, isBot: false, ...more });
  }

  return true;
};
const seatBots = (game, many) => {
  const where = game.isAlone ? null : channelOf(game);
  const free = bots.filter(name => !where?.person(name) && !game.seats.some(p => p.nick.toLowerCase() === name.toLowerCase()));
  const added = free.slice(0, Math.max(0, many - game.seats.length));
  // A nick can't have a space in it.
  added.forEach(name => seat(game, `bot ${name}`, name, { isBot: true }));
  return added;
};
const teamsOf = game => [1, 2].map(t => `Team ${t} is ${namesIn(game, game.seats.filter(p => p.team === t))}.`).join(" ");
const deal = game => {
  const news = [];
  if (!game.isAlone) {
    game.seats = game.seats.filter(p => p.isBot || games.here(game, p));
  }

  if (!game.isWatched && game.seats.every(p => p.isBot)) {
    const told = tell(game, ["Nobody plays, so the game is over."]);
    drop(game);
    return told;
  }

  const isFirst = !game.isOn;
  if (!game.isAlone) {
    const wasAlone = game.seats.length === 1;
    const added = seatBots(game, isFirst ? Math.max(2, Number(fill.value)) : 2);
    news.push(added.length === 0 ? "" : added.length === 1 ? `${wasAlone && isFirst ? "Nobody else joined, so " : ""}${added[0]} plays too.` : `${join(added)} are played by AppleCat.`);
  }

  // Later rounds have a rule for who begins.
  if (isFirst && !game.isAlone) {
    game.seats = shuffle(game.seats);
  }

  if (isFirst && game.rules.teams) {
    game.hasTeams = game.seats.length >= 4 && game.seats.length % 2 === 0;
    game.seats.forEach((p, i) => { p.team = game.hasTeams ? i % 2 + 1 : 0; });
    news.push(game.hasTeams ? teamsOf(game) : "There are no teams, since that takes 4, 6, 8 or 10 players.");
  }

  const { rules } = game;
  game.players = [...game.seats];
  game.deck = newDeck(rules, game.players.length);
  clear(game);
  Object.assign(game, { isOn: true, phase: "play", used: [], stuck: 0, empty: 0, isBack: false, isDark: false, places: [], offered: null, canJump: false, haveLooked: false, mover: null, newCards: "", heardDark: false });
  for (const player of game.players) {
    Object.assign(player, { cards: game.deck.splice(0, rules.deal), missed: 0, lost: 0, only: null, hasDrawn: false, hasSaid: false, saysLast: false, forgot: null });
  }

  const canBegin = card => isDigit(card) || (rules.first === "usual" && /^(skip|reverse|draw two|wild)$/.test(card.kind));
  [game.top] = game.deck.splice(game.deck.findIndex(canBegin), 1);
  game.color = game.top.color;
  const [first] = game.players;
  const isTwo = game.players.length === 2;
  news.push(`${big(namesIn(game, game.players))} each have ${count(rules.deal, "card")}. The first card is ${aCard(game.top)}.`);
  switch (game.top.kind) {
    case "skip":
      game.skips = 1;
      break;
    case "reverse":
      game.isBack = !isTwo;
      game.skips = isTwo ? 1 : 0;
      news.push(isTwo ? "" : "It goes the other way around.");
      break;
    case "draw two":
      Object.assign(game, { penalty: 2, lastDraw: 2 });
      break;
  }

  if (!game.isAlone && isFirst && turnSeconds(game) > game.times.time) {
    news.push(`With ${game.players.length} players a turn has at least ${turnSeconds(game)} seconds.`);
  }

  // Everyone can think already while the first one plays.
  game.players.filter(p => !game.isAlone && !p.isBot && p !== first).forEach(p => whisper(game, p, ["Your cards.", byColor(p.cards)]));
  return game.isWatched ? rest(game, news, first) : goOn(game, news.filter(n => n), first);
};

// ---- Keeping the game against AppleCat. People are written as their number at the table.
const keptParts = ["wanted", "rules", "level", "last", "color", "stuck", "empty", "penalty", "lastDraw", "skips", "roulette", "isAgain", "isBack", "isDark", "isOn", "phase", "canJump", "haveLooked", "newCards", "heardDark", "hasTeams"];
const keptOf = game => {
  const at = player => game.seats.indexOf(player);
  return {
    version: 1, ...Object.fromEntries(keptParts.map(part => [part, game[part] ?? null])),
    turn: at(game.turn), offered: at(game.offered), mover: at(game.mover), players: game.players.map(at), places: game.places.map(at),
    bluff: game.bluff ? { ...game.bluff, by: at(game.bluff.by) } : null, top: game.top, deck: game.deck, used: game.used,
    seats: game.seats.map(({ only, forgot, ...p }) => ({ ...p, only: p.cards.indexOf(only) })),
  };
};
const isCard = card => kinds.includes(card?.kind) && (card.kind.startsWith("wild") ? card.color === null : allColors.includes(card.color)) && (!card.back || isCard(card.back));
// The game again, or null when it is from another version or was changed by hand, and can't go on.
const revive = kept => {
  try {
    const seats = kept.seats.map(p => ({ ...p, only: p.cards[p.only] ?? null, forgot: null }));
    const at = i => seats[i] ?? null;
    const game = {
      ...Object.fromEntries(keptParts.map(part => [part, kept[part]])), place: placeAlone, isAlone: true, heard: [], seats, players: kept.players.map(at), places: kept.places.map(at),
      turn: at(kept.turn), offered: at(kept.offered), mover: at(kept.mover), bluff: kept.bluff ? { ...kept.bluff, by: at(kept.bluff.by) } : null, top: kept.top, deck: kept.deck, used: kept.used,
      rules: { ...Object.fromEntries(Object.entries(rules).map(([name, r]) => [name, asValue(r.default)])), ...kept.rules },
    };
    const isWhole = kept.version === 1 && game.phase === "play" && game.turn?.isYou && game.players.length > 1 && game.players.every(p => p) && game.wanted?.rules
      && [game.top, ...game.deck, ...game.used, ...seats.flatMap(p => p.cards)].every(isCard);
    return isWhole ? game : null;
  } catch {
    return null;
  }
};
const keep = game => {
  if (keeps.value && game === games.get(placeAlone)) {
    store.set("game", keptOf(game));
  }
};
applecat.on("settingChanged", ({ name }) => {
  if (name === "keeps" && !keeps.value) {
    store.remove("game");
  } else if (name === "keeps" && games.has(placeAlone)) {
    keep(games.get(placeAlone));
  }
});
const before = keeps.value ? revive(store.get("game", null)) : null;
if (before) {
  games.set(placeAlone, before);
}

// ---- The window.
const noGame = "There is no game now. New game starts one against AppleCat";
const nowViewed = () => viewed && isPlaying(viewed) && viewed.phase === "play" ? viewed : null;
// Does something with the game in the window, and says what came of it.
const mine = run => {
  const game = nowViewed();
  const you = game && youIn(game);
  if (!you) {
    applecat.speak(game?.isWatched ? "You are only watching. Enter on Next move goes on" : game ? "You aren't in this round any more" : viewed && isPlaying(viewed) ? "The cards haven't come yet" : noGame);
    return;
  }

  const problem = games.whyWait(game) ?? run(game, you);
  if (problem) {
    applecat.speak(problem);
  }

  speakNow(game);
};
const playRow = async row => {
  if (row.run) {
    row.run();
    return;
  }

  if (!row.wanted) {
    applecat.speak(row.text);
    return;
  }

  // What else there is to choose, in a window with a list for each.
  const game = nowViewed();
  const you = game && youIn(game);
  const its = row.wanted.cards ?? you?.cards.filter(c => c.kind === row.wanted.kind && (isWild(c) || c.color === row.wanted.color)).slice(0, 1) ?? [];
  const others = game?.players.filter(p => p !== you) ?? [];
  const fields = {
    ...(row.asksColor ? { chosen: { about: "Color", default: bestColor(game ?? {}, you?.cards ?? []), choices: Object.fromEntries(colorsOf(game ?? {}).map(c => [c, big(c)])) } } : {}),
    ...(game?.turn === you && others.length > 1 && its.some(c => canPlay(game, you, c)) && swapsWith(game, you, its) ? { target: { about: "Swap hands with", default: fewest(others).nick, choices: Object.fromEntries(others.map(p => [p.nick, `${p.nick}, with ${count(p.cards.length, "card")}`])) } } : {}),
  };
  let more = {};
  if (Object.keys(fields).length > 0) {
    const { turn, top } = game;
    more = await applecat.ask(`Last Card, ${row.wanted.cards ? `${its.length} times ` : ""}${row.wanted.kind}`, fields, { yes: "Play" });
    if (!more) {
      return;
    }

    if (!isPlaying(game) || game.turn !== turn || game.top !== top) {
      applecat.speak("The game went on without you, so nothing was played");
      return;
    }
  }

  mine((now, player) => move(now, player, { ...row.wanted, ...more }));
};
const noHint = "Hints are only for games against AppleCat";
// Nobody listens when the window is closed or shows another game.
const restWatched = shown => {
  const game = games.get(placeWatched);
  if (game && game !== shown) {
    applecat.stop(game.timer ?? 0);
  }
};
const rulesPage = () => applecat.page("Last Card", helpPage());
const hand = applecat.list("Last Card, your cards", {
  empty: "There is no game now. New game starts one against AppleCat",
  closed: () => restWatched(),
  buttons: {
    // The rows below the cards are only for reading.
    "_Play": { run: playRow },
    "_Draw or pass": { needsRow: false, run: () => mine((game, you) => move(game, you, { isDraw: true })) },
    "Say _last card": { needsRow: false, run: () => mine((game, you) => move(game, you, { isLastCard: true })) },
    "Ca_tch who forgot to say it": { needsRow: false, run: () => mine((game, you) => move(game, you, { isCatch: true })) },
    "C_hallenge": { needsRow: false, run: () => mine((game, you) => move(game, you, { isChallenge: true })) },
    "Give a h_int": { needsRow: false, run: () => mine((game, you) => game.isAlone ? hintOf(game, you) : noHint) },
    "_What is going on": { needsRow: false, run: () => applecat.speak(viewed && isPlaying(viewed) ? stateOf(viewed) : noGame) },
    "_New game": { needsRow: false, run: () => again(() => begin(viewed?.isAlone ? viewed.wanted : wantedOf(), viewed?.isWatched)) },
    "New game with _other rules": { needsRow: false, run: () => again(askNew) },
    "_Rules": { needsRow: false, run: rulesPage },
    "_Settings": { needsRow: false, run: () => applecat.openSettings() },
  },
});
const again = run => {
  if (viewed && !viewed.isAlone && isPlaying(viewed)) {
    applecat.speak("The game in the channel isn't over");
  } else {
    run();
  }
};
const view = game => {
  restWatched(game);
  viewed = game;
  hand.show(shownOf(game));
};
const begin = (wanted, isWatched = false) => {
  if (isWatched) {
    restWatched();
  }

  const game = { place: isWatched ? placeWatched : placeAlone, isAlone: true, isWatched, wanted, heard: [], last: "", seats: [], players: [], places: [], used: [], stuck: 0, empty: 0, penalty: 0, rules: wanted.rules, level: wanted.level };
  games.set(game.place, game);
  if (!isWatched) {
    seat(game, "you", "You", { isYou: true });
  }

  seatBots(game, wanted.others + 1);
  deal(game);
  view(game);
  // The window says its own name first.
  applecat.after(1, () => speakNow(game));
};
// The things that change most from game to game. The settings have all.
const askNew = async () => {
  const fields = ["points", "deal", "places", "teams"];
  const answer = await applecat.ask("New game of Last Card", {
    mode: { about: "Rules", default: mode.value, choices: modeNames },
    others: { about: "How many play against you", default: others.value, choices: Object.fromEntries(Array.from({ length: mostPlayers - 1 }, (_, i) => [i + 1, String(i + 1)])) },
    level: { about: "How well AppleCat plays", default: level.value, choices: { easy: "Easy", normal: "Normal", hard: "Hard" } },
    ...Object.fromEntries(fields.map(name => [name, { about: rules[name].about, default: ruleSettings[name].value, ...(rules[name].choices ? { choices: rules[name].choices } : {}) }])),
  }, { text: "This is for one game. The settings have every rule, for all games.", yes: "Start" });
  if (answer) {
    begin(wantedOf([answer.mode, "others", answer.others, answer.level, ...fields.flatMap(name => [name, typeof answer[name] === "boolean" ? answer[name] ? "on" : "off" : String(answer[name])])]));
  }
};

// Other times for a game that is on. Everyone hears of it, and what runs now begins again with the new time.
const changeTimes = (game, changed) => {
  Object.assign(game.times, changed);
  const until = game.phase === "play" ? null : changed[game.isOn ? "pause" : "join"];
  if (game.phase === "play" && ["time", "pass", "warning"].some(w => changed[w] !== undefined)) {
    wait(game);
  } else if (until) {
    later(game, until, () => deal(game));
  }

  const news = [
    changed.time === undefined ? "" : changed.time === 0 ? "There is no time limit for a turn now." : `There are ${count(turnSeconds(game), "second")} for each turn now.`,
    changed.pass === undefined ? "" : changed.pass === 0 ? "After drawing there is as much time as for a turn." : `After drawing there are ${count(passSeconds(game), "second")} to play or pass.`,
    until ? `The cards come in ${count(until, "second")}.` : "",
    !until && changed.pause !== undefined ? `There are ${count(changed.pause, "second")} between rounds.` : "",
    changed.warning === undefined ? "" : changed.warning === 0 ? "Nobody is told when the time is nearly up." : `You are told when ${count(changed.warning, "second")} are left.`,
  ].filter(n => n);
  if (news.length === 0) {
    return "The cards came already, so that makes no difference now";
  }

  tell(game, news);
};
const stateOf = game => {
  if (game.phase !== "play") {
    return `${big(namesIn(game, game.seats))} ${game.seats.length === 1 && !game.isAlone ? "plays" : "play"}. The cards come in ${count(leftOf(game), "second")}`;
  }

  const you = youIn(game);
  const extras = shortOf(game.rules);
  return [
    tableOf(game),
    `${eachHas(game, game.players, cardsOf)}.`,
    game.isBack && game.players.length > 2 ? "It goes the other way around." : "",
    game.turn === you ? game.offered || game.penalty > 0 ? turnOf(game, you) : "It's your turn." : `It is ${game.turn.nick}'s turn.`,
    game.hasTeams ? teamsOf(game) : "",
    game.rules.points > 0 ? `${pointsOf(game)} The game ends at ${game.rules.points}.` : "",
    you ? `Your cards. ${byColor(you.cards)}` : "",
    you?.cards.some(c => c.back) ? `On their other side. ${byColor(you.cards.map(c => c.back ?? c))}` : "",
    extras.length > 0 ? `Extra rules: ${join(extras)}.` : "",
  ].filter(s => s).join(" ");
};

// ---- Telling the rules. Each that isn't as usual has a short name, and a sentence for who doesn't know it.
const deckNames = { skips: "skips", reverses: "reverses", twos: "draw twos", wilds: "wilds", fours: "wild draw fours", everyones: "skip everyone cards", discards: "discard all cards", swaps: "wild swap hands cards", shuffles: "wild shuffle hands cards", sixes: "wild draw sixes", tens: "wild draw tens", roulettes: "wild roulettes", tasks: "wild task cards", flips: "flip cards" };
const ruleTexts = {
  points: v => [`rounds to ${v} points`, `Rounds are played until someone has ${v} points.`],
  scoring: () => ["the fewest points win", "Everyone gets points for their own cards, and the fewest win."],
  teams: () => ["teams", "Two teams play. When one of a team has no cards left, the team wins."],
  places: () => ["playing to the last", "It goes on until only one has cards."],
  draws: () => ["drawing until one fits", "With draw, you take cards until one fits."],
  drawn: v => ({ any: ["any card after drawing", "After drawing, any card that fits can be played."], must: ["a drawn card is played", "A card you draw is played at once when it fits."], keep: ["a drawn card is kept", "After drawing, your turn is over."] })[v],
  must: () => ["playing when one can", "Who has a card that fits has to play it."],
  stacking: v => ({
    same: ["stacking the same draw cards", "A draw card can be answered with the same kind, and the next one takes them all."],
    up: ["stacking stronger draw cards", "A draw card can be answered with the same or a stronger one, and the next one takes them all."],
    any: ["stacking draw cards", "A draw card can be answered with any draw card, and the next one takes them all."],
  })[v],
  bounce: () => ["reverse sends draw cards back", "A reverse of the right color sends draw cards back."],
  dodge: () => ["skip passes draw cards on", "A skip of the right color passes draw cards on."],
  after: () => ["playing after a draw card", "Who took the cards of a draw card can still play."],
  limit: v => [`out with ${v} cards`, `Who has ${v} cards is out.`],
  calling: v => ({ off: ["nobody has to say last card", "Nobody has to say last card."], always: ["forgetting to say last card always costs cards", "Who forgets to say last card always takes cards."] })[v],
  forgot: v => [`${count(v, "card")} for forgetting to say last card`, `Who forgot to say last card takes ${count(v, "card")}.`],
  four: v => ({ strict: ["wild draw four only without the right color", "A wild draw four can only be played without a card of the right color."], free: ["wild draw four at any time", "A wild draw four can always be played, and not be challenged."] })[v],
  together: v => ({ same: ["the same cards together", "Cards that are the same can be played at once: red 5 red 5, or all red 5."], number: ["several cards at once", "Cards with the same number or sign can be played at once: red 5 blue 5, or all 5. The last one counts."] })[v],
  jump: () => ["jumping in", "Who has the same card as the last one can play it at any time."],
  sevens: () => ["7 swaps hands", "A 7 swaps your hand with someone: red 7 ann. Without a nick it is whoever has the fewest cards."],
  zeros: () => ["0 passes hands on", "After a 0, everyone passes their hand on."],
  finish: () => ["a number at the end", "The last card has to be a number."],
};
const extrasIn = its => Object.entries(ruleTexts).filter(([rule]) => its[rule] !== asValue(rules[rule].default) && !(rule === "scoring" && its.points === 0) && !(rule === "forgot" && its.calling === "off") && !(rule === "places" && (its.points > 0 || its.teams))).map(([rule, text]) => text(its[rule]));
const deckOf = its => Object.entries(deckNames).filter(([rule]) => its[rule] !== asValue(rules[rule].default))
  .map(([rule, name]) => its[rule] === 0 ? `no ${name}` : rules[rule].default === "0" ? name : `${its[rule] > Number(rules[rule].default) ? "more" : "fewer"} ${name}`);
const shortOf = its => [...extrasIn(its).map(([short]) => short), ...deckOf(its)];
const extraKinds = {
  everyones: "After skip everyone, you play again.", discards: "Discard all takes all your cards of its color with it.", swaps: "Wild swap hands swaps your hand with someone.",
  tasks: "A wild task asks something of everyone.",
  flips: "A flip turns all cards over. The other side has orange, teal, pink and purple, with draw five and skip everyone.",
  shuffles: "Wild shuffle hands mixes all hands and deals them again.", roulettes: "After a wild roulette, the next one takes cards until the chosen color comes.",
};
const sentencesOf = its => [...extrasIn(its).map(([, text]) => text), ...Object.entries(extraKinds).filter(([rule]) => its[rule] > 0).map(([, text]) => text)];
// For everyone in the channel.
const howToPlay = (time, its) => applecat.messages([
  "How to play Last Card: get rid of all your cards. You get them in a private notice. On your turn, say a card with the color or the number of the last one, such as red 5 or r5.",
  "A wild fits always, and chooses the color: wild blue. If nothing fits, say draw.",
  its.calling === "off" ? "" : "When you play your second to last card, say last card too: red 5 last card.",
  its.calling === "catch" ? "Who forgets can be caught by others with catch." : "",
  its.four === "challenge" ? "After a wild draw four, say challenge if you think that the other one had the right color." : "",
  time > 0 ? `You have ${count(time, "second")}.` : "", "Say in to join before the cards come, or out to leave.", ...sentencesOf(its),
].filter(s => s));
// Every rule by its tab, with what can be typed for it.
const rulesList = () => [...new Set(Object.values(rules).map(r => r.tab))].map(tab => `### ${tab}

${Object.entries(rules).filter(([, r]) => r.tab === tab).map(([name, r]) => `- ${name}: ${r.about}${r.choices ? `. ${Object.entries(r.choices).map(([value, what]) => value === what ? value : `${value} is ${what[0].toLowerCase()}${what.slice(1)}`).join("; ")}` : ""}`).join("\n")}`).join("\n\n");
const helpPage = () => `# How to play Last Card

Be the first to get rid of all your cards.

- Everyone gets 7 cards, and only you know your own. One card lies on the table.
- Chance decides who goes first in a channel. Against AppleCat alone, you start.
- On your turn, play a card with the same color as the last one, or the same number or sign. On red 5 goes any red card, and any 5.
- When you can't play, or don't want to, draw a card. If it fits you can play it at once, or pass.
- Skip: the next one misses a turn.
- Reverse: the game goes the other way around. With two players, it is your turn again.
- Draw two: the next one takes 2 cards and misses a turn.
- Wild: fits always, and you choose the color.
- Wild draw four: the same, and the next one takes 4 cards and misses a turn. It is only meant for when you have no card of the right color. The next one can challenge it. If you had one, you take the 4 cards, and if not, they take 6.
- With your second to last card, say last card. Who forgets can be caught until the next one has played, and takes 2 cards.
- Whoever has no cards left wins.

## Against AppleCat

- \`/lastcard alone\`: opens a window with your cards. Nobody else sees it, and it works anywhere
- \`/lastcard new\`: asks first how many play against you, how well, and with which rules

The cards that fit come first. Enter plays the one you are at. A wild is there once for each color, or a window asks for the color if you change that in the settings. The buttons have a letter each, to press with Alt:

- P: play this card
- D: draw a card, or pass when you took one
- L: say last card. Press it before you play your second to last card
- T: catch someone who forgot to say it
- H: challenge a wild draw four
- I: a hint, with what AppleCat would play and why
- W: what is going on, with the last card and who has how many
- N: a new game with the same rules
- O: a new game with other rules
- R: these rules
- S: the settings

\`/lastcard watch\` lets AppleCat's players play each other in this window while you listen, and shows all their cards. Enter on Next move doesn't wait for the pause. A setting tells why each card is played. When you close the window they stop, and \`/lastcard watch\` goes on.

If the setting for it is on, your game goes on after AppleCat was closed. \`/lastcard alone\` opens it again.

## In a channel

- \`/lastcard\`: starts a game in this channel. You are in it. When nobody else joins, AppleCat plays too
- \`/lastcard cards\`: opens the window with your cards for this game too

People say these as ordinary messages, with nothing else in them. You can too.

- in: join, before the cards come. There is room for ${mostPlayers}
- red 5 or r5: play that card. 5 is enough when only one of yours fits. The signs are skip, reverse and draw two, or +2
- wild blue, or +4 blue: play a wild or a wild draw four, and choose blue. Without a color, AppleCat chooses what you have most of
- draw: take a card. pass: keep the card you took
- last card: when you have one card left, or with the card before: red 5 last card
- catch: someone has one card and didn't say last card
- challenge: whoever played a wild draw four had the right color
- out: leave the game

The others get their cards in a private notice from you, and AppleCat doesn't show you those. ${Number(seconds.value) > 0 ? `There are ${count(Number(seconds.value), "second")} for each turn, or more when many play.` : "There is no limit for a turn, so \`/lastcard next\` goes on without someone."}

## Times

Put these after \`/lastcard\`, one or more, to start a game with them. While a game is on, the same changes them for it. Alone there is no limit.

- time 60: seconds for each turn. It is never less than 10 and 5 more for each player, so that the notices arrive. time 0 is no limit
- pass 20: seconds to play or pass after drawing, at least 10. pass 0 is as long as a turn
- join 40: seconds to join before the cards come
- pause 20: seconds between rounds
- warning 10: how many seconds before the end people are told. warning 0 is no warning

## Two-sided cards

\`/lastcard flip\` and \`/lastcard alone flip\` play with them, or any number of flip cards in the settings. A flip turns over every card, in all hands, in the deck and on the table. The second side has orange, teal, pink and purple, with draw five for draw two, skip everyone for skip, and a wild roulette for a wild draw four. In short they are o5, t5, pink 5 and purple 5. What is going on tells the other side of your cards too.

## During a game

- \`/lastcard play red 5\`, \`/lastcard draw\`, \`/lastcard call\`, \`/lastcard catch\` and \`/lastcard challenge\`: the same as saying it, and call says last card
- \`/lastcard next\`: deals now, or goes on when someone doesn't answer
- \`/lastcard again\`: tells only you how it stands
- \`/lastcard hint\`: what AppleCat would play with your cards, in a game against it
- \`/lastcard scores\`: tells the channel who has won most games there, if the setting for it is on. \`/lastcard scores alone\` tells you your own
- \`/lastcard stop\`: ends the game
- \`/lastcard help channel\`: tells the channel how to play${helps.value ? ". So does anyone there who says: last card help" : ""}

## Rules you can change

All are in the settings, which \`/lastcard settings\` opens. For one game only, type them after \`/lastcard\` or \`/lastcard alone\`, such as \`/lastcard alone stacking any sevens\`. These are whole sets of them:

- classic: none of them, also when the settings have some
- party: stacking any draw card, drawing until one fits, several cards at once, jumping in, 7 swaps hands and 0 passes them on
- harsh: stacking stronger draw cards, draw sixes and tens, roulettes, and who has 25 cards is out
- flip: two-sided cards
- all: nearly everything at once, but with one side

${rulesList()}

With several cards at once, say red 5 blue 5, or all 5. One that fits comes first, and the last one counts. With 7 swaps hands, say red 7 ann, or it is whoever has the fewest cards.

Points are the number of a card, 20 for one with a sign, and 50 for a wild.
`;

const leave = (game, player, text) => {
  const next = game.turn === player ? nextOf(game, player) : game.turn;
  remove(game, player);
  if (game.phase === "play" && (next !== game.turn || ending(game))) {
    if (text) {
      goOn(game, [text], next);
    } else {
      // The channel gets the new nick after the event.
      games.soon(game, () => goOn(game, [], next));
    }
  } else if (text && game.phase === "play") {
    tell(game, [text]);
  }

  refresh(game);
};
const act = (game, word, wanted, { key, nick, isYou, isTurn }) => {
  const seated = game.seats.find(p => p.key === key);
  const player = game.phase === "play" ? game.players.find(p => p.key === key) : null;
  if (word === "in") {
    const isLate = game.hasTeams && !seated;
    if (game.phase === "join" && !game.toldFull && (isLate || !seat(game, key, nick, { isYou }))) {
      game.toldFull = true;
      tell(game, [isLate ? "Nobody can join any more, since the teams are made." : `There is room for ${count(mostPlayers, "player")}, and they are all here.`]);
    }
  } else if (word === "out" && seated) {
    leave(game, seated, `${nick} leaves the game.`);
  } else if (player && wanted) {
    if (wanted.isLastCard) {
      // Many people say it when nobody has to.
      const problem = game.rules.calling === "off" ? null : callLast(game, player, true);
      if (problem) {
        correct(game, player, problem);
      }
    } else if (wanted.isCatch || (isTurn && game.turn === player) || (!isTurn && game.turn !== player && canJump(game, player) && wanted.color && same(game.top, wanted))) {
      // What someone says in the channel was heard there already.
      const problem = move(game, player, { ...wanted, saysLast: wanted.saysLast ? "told" : false });
      if (problem) {
        correct(game, player, problem);
      }
    }
  }
};

// ---- The command.
const here = where => games.get(where.key);
// The game here, or else the one against AppleCat.
const mineAt = where => {
  const game = here(where);
  return game && game.phase === "play" && youIn(game) ? game : games.get(placeAlone);
};
const inMine = (where, wanted) => {
  const game = mineAt(where);
  const you = game && youIn(game);
  if (!you) {
    return "There is no game here";
  }

  const problem = games.whyWait(game) ?? move(game, you, wanted);
  speakNow(game);
  return problem;
};
const inChannel = run => (given, where) => where.kind !== "channel" ? "This is for a channel. /lastcard alone is against AppleCat, and works anywhere" : here(where) ? run(here(where), where, given) : "There is no game here";
// Where the user started one, so that others can too, if the settings say so.
const known = new Set();
// Begins a game that the starter is in.
const open = (where, wanted, starter) => {
  const started = { times: { ...timesOf(), ...wanted.times }, phase: "join", seats: [], players: [], places: [], used: [], stuck: 0, empty: 0, penalty: 0, rules: wanted.rules, level: wanted.level, toldFull: false };
  seat(started, starter.key, starter.nick, { isYou: starter.isYou });
  const extras = shortOf(started.rules);
  return games.begin(where, started, () => {
    games.time(started, started.times.join, () => deal(started));
    return tell(started, [`Last Card! Be the first to get rid of all your cards. Say in to join ${starter.nick}. The cards come in ${count(started.times.join, "second")}.`, extras.length > 0 ? `Extra rules: ${join(extras)}.` : "", helps.value ? "For help, say: last card help." : ""]);
  });
};
const start = async ({ rules: text = "" }, where) => {
  if (where.kind !== "channel") {
    return "This is for a channel. /lastcard alone is against AppleCat, and works anywhere";
  }

  const words = (text ?? "").toLowerCase().split(/\s+/).filter(w => w);
  const wanted = wantedOf(words);
  if (wanted.problem) {
    return wanted.problem;
  }

  const game = here(where);
  if (game) {
    const isTimes = words.length > 0 && words.every((w, i) => i % 2 === 1 || Object.hasOwn(timeWords, w));
    return isTimes ? changeTimes(game, wanted.times) : game.phase === "join" && !game.seats.some(p => p.isYou) ? "There is a game here already. Say in to join" : "There is a game here already. /lastcard stop ends it, and /lastcard time 60 changes its time";
  }

  const problem = games.whyNot(where);
  if (problem) {
    return problem;
  }

  const { network } = where;
  const isSent = await open(where, wanted, { key: network.fold(network.nick), nick: network.nick, isYou: true });
  if (isSent !== false) {
    known.add(where.key);
  }

  return isSent;
};
// Someone in the channel wants to play. Once in half a minute is enough, also when nobody joins.
const asksToStart = applecat.limit(1, 30);
applecat.on("message", ({ where, network, sender, text, isOwn, isTalk, relayedBy }) => {
  if (starters.value === "me" || !isTalk || relayedBy || where?.kind !== "channel" || !/^\s*last ?card start\s*[.!]?\s*$/i.test(applecat.plain(text))) {
    return;
  }

  const isOp = isOwn || /[~&@]/.test(where.person(sender.name)?.status ?? "");
  if ((starters.value === "all" || (starters.value === "ops" && isOp) || (starters.value === "known" && known.has(where.key))) && !games.whyNot(where) && asksToStart.allows(where.key)) {
    const nick = isOwn ? network.nick : sender.name;
    // The answer comes after what they said.
    applecat.after(0, () => {
      if (!games.whyNot(where) && where.person(nick)) {
        open(where, wantedOf(), { key: network.fold(nick), nick, isYou: isOwn });
      }
    });
  }
});
const alone = ({ rules: text }) => {
  const words = (text ?? "").toLowerCase().split(/\s+/).filter(w => w);
  const wanted = wantedOf(words);
  if (wanted.problem) {
    return wanted.problem;
  }

  if (Object.keys(wanted.times).length > 0) {
    return "There is no time limit when you play alone";
  }

  const game = games.get(placeAlone);
  if (!game || (words.length > 0 && JSON.stringify(game.wanted) !== JSON.stringify(wanted))) {
    begin(wanted);
    return;
  }

  view(game);
  applecat.after(1, () => {
    if (isPlaying(game)) {
      applecat.speak(stateOf(game));
    }
  });
};
const watch = ({ rules: text }) => {
  const words = (text ?? "").toLowerCase().split(/\s+/).filter(w => w);
  const wanted = wantedOf(words);
  if (wanted.problem) {
    return wanted.problem;
  }

  if (Object.keys(wanted.times).length > 0) {
    return "The time between moves is in the settings, as lastcard.watching";
  }

  const game = games.get(placeWatched);
  if (!game || words.length > 0) {
    begin(wanted, true);
    return;
  }

  view(game);
  applecat.after(1, () => {
    if (isPlaying(game)) {
      applecat.speak(stateOf(game));
    }
  });
  rouse(game);
};
const goNext = inChannel(game => {
  const problem = games.whyWait(game);
  if (problem) {
    return problem;
  }

  if (game.phase === "play") {
    missed(game);
  } else {
    deal(game);
  }
});
const tellScores = where => {
  if (where.kind === "channel" && points.of(where.key)) {
    return where.say(`Most games of Last Card won in ${where.name}: ${points.ranked(where.key)}.`);
  }

  where.print(`${where.kind === "channel" ? `Nobody has won a game here${scoresKept.value ? " yet" : ", as far as is known. The setting lastcard.scores is off, so nothing is remembered"}. ` : ""}${ownScore()}.`);
};
const everyWord = ["own", ...Object.keys(modes), "easy", "normal", "hard", "others", ...Object.keys(timeWords), ...Object.keys(rules)];

applecat.command("lastcard", {
  about: "Plays the card game Last Card in this channel. People say in to join, and get their cards in a private notice. On their turn they say a card with the color or number of the last one, or draw. Whoever has no cards left wins. alone plays it against AppleCat, in a window. Rules from the settings can be typed after it, for one game",
  usage: "[RULES], alone [RULES], new, watch [RULES], cards, play CARD, draw, call, catch, challenge, hint, next, again, scores, scores alone, stop, settings, help or help channel",
  words: { NICK: { one: true } },
  complete: ws => {
    const before = ws.at(-2)?.toLowerCase() ?? "";
    return Object.hasOwn(rules, before) && rules[before].choices ? Object.keys(rules[before].choices) : ws.length > 1 && /^(play|catch|help|new|cards|draw|call|challenge|hint|next|again|scores|stop|settings)$/.test(ws[1].toLowerCase()) ? null : everyWord;
  },
  forms: {
    "": { about: "starts a game here, or tells that there is one", run: start },
    "alone [RULES]": { about: "plays against AppleCat", run: alone },
    "new": { about: "asks how you want to play against AppleCat", run: () => again(askNew) },
    "watch [RULES]": { about: "lets AppleCat's players play each other while you listen", run: watch },
    "hint": { about: "tells what AppleCat would play with your cards", run: (_, where) => {
      const game = games.get(placeAlone);
      return game ? void where.print(hintOf(game, youIn(game)), { speak: true }) : here(where) ? noHint : "There is no game against AppleCat now";
    } },
    "scores": { about: "tells the channel who has won most games there", run: (_, where) => tellScores(where) },
    "scores alone": { about: "tells how many games against AppleCat you have won", run: (_, where) => where.print(`${ownScore()}.`) },
    "cards": { about: "opens the window with your cards", run: inChannel((game, where) => game.phase !== "play" ? "The cards haven't come yet" : youIn(game) ? view(game) : "You aren't in this game") },
    "play CARD": { about: "plays a card on your turn", run({ card }, where) {
      const game = mineAt(where);
      const wanted = parse(card, name => Boolean(game && playerCalled(game, name)));
      return wanted?.kind ? inMine(where, wanted) : game ? "Usage: /lastcard play red 5, /lastcard play wild blue, or /lastcard play all 5" : "There is no game here";
    } },
    "draw": { about: "takes a card, or passes after that", run: (_, where) => inMine(where, { isDraw: true }) },
    "pass": (_, where) => inMine(where, { isDraw: true }),
    "call": { about: "says last card", run: (_, where) => inMine(where, { isLastCard: true }) },
    "catch [NICK]": { about: "catches who forgot to say last card", run: ({ nick }, where) => {
      const game = mineAt(where);
      return nick && game && !playerCalled(game, nick) ? `${nick} isn't in this game` : inMine(where, { isCatch: true, who: nick ?? undefined });
    } },
    "challenge": { about: "says that a wild draw four was played with another card that fits", run: (_, where) => inMine(where, { isChallenge: true }) },
    "next": { about: "deals now, or goes on without who doesn't answer. When you watch, it is the next move", run: (given, where) => here(where) || !viewed?.isWatched || !isPlaying(viewed) ? goNext(given, where) : nextMove(viewed) },
    "again": { about: "tells only you how it stands", run: (_, where) => {
      const game = here(where) ?? games.get(placeAlone);
      return game ? void where.print(stateOf(game)) : "There is no game here";
    } },
    "stop": { about: "ends the game", run: inChannel((game, where) => {
      drop(game);
      where.say("The game was stopped.");
    }) },
    "settings": { about: "opens the settings of Last Card", run: () => applecat.openSettings() },
    "help": { about: "opens the rules", run: rulesPage },
    "help channel": { about: "tells everyone here how to play", run: (_, where) => {
      if (where.kind !== "channel") {
        return "This is for a channel";
      }

      const game = here(where);
      howToPlay(game ? turnSeconds(game) : timesOf().time, game?.rules ?? wantedOf().rules).forEach(m => where.say(m));
    } },
    "RULES": { about: "starts one with these rules or times, such as stacking any sevens time 60", run: start },
  },
});
