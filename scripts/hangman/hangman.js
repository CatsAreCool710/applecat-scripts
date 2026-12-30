// Hangman for a whole channel, with /hangman
// @version 1.2.1
// @change 1.2.1 Counts a wrong word of the right length once
// @change 1.2.1 Says when you were kicked from the channel, and not that you left
// @change 1.2.0 Counts only what people say, and no bots, actions or notices, and ends when you leave the channel
// @change 1.1.0 /help script hangman tells how to use it, with examples
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Takes guesses only from what everyone in the channel could read
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses game_functions 1.1.0
// @group Channel games
// @apps gui cli

applecat.help(`
The word is one of 40 English words.
See: unscramble, wordchain, trivia

## /hangman
Everyone in the channel but you can guess. A single letter or a word of the right length counts as a guess. The same guess only counts once. The sixth wrong guess loses.
- \`/hangman\`: starts a game in this channel
- \`/hangman stop\`: ends it, and tells everyone the word
`);

const { channelGames } = applecat.use("game_functions");

const words = ("keyboard network butterfly channel message bouncer rainbow penguin guitar volcano library pyramid whistle lantern "
  + "octopus blanket compass dolphin giraffe harbor jasmine kettle lighthouse marble noodle orchard pancake quartz river saddle "
  + "teapot umbrella violin walnut zebra biscuit cactus dragon feather meadow").split(" ");
const games = channelGames({
  name: "Hangman",
  // Only the user could have looked up the word. The answer comes after what was said.
  heard: (game, { text, nick, isOwn }) => { if (!isOwn) games.soon(game, where => guess(where, game, nick, text.toLowerCase())); },
});
const shown = game => [...game.word].map(letter => game.tried.has(letter) ? letter : "_").join(" ");

applecat.command("hangman", {
  about: "Starts a game of hangman here for everyone else to guess, or stops it",
  place: "channel",
  forms: {
    "": (_, where) => {
      const game = { word: words[Math.floor(Math.random() * words.length)], tried: new Set(), wrong: 0 };
      return games.begin(where, game, `Hangman! Say one letter or guess the whole word: ${shown(game)}. Any word of ${game.word.length} letters counts as a guess. The sixth wrong guess loses.`);
    },
    "stop": (_, where) => {
      const game = games.get(where.key);
      if (!game) {
        return "There is no game here";
      }

      games.drop(game);
      return where.say(`Hangman stopped. The word was ${game.word}.`);
    },
  },
});

const guess = (where, game, nick, said) => {
  if (said === game.word) {
    games.drop(game);
    where.say(`${nick} guessed it: ${game.word}!`);
  } else if (!/^[a-z]+$/.test(said) || (said.length !== 1 && said.length !== game.word.length)) {
    // Just talking.
  } else if (!game.tried.has(said)) {
    game.tried.add(said);
    if (!game.word.includes(said)) {
      game.wrong++;
      if (game.wrong < 6) {
        where.say(`No ${said}: ${shown(game)}, ${6 - game.wrong} wrong ${game.wrong === 5 ? "guess" : "guesses"} left.`);
      } else {
        games.drop(game);
        where.say(`No ${said}, and that's six wrong. The word was ${game.word}.`);
      }
    } else if (shown(game).includes("_")) {
      where.say(`Yes, ${said}: ${shown(game)}`);
    } else {
      games.drop(game);
      where.say(`${nick} finished it: ${game.word}!`);
    }
  }
};
