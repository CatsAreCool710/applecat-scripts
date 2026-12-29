// Hangman for a whole channel, with /hangman
// @version 1.1.0
// @change 1.1.0 /help script hangman tells how to use it, with examples
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Takes guesses only from what everyone in the channel could read
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games
// @apps gui cli

applecat.help(`
The word is one of 40 English words.
See: unscramble, wordchain, trivia

## /hangman
Everyone in the channel but you guesses, by writing one letter or the whole word as a message. Other messages are left alone. The sixth wrong letter loses.
- \`/hangman\`: starts a game in this channel
- \`/hangman stop\`: ends it, and tells everyone the word
`);

const pick = list => list[Math.floor(Math.random() * list.length)];
// Games and lists are kept for each channel of each network.
const placeOf = where => where.key;
const words = ("keyboard network butterfly channel message bouncer rainbow penguin guitar volcano library pyramid whistle lantern "
  + "octopus blanket compass dolphin giraffe harbor jasmine kettle lighthouse marble noodle orchard pancake quartz river saddle "
  + "teapot umbrella violin walnut zebra biscuit cactus dragon feather meadow").split(" ");
const games = new Map();
const shown = game => [...game.word].map(letter => game.tried.has(letter) ? letter : "_").join(" ");

applecat.command("hangman", {
  usage: "[stop]",
  about: "Starts a game of hangman here for everyone else to guess, or stops it",
  async run(text, where) {
    if (where.kind !== "channel") {
      return "Hangman is played in a channel";
    }

    const place = placeOf(where);
    const game = games.get(place);
    if (text.toLowerCase() === "stop") {
      if (!game) {
        return "There is no game here";
      }

      games.delete(place);
      return where.say(`Hangman stopped. The word was ${game.word}.`);
    }

    if (game) {
      return "There is a game here already. /hangman stop ends it";
    }

    const started = { word: pick(words), tried: new Set(), wrong: 0 };
    games.set(place, started);
    const isSent = await where.say(`Hangman! Say one letter, or the whole word: ${shown(started)}, ${started.word.length} letters. The sixth wrong guess loses.`);
    if (!isSent) {
      games.delete(place);
    }

    return isSent;
  },
});

const guess = (where, nick, said) => {
  const place = placeOf(where);
  const game = games.get(place);
  if (!game) {
    return;
  }

  if (said === game.word) {
    games.delete(place);
    where.say(`${nick} guessed it: ${game.word}!`);
  } else if (!/^[a-z]$/.test(said)) {
    // Just talking.
  } else if (!game.tried.has(said)) {
    game.tried.add(said);
    if (!game.word.includes(said)) {
      game.wrong++;
      if (game.wrong < 6) {
        where.say(`No ${said}: ${shown(game)}, ${6 - game.wrong} wrong ${game.wrong === 5 ? "guess" : "guesses"} left.`);
      } else {
        games.delete(place);
        where.say(`No ${said}, and that's six wrong. The word was ${game.word}.`);
      }
    } else if (shown(game).includes("_")) {
      where.say(`Yes, ${said}: ${shown(game)}`);
    } else {
      games.delete(place);
      where.say(`${nick} finished it: ${game.word}!`);
    }
  }
};

applecat.on("message", ({ where, sender, text, isOwn, isHistory, isPublic }) => {
  if (!isOwn && !isHistory && isPublic && games.has(placeOf(where))) {
    // After what they said is in the list.
    applecat.after(0, () => guess(where, sender.name, applecat.plain(text).trim().toLowerCase()));
  }
});
