// Readjust someone's attitude with /lart
// @version 1.1.0
// @change 1.1.0 /help script lart tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group For fun
// @apps gui cli

applecat.help(`
It takes one of six rebukes at random, such as pointing someone at the FAQ, slowly. It is sent as an action, as with /me.
- \`/lart ann\`: rebukes ann
See: slap, trout, hug

## /lart
Everyone here sees it as an action. It is another one each time, such as pointing ann at the FAQ, slowly.
- \`/lart ann\`: rebukes ann
`);

const pick = list => list[Math.floor(Math.random() * list.length)];

const lines = [
  "applies the luser attitude readjustment tool to @@",
  "hands @@ a printed copy of the RFC and waits",
  "points @@ at the FAQ, slowly",
  "gives @@ a firm talking-to about netiquette",
  "sets @@'s caps lock key on fire",
  "makes @@ read the topic out loud, twice",
];

applecat.command("lart", {
  usage: "NICK",
  about: "Gives someone a gentle rebuke",
  run: (nick, where) => nick ? where.tell(`/me ${pick(lines).replace("@@", () => nick)}`) : "Usage: /lart NICK",
});
