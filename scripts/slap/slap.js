// Slap someone around a bit with another fish each time, with /slap
// @version 1.1.0
// @change 1.1.0 /help script slap tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group For fun
// @apps gui cli
//
// AppleCat's own /slap always takes a large trout. This one goes before it.

applecat.help(`
It takes one of 25 kinds of fish at random. /slap without this script always takes a large trout, and so does the script trout.
- \`/slap ann\`: slaps ann around a bit with some fish
See: trout, hug, me

## /slap
Everyone here sees it as an action. It is one of 25 kinds of fish, at random.
- \`/slap ann\`: slaps ann around a bit with some fish
`);

const pick = list => list[Math.floor(Math.random() * list.length)];

const fish = [
  "a large trout", "a slippery eel", "a giant squid", "a rubber halibut", "a flapping salmon", "a tiny herring", "a fierce piranha",
  "a bucket of sardines", "a frozen mackerel", "an irate pufferfish", "a soggy catfish", "a wet flounder", "a tin of anchovies",
  "a startled clownfish", "a barracuda", "a sturgeon", "a confused cod", "a haddock", "a swordfish (flat side)", "a jellyfish",
  "an electric eel", "a koi carp", "a sardine", "an anchovy", "a kipper",
];

applecat.command("slap", {
  usage: "NICK",
  about: "Slaps someone around a bit with some fish",
  run: (nick, where) => nick ? where.tell(`/me slaps ${nick} around a bit with ${pick(fish)}`) : "Usage: /slap NICK",
});
