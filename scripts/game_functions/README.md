# game_functions

Functions for games in a channel. They see to what goes wrong in most games: bots that count as players, someone who changes their nick, a connection that is gone for a moment, and time that runs out just as the last answer comes.

This is a library. It does nothing by itself, and has no commands. It comes along with the games that need it.

## Using it

```js
// @needs 0.1.0, API 11
// @uses game_functions 1.0.0

const { channelGames, scores, give } = applecat.use("game_functions");

const games = channelGames({
  name: "Guess",
  command: "/guess",
  calls: ["guess"],
  help: () => "Guess: I think of a number from 1 to 20. Say one here.",
  people: ["points"],
  heard(game, { text, nick, key }) {
    if (Number(text) === game.number) {
      give(game.points, key, nick);
      games.say(game, `${nick} found it, it was ${game.number}!`);
      games.drop(game);
    }
  },
});

applecat.command("guess", {
  about: "Starts a game here",
  forms: {
    "": { place: "channel", async run(_, where) {
      const game = { number: 1 + Math.floor(Math.random() * 20), points: scores() };
      const isSent = await games.begin(where, game, "I think of a number from 1 to 20. Who finds it?");
      if (isSent === true) {
        games.time(game, 60, there => {
          there.say(`Nobody found it. It was ${game.number}.`);
          games.drop(game);
        });
      }

      return isSent;
    } },
    "stop": (_, where) => {
      const game = games.get(where.key);
      if (!game) {
        return "There is no game here";
      }

      games.drop(game);
      return where.say(`The game is over. It was ${game.number}.`);
    },
  },
});
```

## Games in channels

`channelGames(options)` keeps one game for each channel. It is a `Map` by the keys of channels, with these besides:

- `whyNot(where)`: why there can't be a game now, such as when you aren't connected, or `null`.
- `begin(where, game, first)`: begins one. `first` is what to say, or a function that says it. It gives `true` when that went out. Otherwise there is no game, and it gives why, or `false`. Return that from your command.
- `say(game, text)`: says something there. A list of sentences is fine too: they go together into as few messages as fit. `whisper(game, player, text)` tells only that player, and you don't see it. `player` is a nick, or one of the `seats` of the game, who only gets it while it is still the same person.
- `here(game, player)`: whether this one of the `seats` is in the channel, and still the same person. Ask it before a turn, and not whether someone with that nick is there.
- `later(game, seconds, run)`: what comes next in the game. There is one such thing at a time.
- `time(game, seconds, run, { warning, warn, warnings })`: time to answer. When the connection was gone meanwhile, everyone gets the whole time again.
- `leftOf(game)`: how many seconds are left. `soon(game, run, seconds)` is for an answer to someone, and doesn't change the time.
- `drop(game)`: ends it. Nothing of the game comes after that, so say the last words before or after it. `over(game, why)` is for a game that can't go on, and tells only you: "The game of Guess in #cats is over, because you left."
- `isOn(game)`: whether it is still going on, such as after a wait. `channelOf(game)` is its channel, or `null`.
- `whyWait(game)`: what to tell the user when the channel is gone, or `null` when the game can go on. Ask before a move from a command or a button. A game played alone can always go on.

These are the options:

- `name`, `command`: what the game is called, and the command for it.
- `calls`, `help`: someone who says "guess help" in the channel gets this text. That is once in half a minute at most.
- `heard(game, { text, nick, key })`: someone said something. Only what people say to everyone gets here: no bots, no old messages, no notices and no private replies. `key` is for the points and lists of the game, and not the nick.
- `people`: the names of what the game keeps by these keys, such as `points`. They go along when someone changes their nick.
- `seats`: the name of the list of players, such as `players`, in a game where someone has a place, cards or turns. It has to be in `people` too. Each player in it has `key` and `nick`, and the library adds `who`. A place belongs to the person: the same account, or the same user and host for those without one. When someone else speaks with the nick of a player who left, the place gets another key, so that nothing of it counts for the new one, and `here` is `false` for it.
- `left(game, { where, nick, key })`: someone is gone. `renamed(game, { old, key, nick })` tells of a new nick.
- `replaced(game, player)`: for games with `seats`. One player took the nick of another who left. Everyone was told, and here the old player leaves the game. Look for that object and not the nick, since both have the same one now. Without this, the place stays in the game, and `here` is `false` for it.
- `ended(game)`: the game is gone, however that came about. Close a window of it here, or the like.
- `again(game)`: what to say when the connection is back, such as the question that everyone waits for.
- `bridged: false`: people of other networks, who write through a bridge, don't play. That is for games with secret cards, since they can't get a private notice.
- `helps()`: whether "guess help" is answered now, such as by a setting.

## Points

- `scores()`: an empty object for points. `give(all, key, nick, points)` adds some.
- `ranked(all, most)`: "ann 3, bob 2". `winners(all)` is a list of the nicks with the most.
- `keptScores(key)`: points that stay after a game, for each channel. It gives `of(place)`, `give(place, who, nick, points)` and `ranked(place, most)`.

## Chance and cards

- `shuffled(list)`: all of a list in another order. To use a chance of your own, give it as `shuffled(list, random)`. The function gives a number from 0 up to, but not including, 1.
- `deck(decks)`: 52 cards in no order, or several times as many. A card is `{ rank, suit }`.
- `ranks` and `suits`: their names, from the ace to the king.
- `cardName(card, hasSuit)` and `cardNames(cards, hasSuits)`: "queen of hearts", and "2 of clubs, 7 of spades, and ace of hearts".
- `nextOf(players, player, isBack)`: whoever comes after someone in a circle.

## License

By Jeremiah Ticket, under the GPL-3.0-or-later license. What is new is in the [changelog](CHANGELOG.md).
