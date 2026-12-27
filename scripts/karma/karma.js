// Count nick++ and nick-- in your channels, and tell with /karma
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For channels
//
// A line that is only NICK++ or NICK-- counts, for someone who is in the channel. Nobody can give
// themselves karma.

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;
const karma = store.get("karma", {});
let isChanged = false;
const save = () => {
  if (isChanged) {
    store.set("karma", karma);
    isChanged = false;
  }
};
const keyOf = (network, nick) => `${network.name}/${nick}`.toLowerCase();

applecat.on("message", ({ network, where, sender, text, isOwn, isHistory }) => {
  const [, nick, sign] = /^([^\s+-][^\s+]*?)(\+\+|--)$/.exec(applecat.plain(text).trim()) ?? [];
  if (isHistory || where?.kind !== "channel" || !nick || !where.person(nick) || network.same(nick, isOwn ? network.nick : sender.name)) {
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
    where.tell(`${nick} has ${count(karma[keyOf(where.network, nick)] ?? 0, "point")} of karma.`);
  },
});
