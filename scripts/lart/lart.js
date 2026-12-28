// Readjust someone's attitude with /lart
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For fun
// @apps gui cli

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
