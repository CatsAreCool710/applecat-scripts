// Slap someone around a bit with a large trout, with /trout
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For fun
// @apps gui cli

applecat.command("trout", {
  usage: "NICK",
  about: "Slaps someone around a bit with a large trout",
  run: (nick, where) => nick ? where.tell(`/me slaps ${nick} around a bit with a large trout`) : "Usage: /trout NICK",
});
