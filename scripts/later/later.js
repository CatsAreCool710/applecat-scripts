// Leave someone a message for when they are back, with /later
// @version 1.2.1
// @change 1.2.1 A message of several lines is kept as one
// @change 1.2.1 A comma or colon after the nick isn't part of it
// @change 1.2.0 /help script later tells how to use it, with examples
// @change 1.1.2 A message from the first version, kept by the name of its network, is never sent by itself any more, since another network can have that name. /later lists it as not sent, and /later -take sends it on this network
// @change 1.1.2 /later NICK -delete deletes only what is for this network, and what is listed as not sent only when there is nothing else for that nick
// @change 1.1.1 A message from an old version, kept by the name of its network, never goes to another network that gets that name later. /later lists it as not sent, and /later NICK -delete deletes it
// @change 1.1.0 A message is kept for the account of whoever it is for, when the server tells it, so nobody else who takes the nick gets it
// @change 1.1.0 Says so when the account isn't known, and whoever has the nick then gets the message
// @change 1.1.0 Someone gets theirs with the first private message that they write to you
// @change 1.0.1 A message stays until it was really sent, and /later NICK -delete takes it back
// @change 1.0.1 Someone who writes to you in private gets theirs too
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Notes and reminders
// @apps gui cli

applecat.help(`
They get it as a notice from you, so AppleCat has to be connected then. Messages wait on this computer, up to 10 for each nick.
When the server tells which account someone is logged in to, only that account gets the message, under any nick. Otherwise whoever has the nick then gets it, which could be someone else.
- \`/later ann The build is fixed\`: leaves ann a message
- \`/later\`: lists the messages that wait
See: remind, notes

## /later
They get it as a notice from you, so AppleCat has to be connected then. When their account isn't known, whoever has the nick then gets it, and AppleCat says so when you leave the message.
- \`/later ann The build is fixed\`: leaves ann a message
- \`/later\`: lists the messages that wait
- \`/later ann -delete\`: deletes those for ann
- \`/later -take Work\`: sends those here that the first version kept for a network called Work. /later lists them as not sent until then
`);

const { ago, count } = applecat.phrases;
const most = 10;
let messages = store.get("messages", []);

// Until 1.0.0 they had the name of their network. Another one can have that name now, so only the user can tell
// whether it is the same. Until then they are kept and shown, and not sent, as those of networks that are gone.
const isByName = m => !/^[0-9a-f]{32}$/.test(m.network);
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
  usage: "[NICK MESSAGE, NICK -delete, or -take NETWORK]",
  about: "Leaves a message that someone gets when they next talk where you are, write to you or join. Alone, it lists those waiting. -take sends those here that the first version kept for a network of that name",
  run(text, where) {
    const network = where.network;
    if (!text) {
      const here = messages.filter(m => m.network === network.key);
      here.forEach(m => where.print(`For ${m.nick}${m.account ? ` with the account ${m.account}` : ""}, left ${ago(m.at)}: ${m.text}`));
      const others = messages.filter(isUnused);
      others.forEach(m => where.print(`Not sent: for ${m.nick} on ${isByName(m) ? `a network called ${m.network}` : "a network that isn't here any more"}, left ${ago(m.at)}: ${m.text}`));
      new Set(others.filter(isByName).map(m => m.network)).forEach(name => where.print(`Is ${name} this network? Then type /later -take ${name}`));
      return here.length > 0 || others.length > 0 || "No messages are waiting";
    }

    const [isTaking, asked] = /^-take(?:\s+(.+))?$/i.exec(text) ?? [];
    if (isTaking) {
      const name = asked ?? network.name;
      const taken = messages.filter(m => isByName(m) && m.network.toLowerCase() === name.toLowerCase());
      if (taken.length === 0) {
        return `No messages are kept for a network called ${name}`;
      }

      taken.forEach(m => { m.network = network.key; });
      store.set("messages", messages);
      where.print(`Took over ${count(taken.length, "message")} for this network`);
      return;
    }

    const [, who, message] = /^(\S+)\s+(.+)$/.exec(text.replace(/\s*\n\s*/g, " ")) ?? [];
    const nick = who?.replace(/[,:]$/, "");
    if (!nick || nick.startsWith("-") || network.isChannel(nick)) {
      return "Usage: /later NICK MESSAGE";
    }

    if (message.toLowerCase() === "-delete") {
      const here = messages.filter(isFor(network, nick));
      const gone = here.length > 0 ? here : messages.filter(m => isUnused(m) && network.same(m.nick, nick));
      if (gone.length === 0) {
        return `No messages are waiting for ${nick}`;
      }

      messages = messages.filter(m => !gone.includes(m));
      store.set("messages", messages);
      where.print(here.length > 0 ? `Deleted ${count(gone.length, "message")} for ${nick}`
        : `No messages are waiting for ${nick} on this network, so ${count(gone.length, "message")} listed as not sent ${gone.length === 1 ? "was" : "were"} deleted`);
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
