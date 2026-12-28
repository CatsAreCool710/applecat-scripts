// Flip a coin with /coin
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Games
// @apps gui cli

applecat.command("coin", {
  about: "Flips a coin",
  run: (text, where) => where.tell(`/me flips a coin: ${Math.random() < 0.5 ? "heads" : "tails"}`),
});
