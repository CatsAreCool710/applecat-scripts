// Hug someone with /hug
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For fun
// @apps gui cli

applecat.command("hug", {
  usage: "NICK",
  about: "Hugs someone",
  run: (nick, where) => nick ? where.tell(`/me hugs ${nick}`) : "Usage: /hug NICK",
});
