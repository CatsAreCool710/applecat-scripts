// Hug someone with /hug
// @version 1.1.0
// @change 1.1.0 /help script hug tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group For fun
// @apps gui cli

applecat.help(`
It is sent as an action, as with /me.
- \`/hug ann\`: hugs ann
See: slap, trout, me

## /hug
Everyone here sees it as an action.
- \`/hug ann\`: hugs ann
- \`/hug everyone in here\`: more than a nick works too
`);

applecat.command("hug", {
  usage: "NICK",
  about: "Hugs someone",
  run: (nick, where) => nick ? where.tell(`/me hugs ${nick}`) : "Usage: /hug NICK",
});
