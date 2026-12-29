// Show someone the ban hammer with /banhammer. Nobody is banned
// @version 1.1.0
// @change 1.1.0 /help script banhammer tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group For channels
// @apps gui cli

applecat.help(`
For a real ban there are /ban and /kickban.
See: ban, kickban, kick

## /banhammer
Everyone here sees it, as an action.
- \`/banhammer ann\`: gets it out for ann
- \`/banhammer everyone who types in capitals\`: any words work, not only a nick
`);

applecat.command("banhammer", {
  usage: "NICK",
  about: "Gets out the ban hammer for someone, without banning them",
  run: (nick, where) => nick ? where.tell(`/me gets out the ban hammer for ${nick}! ┠▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬`) : "Usage: /banhammer NICK",
});
