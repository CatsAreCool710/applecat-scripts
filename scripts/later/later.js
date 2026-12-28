// Leave someone a message for when they are back, with /later
// @version 1.0.1
// @change 1.0.1 A message stays until it was really sent, and /later NICK -delete takes it back
// @change 1.0.1 Someone who writes to you in private gets theirs too
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Useful

const { ago, count } = applecat.phrases;
const most = 10;
let messages = store.get("messages", []).map(m => ({ ...m, network: applecat.network(m.network)?.key ?? m.network }));
const isFor = (network, nick) => m => m.network === network.key && network.same(m.nick, nick);

applecat.command("later", {
  usage: "[NICK MESSAGE, or NICK -delete]",
  about: "Leaves a message that someone gets when they next talk where you are, write to you or join. Alone, it lists those waiting",
  run(text, where) {
    const network = where.network;
    if (!text) {
      const here = messages.filter(m => m.network === network.key);
      here.forEach(m => where.print(`For ${m.nick}, left ${ago(m.at)}: ${m.text}`));
      return here.length > 0 || "No messages are waiting";
    }

    const [, nick, message] = /^(\S+)\s+(.+)$/.exec(text) ?? [];
    if (!nick || network.isChannel(nick)) {
      return "Usage: /later NICK MESSAGE";
    }

    if (message.toLowerCase() === "-delete") {
      const gone = messages.filter(isFor(network, nick));
      if (gone.length === 0) {
        return `No messages are waiting for ${nick}`;
      }

      messages = messages.filter(m => !gone.includes(m));
      store.set("messages", messages);
      where.print(`Deleted ${count(gone.length, "message")} for ${nick}`);
      return;
    }

    if (messages.filter(isFor(network, nick)).length >= most) {
      return `${nick} has ${most} messages waiting already`;
    }

    messages.push({ network: network.key, nick, at: Date.now(), text: message });
    store.set("messages", messages);
    where.print(`${nick} will get it when they next talk where you are, write to you or join`);
  },
});

// Each stays here until it went out. One that couldn't is tried again, but not with everything they say.
const tried = new Map();
const give = (network, nick) => {
  for (const message of messages.filter(isFor(network, nick)).filter(m => Date.now() - (tried.get(m) ?? 0) > 600_000)) {
    tried.set(message, Date.now());
    network.notice(nick, `A message left for you ${ago(message.at)}: ${message.text}`).then(isSent => {
      if (isSent) {
        messages = messages.filter(m => m !== message);
        tried.delete(message);
        store.set("messages", messages);
      }
    });
  }
};

applecat.on("message", e => {
  if (!e.isOwn && !e.isHistory && ["channel", "chat"].includes(e.where?.kind)) {
    give(e.network, e.sender.name);
  }
});
applecat.on("joined", e => {
  if (!e.isSelf && !e.isHistory) {
    give(e.network, e.user.nick);
  }
});
