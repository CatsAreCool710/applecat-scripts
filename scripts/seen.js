// Ask when someone was last seen, and doing what, with /seen
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
//
// It notes the last thing that each nick did, on this computer only.

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;
const ago = since => {
  const minutes = Math.floor((Date.now() - since) / 60000);
  return minutes < 1 ? "just now"
    : minutes < 60 ? `${count(minutes, "minute")} ago`
    : minutes < 60 * 24 ? `${count(Math.floor(minutes / 60), "hour")} ago`
    : `${count(Math.floor(minutes / 60 / 24), "day")} ago`;
};
const most = 3000;
const longest = 30 * 86_400_000;
let seen = store.get("seen", {});
let isChanged = false;

const keyOf = (network, nick) => `${network.name}/${nick}`.toLowerCase();
const note = ({ network, time }, nick, doing, talk) => {
  const at = time ? time.getTime() : Date.now();
  const key = keyOf(network, nick);

  // A bouncer's playback tells of what was before.
  if (at >= (seen[key]?.at ?? 0)) {
    seen[key] = { at, doing, ...talk };
    isChanged = true;
  }
};
const save = () => {
  if (!isChanged) {
    return;
  }

  if (Object.keys(seen).length > most) {
    seen = Object.fromEntries(Object.entries(seen).filter(([, { at }]) => Date.now() - at < longest).sort(([, a], [, b]) => b.at - a.at).slice(0, most));
  }

  store.set("seen", seen);
  isChanged = false;
};

applecat.every(60, save);
applecat.on("unload", save);

applecat.on("message", e => {
  if (e.isOwn || !e.where) {
    return;
  }

  // What was said in private stays there.
  const said = applecat.plain(e.text).slice(0, 100);
  if (e.where.kind !== "channel") {
    note(e, e.sender.name, "talking in private");
  } else {
    note(e, e.sender.name, `talking in ${e.where.name}`, { channel: e.where.name, said: e.kind === "action" ? `${e.sender.name} ${said}` : said });
  }
});
applecat.on("joined", e => note(e, e.user.nick, `joining ${e.channel}`));
applecat.on("parted", e => note(e, e.user.nick, `leaving ${e.channel}`));
applecat.on("quit", e => note(e, e.user.nick, "quitting the network"));
applecat.on("kicked", e => note(e, e.nick, `being kicked from ${e.channel}${e.by ? ` by ${e.by.name}` : ""}`));
applecat.on("nickChanged", e => {
  note(e, e.oldNick, `changing nick to ${e.newNick}`);
  note(e, e.newNick, `changing nick from ${e.oldNick}`);
});

applecat.command("seen", {
  usage: "[-s] NICK",
  about: "Shows you when someone was last seen, and doing what. With -s it says it here",
  run(text, where) {
    const [, says, nick] = /^(-s\s+)?(\S*)$/i.exec(text) ?? [];
    if (!nick) {
      return "Usage: /seen [-s] NICK";
    }

    if (where.network.same(nick, where.network.nick)) {
      return "That's you";
    }

    const last = seen[keyOf(where.network, nick)];

    // What was said in one channel isn't repeated in another. Only you see it elsewhere.
    const isHere = last?.channel && where.kind === "channel" && where.name.toLowerCase() === last.channel.toLowerCase();
    const said = last?.said && (!says || isHere) ? `: ${last.said}` : "";
    const line = last ? `${nick} was last seen ${ago(last.at)}, ${says && last.channel && !isHere ? "talking" : last.doing}${said}` : `${nick} hasn't been seen since this script was installed`;
    says ? where.tell(line) : where.print(line);
  },
});
