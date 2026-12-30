// Count nick++ and nick-- in your channels, and tell with /karma
// @version 1.1.1
// @change 1.1.1 Doesn't count notices, actions or bots
// @change 1.1.0 /help script karma tells how to use it, with examples
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Counts only what everyone in the channel could read
// @change 1.0.1 Keeps networks apart by themselves and not by their names, and counts [ann] and {ann} as one where the server does
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Channel tools
// @apps gui cli
//
// A line that is only NICK++ or NICK-- counts, for someone who is in the channel. Nobody can give
// themselves karma.

applecat.help(`
Say only ann++ in a channel to give ann a point, or ann-- to take one. Anyone there can do that while ann is in the channel, but nobody can change their own points.
All channels of a network count together. The points are kept on this computer only.
- \`/karma ann\`: says how many points ann has

## /karma
Only ordinary messages like ann++ or ann-- in your channels count. Actions, notices and bots don't count.
- \`/karma ann\`: says here how many points ann has
- \`/karma\`: says how many you have
`);

const { count } = applecat.phrases;
let karma = store.get("karma", {});
let isChanged = false;
const save = () => {
  if (isChanged) {
    store.set("karma", karma);
    isChanged = false;
  }
};

// By the network itself, whatever it is called, and with nicks as its server compares them.
const upgrade = () => { karma = applecat.rekey(karma, (one, other) => one + other); };
upgrade();
applecat.on("ready", upgrade);
const keyOf = (network, nick) => `${network.key}/${network.fold(nick)}`;

applecat.on("message", ({ network, where, sender, text, isOwn, isHistory, isPublic, kind, isFromBot, relayedBy }) => {
  const [, nick, sign] = /^([^\s+-][^\s+]*?)(\+\+|--)$/.exec(applecat.plain(text).trim()) ?? [];
  // The same test as the games, also on API 10.
  const counts = isPublic && !isHistory && kind === "message" && (!isFromBot || relayedBy);
  if (!counts || !nick || !where.person(nick) || network.same(nick, isOwn ? network.nick : sender.name)) {
    return;
  }

  karma[keyOf(network, nick)] = (karma[keyOf(network, nick)] ?? 0) + (sign === "++" ? 1 : -1);
  isChanged = true;
});

applecat.every(60, save);
applecat.on("unload", save);

applecat.command("karma", {
  usage: "[NICK]",
  about: "Says how much karma someone has, or you",
  run(nick, where) {
    nick ||= where.network.nick;
    return where.tell(`${nick} has ${count(karma[keyOf(where.network, nick)] ?? 0, "point")} of karma.`);
  },
});
