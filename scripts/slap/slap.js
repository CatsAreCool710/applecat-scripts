// Slap someone around a bit with another fish each time, with /slap
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For fun
// @apps gui cli
//
// AppleCat's own /slap always takes a large trout. This one goes before it.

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
