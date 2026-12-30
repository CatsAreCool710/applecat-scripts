// Ask when someone was last seen, and doing what, with /seen
// @version 1.1.0
// @change 1.1.0 /help script seen tells how to use it, with examples
// @change 1.0.4 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.3 Doesn't keep or repeat what someone wrote to you alone inside a channel, or only to its ops. Texts kept by older versions are deleted, once
// @change 1.0.3 Keeps networks apart by themselves and not by their names
// @change 1.0.2 Notes the first message of a new private chat too
// @change 1.0.1 With -s, only tells in the same channel what someone did in it, and nothing about private chats
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group People
// @apps gui cli
//
// It notes the last thing that each nick did, on this computer only.

applecat.help(`
It knows what happened where you were since you installed it: messages, joining, leaving, quitting, kicks and new nicks. It keeps only the last thing that each nick did, on this computer. What someone said is only kept where your history is. With \`/set keep_history off\` it keeps only when and where, and nothing of what is encrypted but when.
- \`/seen ann\`: tells you when ann was last seen, and doing what
See: whowas, lastlog

## /seen
It knows only what happened where you were. With -s, what someone said or did in a channel is only told in that channel, and nothing about private messages but when they came.
- \`/seen ann\`: tells you when ann was last seen, and doing what
- \`/seen -s ann\`: says it here
`);

const { ago } = applecat.phrases;
const most = 3000;
const longest = 30 * 86_400_000;
let seen = store.get("seen", {});
let isChanged = false;
let hasForgotten = false;

// Before 1.0.3 a private message that was shown in a channel could be among them.
if (store.get("form", 1) < 2) {
  Object.values(seen).forEach(s => delete s.said);
  store.set("seen", seen);
  store.set("form", 2);
}

// By the network itself, whatever it is called, and with nicks as its server compares them.
const upgrade = () => { seen = applecat.rekey(seen, (one, other) => one.at > other.at ? one : other); };
upgrade();
applecat.on("ready", upgrade);
const keyOf = (network, nick) => `${network.key}/${network.fold(nick)}`;
// Where the user keeps no history, or it is encrypted, nothing stays of what was said, also from before that was so.
const forget = () => {
  const keeps = new Map();
  for (const [key, one] of Object.entries(seen)) {
    if (!one.said) continue;
    const network = applecat.networks.find(n => key.startsWith(`${n.key}/`));
    const place = `${network?.key} ${one.channel}`;
    if (!keeps.has(place)) keeps.set(place, Boolean(network && one.channel && network.keepsHistory(one.channel) && !network.find(one.channel)?.isEncrypted));
    if (!keeps.get(place)) {
      delete one.said;
      isChanged = hasForgotten = true;
    }
  }
};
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
  forget();
  if (!isChanged) {
    return;
  }

  if (Object.keys(seen).length > most) {
    seen = Object.fromEntries(Object.entries(seen).filter(([, { at }]) => Date.now() - at < longest).sort(([, a], [, b]) => b.at - a.at).slice(0, most));
  }

  store.set("seen", seen);
  // The file from before stays beside the new one until the next time, and it has the words too.
  if (hasForgotten) store.set("seen", seen);
  isChanged = hasForgotten = false;
};

save();
applecat.every(60, save);
applecat.on("unload", save);

applecat.on("message", e => {
  if (e.isOwn) {
    return;
  }

  // What was said in private stays there.
  const said = applecat.plain(e.text).slice(0, 100);
  if (!e.isPublic) {
    note(e, e.sender.name, "talking in private", { isPrivate: true });
  } else {
    const isKept = e.where.keepsHistory && !e.where.isEncrypted && !e.isEncrypted;
    note(e, e.sender.name, `talking in ${e.where.name}`, { channel: e.where.name, ...(isKept && { said: e.kind === "action" ? `${e.sender.name} ${said}` : said }) });
  }
});
applecat.on("joined", e => note(e, e.user.nick, `joining ${e.channel}`, { channel: e.channel }));
applecat.on("parted", e => note(e, e.user.nick, `leaving ${e.channel}`, { channel: e.channel }));
applecat.on("quit", e => note(e, e.user.nick, "quitting the network", { isOpen: true }));
applecat.on("kicked", e => note(e, e.nick, `being kicked from ${e.channel}${e.by ? ` by ${e.by.name}` : ""}`, { channel: e.channel }));
applecat.on("nickChanged", e => {
  note(e, e.oldNick, `changing nick to ${e.newNick}`, { isOpen: true });
  note(e, e.newNick, `changing nick from ${e.oldNick}`, { isOpen: true });
});

applecat.command("seen", {
  usage: "[-s] NICK",
  about: "Shows you when someone was last seen, and doing what. With -s it says it here",
  run(text, where) {
    const [, says, nick] = /^(-s\s+)?(\S*)$/i.exec(text) ?? [];
    if (!nick || nick.toLowerCase() === "-s") {
      return "Usage: /seen [-s] NICK";
    }

    if (where.network.same(nick, where.network.nick)) {
      return "That's you";
    }

    forget();
    const last = seen[keyOf(where.network, nick)];

    // Where someone is and what was said there isn't repeated in another place. Only you see it elsewhere.
    const isHere = last?.channel && where.kind === "channel" && where.network.same(where.name, last.channel);
    const said = last?.said && (!says || isHere) ? `: ${last.said}` : "";
    const doing = last && (!says || isHere || last.isOpen) ? `, ${last.doing}` : "";
    const line = last ? `${nick} was last seen ${ago(last.at)}${doing}${said}` : `${nick} hasn't been seen since this script was installed`;
    return says ? where.tell(line) : where.print(line);
  },
});
