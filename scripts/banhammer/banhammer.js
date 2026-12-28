// Show someone the ban hammer with /banhammer. Nobody is banned
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For channels
// @apps gui cli

applecat.command("banhammer", {
  usage: "NICK",
  about: "Gets out the ban hammer for someone, without banning them",
  run: (nick, where) => nick ? where.tell(`/me gets out the ban hammer for ${nick}! ┠▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬`) : "Usage: /banhammer NICK",
});
