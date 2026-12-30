// See who still waits for an answer from you, with /waiting
// @version 1.1.1
// @change 1.1.1 Someone who writes to you while your clock is ahead isn't missed
// @change 1.1.1 Your automatic away message isn't taken for an answer
// @change 1.1.1 What the history sends again doesn't take anyone off the list
// @change 1.1.0 /help script waiting tells how to use it, with examples
// @change 1.0.3 Messages that a bouncer or server sends again are all there, also when two came at the same moment
// @change 1.0.2 Deletes the text of who waits in a closed chat too, when you turn the history off
// @change 1.0.1 Forgets what is older than 30 days on its own, and not only when something new comes
// @change 1.0.1 Keeps no text from a chat or network whose history is off, and deletes what it had when you turn it off
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group People
// @apps gui cli
//
// It has private messages and mentions of you. An automatic notice isn't an answer.
// In a channel an answer is for whom you reply to or name, or else for whoever wrote to you last. What waits is
// kept on this computer only, for 30 days, and without its text when AppleCat keeps no history or
// the conversation is encrypted.

applecat.help(`
It has private messages, and messages in channels that mention you. In a private chat, your message or action is an answer. Notices such as an automatic away reply don't count. In a channel, your message answers whom you reply to or name, or else whoever wrote to you last.
It is kept on this computer only, for 30 days. The text isn't kept from encrypted conversations, or where AppleCat keeps no history.
- \`/waiting\`: lists who waits
See: mentions, missed, unread

## /waiting
When you answer someone, they are taken off the list.
- \`/waiting\`: lists who waits, to go to the message's channel or chat, or to mark one as answered
- \`/waiting clear\`: forgets them all
`);

const longest = 30 * 86_400_000;
const most = 200;
const { ago } = applecat.phrases;

let waiting = store.get("waiting", []).map(w => ({ ...w, network: applecat.network(w.network)?.key ?? w.network }));
// Compare the server's times with its own. Use the local clock only for a buffer with no earlier line.
const since = store.get("alive", Date.now());
const previous = new Map(store.get("latest", []));
// The time of the newest line in each conversation since then.
const newest = new Map();
// What was looked at since AppleCat began. The history can come after newer lines, or a second time.
const seen = new Set();
const isIn = (one, where) => one.network === where.network.key && where.network.same(one.where, where.name);

const list = applecat.list("Waiting for an answer", {
  empty: "Nobody waits for an answer",
  filter: true,
  several: true,
  buttons: {
    "_Go to it": { closes: true, run([row]) {
      const network = applecat.network(row.of.network);
      const where = network?.find(row.of.where);
      if (where) {
        where.open();
      } else if (network && !network.isChannel(row.of.where)) {
        network.run(`/query ${row.of.where}`);
      } else {
        applecat.speak(`${row.of.where} isn't open`);
      }
    } },
    "_Answered": { run(rows) {
      waiting = waiting.filter(w => !rows.some(r => r.of === w));
      save();
    } },
  },
});
const show = () => {
  list.rows = [...waiting].sort((a, b) => b.at - a.at).map(w => ({
    key: `${w.network}/${w.where}/${w.nick}`,
    of: w,
    text: `${w.nick}${w.isPrivate ? "" : ` in ${w.where}`}, ${ago(w.at)}${w.count > 1 ? `, ${w.count} messages` : ""}${w.text ? `: ${w.text}` : ""}`,
  }));
};
// A chat that is closed can't be asked. Then it goes by AppleCat's own setting, and by the others that are
// open on that network, as all of them keep none when it is off for the network.
const mayKeep = one => {
  const network = applecat.network(one.network);
  const where = network?.find(one.where);
  if (where) {
    return where.keepsHistory && !where.isEncrypted;
  }

  const open = network?.conversations.filter(c => c.kind === "channel" || c.kind === "chat") ?? [];
  return applecat.get("keep_history") === "on" && (open.length === 0 || open.some(c => c.keepsHistory));
};
const save = () => {
  waiting = waiting.filter(w => Date.now() - w.at < longest).slice(-most);

  // History may have been turned off for that chat since.
  waiting.filter(w => w.text && !mayKeep(w)).forEach(w => { w.text = ""; });

  store.set("waiting", waiting);
  if (list.isOpen) {
    show();
  }
};
const alive = () => {
  const now = Date.now();
  const latest = new Map(previous);
  for (const [key, at] of newest) {
    if (at > (latest.get(key) ?? 0)) latest.set(key, at);
  }

  store.set("latest", [...latest].filter(([, at]) => now - at < longest));
  store.set("alive", now);
};
alive();
save();
applecat.every(60, () => {
  alive();
  if (waiting.length > 0) {
    save();
  }
});
applecat.on("unload", alive);

const pass = (where, time) => newest.set(where.key, Math.max(time.getTime(), newest.get(where.key) ?? 0));
const isNew = (where, time, isHistory, id, words) => {
  const at = time.getTime();
  const what = `${where.key} ${id ?? `${at} ${words}`}`;
  if (isHistory && (at <= (previous.get(where.key) ?? since) || seen.has(what))) {
    return false;
  }

  seen.add(what);
  if (seen.size > 5_000) seen.delete(seen.values().next().value);
  return true;
};

applecat.on("showing", ({ where, line }) => {
  const isPrivate = where.kind === "chat";
  if (!["message", "action"].includes(line.kind) || !(isPrivate || where.kind === "channel")) return;
  pass(where, line.time);
  if (!(isPrivate || line.isMention) || !isNew(where, line.time, line.isHistory, line.id, `${line.sender} ${line.text}`)) return;

  const before = waiting.find(w => isIn(w, where) && where.network.same(w.nick, line.sender));
  waiting = waiting.filter(w => w !== before);
  const keepsText = !where.isEncrypted && !line.isEncrypted && where.keepsHistory;
  waiting.push({
    network: where.network.key, where: where.name, nick: line.sender, isPrivate, at: line.time.getTime(), id: line.id,
    count: (before?.count ?? 0) + 1, text: keepsText ? line.text.slice(0, 200) : "",
  });
  save();
});

applecat.on("message", ({ where, text, kind, isOwn, isHistory, time, messageId, replyTo }) => {
  if (!isOwn || kind === "notice" || !where) return;
  pass(where, time);
  if (!isNew(where, time, isHistory, messageId, `me ${text}`)) return;

  // An answer from the history isn't one to what came after it.
  const here = waiting.filter(w => isIn(w, where) && !(isHistory && w.at > time.getTime()));
  if (here.length === 0) {
    return;
  }

  const words = applecat.plain(text).split(/[\s,:;.!?@]+/);
  const meant = here.filter(w => w.isPrivate || (replyTo && w.id === replyTo) || words.some(word => word && where.network.same(word, w.nick)));
  const answered = meant.length > 0 ? meant : [here.at(-1)];
  waiting = waiting.filter(w => !answered.includes(w));
  save();
});

applecat.on("nickChanged", ({ network, oldNick, newNick, isHistory, time }) => {
  const before = `${network.key}/${network.fold(oldNick)}`;
  const after = `${network.key}/${network.fold(newNick)}`;
  const at = Math.max(previous.get(before) ?? 0, newest.get(before) ?? 0);
  if (at > (previous.get(after) ?? 0) && (!isHistory || time.getTime() > at)) {
    previous.set(after, at);
  }

  let isChanged = false;
  for (const one of waiting.filter(w => w.network === network.key && network.same(w.nick, oldNick))) {
    if (isHistory && time.getTime() <= one.at) continue;
    one.nick = newNick;
    one.where = one.isPrivate ? newNick : one.where;
    isChanged = true;
  }

  if (isChanged) {
    save();
  }
});

applecat.command("waiting", {
  usage: "[clear]",
  about: "Lists private messages and mentions that you haven't answered, newest first. With clear, it forgets them all",
  complete: ["clear"],
  run(text, where) {
    if (text.toLowerCase() === "clear") {
      waiting = [];
      save();
      where.print("Nobody waits for an answer now");
      return;
    }

    if (text) {
      return "Usage: /waiting, or /waiting clear";
    }

    save();
    if (waiting.length === 0) {
      return "Nobody waits for an answer";
    }

    show();
    list.show();
  },
});
