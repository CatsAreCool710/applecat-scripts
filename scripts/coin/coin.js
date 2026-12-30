// Flip a coin with /coin
// @version 1.1.1
// @change 1.1.1 Asking how it works doesn't play a game
// @change 1.1.0 /help script coin tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games for yourself
// @apps gui cli

applecat.help(`
Both sides have the same chance.
- \`/bind Ctrl+Shift+F8 /coin\`: flips one with a key
See: dice, choose, 8ball, bind

## /coin
- \`/coin\`: flips a coin, and everyone here sees whether it is heads or tails
`);

applecat.command("coin", {
  about: "Flips a coin",
  run: (text, where) => text ? "Usage: /coin" : where.tell(`/me flips a coin: ${Math.random() < 0.5 ? "heads" : "tails"}`),
});
