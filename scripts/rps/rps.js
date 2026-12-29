// Play rock, paper, scissors against AppleCat with /rps
// @version 1.1.0
// @change 1.1.0 /help script rps tells how to use it, with examples
// @change 1.0.1 An alias or other command that uses it stops when the message couldn't be sent
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games for yourself
// @apps gui cli

applecat.help(`
Your score counts all games together, wherever you played them, and is kept on this computer only.
- \`/rps rock\`: plays rock
See: roulette, slots

## /rps
Everyone here hears what you and AppleCat chose.
- \`/rps rock\`: plays rock. \`/rps r\` does too
- \`/rps score\`: says here how many games you won, lost and drew
- \`/rps reset\`: starts your score again, and tells only you
`);

const pick = list => list[Math.floor(Math.random() * list.length)];
const names = ["rock", "paper", "scissors"];
const none = { won: 0, lost: 0, drawn: 0 };

applecat.command("rps", {
  usage: "rock, paper, scissors, score or reset",
  about: "Plays rock, paper, scissors. The first letter is enough",
  complete: () => [...names, "score", "reset"],
  run(text, where) {
    const word = text.toLowerCase();
    const score = store.get("score", none);
    if (word === "score") {
      return where.tell(`Rock, paper, scissors: ${score.won} won, ${score.lost} lost, ${score.drawn} drawn.`);
    }

    if (word === "reset") {
      store.set("score", none);
      where.print("Your score starts again");
      return;
    }

    const yours = names.find(n => n === word || n[0] === word);
    if (!yours) {
      return "Usage: /rps rock, paper, scissors, score or reset";
    }

    const theirs = pick(names);
    const end = ["drawn", "won", "lost"][(names.indexOf(yours) - names.indexOf(theirs) + 3) % 3];
    const nick = where.network.nick;
    store.set("score", { ...score, [end]: score[end] + 1 });
    return where.tell(`${nick} plays ${yours}, AppleCat plays ${theirs}: ${{ drawn: "it's a draw", won: `${nick} wins`, lost: "AppleCat wins" }[end]}.`);
  },
});
