// Leave someone a message for when they are back, with /later
// @version 1.1.1
// @change 1.1.1 A message from an old version, kept by the name of its network, never goes to another network that gets that name later. /later lists it as not sent, and /later NICK -delete deletes it
// @change 1.1.0 A message is kept for the account of whoever it is for, when the server tells it, so nobody else who takes the nick gets it
// @change 1.1.0 Says so when the account isn't known, and whoever has the nick then gets the message
// @change 1.1.0 Someone gets theirs with the first private message that they write to you
// @change 1.0.1 A message stays until it was really sent, and /later NICK -delete takes it back
// @change 1.0.1 Someone who writes to you in private gets theirs too
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Useful
// @apps gui cli

const { ago, count } = applecat.phrases;
const most = 10;
let messages = store.get("messages", []);

// Until 1.0.0 they had the name of their network. That is looked at only once, since another network can get
// the same name later. What belongs to none that is here is kept and shown, and not sent.
if (store.get("form", 1) < 2) {
  messages = messages.map(m => {
    const its = applecat.networks.filter(n => n.name === m.network);
    return { ...m, network: its.length === 1 ? its[0].key : m.network };
  });
  store.set("messages", messages);
  store.set("form", 2);
}

const isUnused = m => !applecat.networks.some(n => n.key === m.network);
const isFor = (network, nick) => m => m.network === network.key && network.same(m.nick, nick);

// Anyone can take a nick, and only its owner can log in to an account. With one, that is who gets it.
const isTo = (network, nick, account) => m => m.account ? m.network === network.key && m.account.toLowerCase() === account?.toLowerCase() : isFor(network, nick)(m);
const accountHere = (network, nick) => network.conversations.map(c => c.person(nick)?.account).find(a => a) ?? null;

// The accounts of those who were here, for when they are gone again.
const accounts = new Map();
const see = (network, nick, told) => {
  const account = told || accountHere(network, nick);
  const key = `${network.key}/${network.fold(nick)}`;
  accounts.delete(key);
  if (account) {
    accounts.set(key, account);
    if (accounts.size > 5000) {
      accounts.delete(accounts.keys().next().value);
    }
  }

  return account;
};
const accountOf = (network, nick) => accountHere(network, nick) ?? accounts.get(`${network.key}/${network.fold(nick)}`) ?? null;

applecat.command("later", {
  usage: "[NICK MESSAGE, or NICK -delete]",
  about: "Leaves a message that someone gets when they next talk where you are, write to you or join. Alone, it lists those waiting",
  run(text, where) {
    const network = where.network;
    if (!text) {
      const here = messages.filter(m => m.network === network.key);
      here.forEach(m => where.print(`For ${m.nick}${m.account ? ` with the account ${m.account}` : ""}, left ${ago(m.at)}: ${m.text}`));
      const others = messages.filter(isUnused);
      others.forEach(m => where.print(`Not sent: for ${m.nick} on ${/^[0-9a-f]{32}$/.test(m.network) ? "a network that isn't here any more" : `a network called ${m.network}`}, left ${ago(m.at)}: ${m.text}`));
      return here.length > 0 || others.length > 0 || "No messages are waiting";
    }

    const [, nick, message] = /^(\S+)\s+(.+)$/.exec(text) ?? [];
    if (!nick || network.isChannel(nick)) {
      return "Usage: /later NICK MESSAGE";
    }

    if (message.toLowerCase() === "-delete") {
      const gone = messages.filter(m => isFor(network, nick)(m) || (isUnused(m) && network.same(m.nick, nick)));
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

    const account = accountOf(network, nick);
    messages.push({ network: network.key, nick, account, at: Date.now(), text: message });
    store.set("messages", messages);
    where.print(account ? `${nick} will get it when they next talk where you are, write to you or join, logged in as ${account}`
      : `${nick} will get it when they next talk where you are, write to you or join. Their account isn't known, so whoever has the nick then gets it`);
  },
});

// Each stays here until it went out. One that couldn't is tried again, but not with everything they say.
const tried = new Map();
const give = (network, nick, account) => {
  for (const message of messages.filter(isTo(network, nick, account)).filter(m => Date.now() - (tried.get(m) ?? 0) > 600_000)) {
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
  // The first message of someone new comes before there is a place for it.
  if (!e.isOwn && !e.isHistory && (e.where ? ["channel", "chat"].includes(e.where.kind) : e.conversation && !e.network.isChannel(e.conversation))) {
    give(e.network, e.sender.name, see(e.network, e.sender.name, e.account));
  }
});
applecat.on("joined", e => {
  if (!e.isSelf && !e.isHistory) {
    give(e.network, e.user.nick, see(e.network, e.user.nick, e.user.account));
  }
});
applecat.on("userChanged", e => {
  // They may log in only after they joined.
  if (!e.isHistory && e.after.account && e.after.account !== e.before.account && !e.network.same(e.after.nick, e.network.nick)) {
    give(e.network, e.after.nick, see(e.network, e.after.nick, e.after.account));
  }
});
