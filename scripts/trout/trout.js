// Slap someone around a bit with a large trout, with /trout
// @version 1.1.0
// @change 1.1.0 /help script trout tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group For fun
// @apps gui cli

applecat.help(`
It is sent as an action, as with /me. The script slap takes another fish each time.
- \`/trout ann\`: slaps ann
See: slap, hug

## /trout
Everyone here sees it as an action.
- \`/trout ann\`: slaps ann around a bit with a large trout
`);

applecat.command("trout", {
  usage: "NICK",
  about: "Slaps someone around a bit with a large trout",
  run: (nick, where) => nick ? where.tell(`/me slaps ${nick} around a bit with a large trout`) : "Usage: /trout NICK",
});
