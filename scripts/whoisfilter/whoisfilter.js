// Leave out the parts of a WHOIS that you don't want to hear
// @version 1.1.0
// @change 1.1.0 /help script whoisfilter tells how to use it, with examples of its settings
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group For channels
// @apps gui cli
//
// What it leaves out is on its page in the settings.

applecat.help(`
It works by itself on every /whois. At first it leaves out only the lines that AppleCat has no place of its own for.
- \`/set whoisfilter.idle on\`: leaves out how long someone was idle
- \`/set whoisfilter.channels on\`: leaves out their channels
- \`/set whoisfilter.other off\`: shows the other lines from the server again
- \`/set whoisfilter.keep bot; country\`: shows only those of them with bot or country in them
See: whois, notes

## keep
It counts while whoisfilter.other is on. A part of a word is enough, in capitals or not.
- \`/set whoisfilter.keep bot; country\`: keeps the lines with bot or country in them
- \`/set -add whoisfilter.keep modes\`: keeps those with modes too
- \`/set -clear whoisfilter.keep\`: keeps none
`);

const hides = (name, about, usual = false) => applecat.setting(name, { about, default: usual });
const server = hides("server", "Leave out the server");
const channels = hides("channels", "Leave out the channels");
const idle = hides("idle", "Leave out how long they were idle");
const signedOn = hides("signed_on", "Leave out when they connected");
const isSecure = hides("secure", "Leave out that the connection is encrypted");
const other = hides("other", "Leave out other lines from the server", true);
const kept = applecat.setting("keep", { about: "Other lines to keep: words that they have, one on each line", lines: true });

applecat.on("whois", e => {
  if (server.value) {
    e.server = null;
  }

  if (channels.value) {
    e.channels = [];
  }

  if (idle.value) {
    e.idle = null;
  }

  if (signedOn.value) {
    e.signedOn = null;
  }

  if (isSecure.value) {
    e.isSecure = false;
  }

  if (other.value) {
    const words = kept.value.toLowerCase().split("\n").map(w => w.trim()).filter(w => w);
    e.other = e.other.filter(line => words.some(w => line.toLowerCase().includes(w)));
  }
});
