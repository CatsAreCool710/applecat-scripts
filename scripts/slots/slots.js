// A fruit machine with pretend coins, with /slots
// @version 1.1.1
// @change 1.1.1 Asking how it works doesn't play a game
// @change 1.1.0 /help script slots tells how to use it, with examples
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Says numbers as the rest of AppleCat does
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games for yourself
// @apps gui cli
//
// Three of a kind win: sevens 100, stars 50, bells 30, lemons 20, cherries 15. Two cherries win 5.

applecat.help(`
You have the same coins everywhere, and they are kept on this computer only.
- \`/slots\`: pulls the lever for 5 coins
See: rps, roulette

## /slots
Three of a kind win: sevens 100, stars 50, bells 30, lemons 20, cherries 15. Two cherries win 5. Everyone here hears how it went.
- \`/slots\`: pulls the lever for 5 coins
- \`/slots coins\`: says here how many coins you have
- \`/slots reset\`: gives you 100 coins again, and tells only you
`);

const pick = list => list[Math.floor(Math.random() * list.length)];
const { count } = applecat.phrases;
const reels = ["cherry", "cherry", "lemon", "lemon", "bell", "bell", "star", "seven"];
const three = { seven: 100, star: 50, bell: 30, lemon: 20, cherry: 15 };

applecat.command("slots", {
  usage: "[coins or reset]",
  about: "Pulls the lever for 5 pretend coins, says how many you have, or starts again with 100",
  complete: () => ["coins", "reset"],
  run(text, where) {
    const nick = where.network.nick;
    const word = text.toLowerCase();
    const coins = store.get("coins", 100);
    if (word === "coins") {
      return where.tell(`${nick} has ${count(coins, "coin")}.`);
    }

    if (word === "reset") {
      store.set("coins", 100);
      where.print("You have 100 coins again");
      return;
    }

    if (word) return "Usage: /slots, /slots coins or /slots reset";

    if (coins < 5) {
      return "You are out of coins. /slots reset gives you 100";
    }

    const got = [pick(reels), pick(reels), pick(reels)];
    const win = got.every(g => g === got[0]) ? three[got[0]] : got.filter(g => g === "cherry").length === 2 ? 5 : 0;
    store.set("coins", coins - 5 + win);
    return where.tell(`${got.join(", ")}: ${nick} ${win > 0 ? `wins ${count(win, "coin")}` : "loses 5 coins"}, and has ${coins - 5 + win}.`);
  },
});
