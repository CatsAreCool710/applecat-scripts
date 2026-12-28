// Play rock, paper, scissors against AppleCat with /rps
// @version 1.0.1
// @change 1.0.1 An alias or other command that uses it stops when the message couldn't be sent
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Games
// @apps gui cli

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
