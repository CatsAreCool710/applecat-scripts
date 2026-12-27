// Leave someone a message for when they are back, with /later
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;
const ago = since => {
  const minutes = Math.floor((Date.now() - since) / 60000);
  return minutes < 1 ? "just now"
    : minutes < 60 ? `${count(minutes, "minute")} ago`
    : minutes < 60 * 24 ? `${count(Math.floor(minutes / 60), "hour")} ago`
    : `${count(Math.floor(minutes / 60 / 24), "day")} ago`;
};
const most = 10;
let messages = store.get("messages", []);
const isFor = (network, nick) => m => m.network === network.name && network.same(m.nick, nick);

applecat.command("later", {
  usage: "[NICK MESSAGE]",
  about: "Leaves a message that someone gets when they next talk or join where you are. Alone, it lists those waiting",
  run(text, where) {
    const network = where.network;
    if (!text) {
      const here = messages.filter(m => m.network === network.name);
      here.forEach(m => where.print(`For ${m.nick}, left ${ago(m.at)}: ${m.text}`));
      return here.length > 0 || "No messages are waiting";
    }

    const [, nick, message] = /^(\S+)\s+(.+)$/.exec(text) ?? [];
    if (!nick || network.isChannel(nick)) {
      return "Usage: /later NICK MESSAGE";
    }

    if (messages.filter(isFor(network, nick)).length >= most) {
      return `${nick} has ${most} messages waiting already`;
    }

    messages.push({ network: network.name, nick, at: Date.now(), text: message });
    store.set("messages", messages);
    where.print(`${nick} will get it when they next talk or join where you are`);
  },
});

const give = (network, nick) => {
  const theirs = messages.filter(isFor(network, nick));
  if (theirs.length > 0) {
    messages = messages.filter(m => !theirs.includes(m));
    store.set("messages", messages);
    theirs.forEach(m => network.notice(nick, `A message left for you ${ago(m.at)}: ${m.text}`));
  }
};

applecat.on("message", e => {
  if (!e.isOwn && !e.isHistory && e.where?.kind === "channel") {
    give(e.network, e.sender.name);
  }
});
applecat.on("joined", e => {
  if (!e.isSelf && !e.isHistory) {
    give(e.network, e.user.nick);
  }
});
