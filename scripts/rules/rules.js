// Have a command run when someone says certain words or joins, with /rules
// @version 1.0.0
// @change 1.0.0 The first version
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.0.0
// @group Channel tools
// @apps gui cli
//
// It does nothing until you make a rule. Then it runs the command of the rule, as if you typed it, when someone else
// says what the rule waits for. Your own messages, old ones and private replies in a channel never count.

applecat.help(`
A rule has words to wait for, and a command for when someone says them. It never counts what you say yourself, nor old messages. The same rule runs 3 times in half a minute at most, so nobody can make you flood a channel.
Only commands that say something, or do something to someone in a channel, can have $nick, $text or $channel in them, since others choose what these are. An alias counts as what it leads to.
To only hide messages, use /filter. To only hear about them, use /hilight.
See: filter, hilight, ignore

## /rules
- \`/rules\`: shows your rules, where you can add, change, turn off and remove them
- \`/rules add *free coins* = /kick $nick No advertising\`: whoever says something with free coins is kicked. Without a * the words can be anywhere in a message
- \`/rules add -in #cats -new 5m *http* = /echo A link from someone new: $nick\`: only in #cats, and only of people who joined less than 5 minutes ago
- \`/rules add -from ann lunch? = /msg ann yes!\`: only when ann says it. Names can have a *, as in guest*
- \`/rules add -join -in #cats guest* = /notice $nick Welcome! /nick gives you a name\`: when someone with such a nick joins. The words are for the nick here
- \`/rules add release = /msg me $nick in $channel: $text\`: sends it on. $text is the whole message, and $network the network
- \`/rules remove 2\`: takes the second one out. \`/rules off 2\` and \`/rules on 2\` turn it off and on
`);

const { ownList } = applecat.use("common_functions");
const { count, join } = applecat.phrases;
// What can have words of others in it. Anything else might do what these words say.
const harmless = new Set(["say", "msg", "me", "notice", "describe", "onotice", "query", "echo", "speak", "ctcp", "ping", "version", "time", "slap",
  "kick", "ban", "kickban", "unban", "mute", "unmute", "op", "halfop", "voice", "deop", "dehalfop", "devoice", "mode", "invite", "topic", "ignore", "whois", "whowas", "who"]);
// Why a rule can't run, or null. An alias counts as what it leads to now, which can be another command later.
const whyNot = ({ command }) => {
  if (!/\$(nick|text|channel)\b/i.test(command)) return null;
  const its = applecat.leadsTo(command);
  const wrong = its?.find(name => !harmless.has(name));
  if (its && !wrong) return null;
  const [name] = command.split(" ", 1);
  const since = "can't have $nick, $text or $channel in it, since others choose what these are";
  return !its ? `Nobody can tell what ${name} leads to, so it ${since}` : name.replace(/^\/\^?/, "").toLowerCase() === wrong ? `This command ${since}` : `${name} leads to /${wrong}, which ${since}`;
};
const options = { in: "in", from: "from", new: "isNew" };
const read = typed => {
  const rule = { on: true, join: false, in: "", from: "", isNew: 0 };
  let rest = typed.trim();
  while (true) {
    const [whole, alone, valued, value] = /^-(?:(join|off)|(in|from|new)\s+(\S+))\s+/i.exec(rest) ?? [];
    if (whole === undefined) break;
    rest = rest.slice(whole.length);
    const word = (alone ?? valued).toLowerCase();
    if (word === "join") {
      rule.join = true;
    } else if (word === "off") {
      rule.on = false;
    } else if (word === "new") {
      rule.isNew = applecat.seconds(value) ?? 0;
      if (rule.isNew <= 0) return null;
    } else {
      rule[options[word]] = value;
    }
  }

  const [, words, command] = /^([^]+?)\s+=\s+(\/[^]+)$/.exec(rest) ?? [];
  return words && !/^\//.test(words) ? { ...rule, words: words.trim(), command: command.replace(/\s+/g, " ").trim() } : null;
};
const textOf = r => `${r.on ? "" : "-off "}${r.join ? "-join " : ""}${r.in ? `-in ${r.in} ` : ""}${r.from ? `-from ${r.from} ` : ""}${r.isNew ? `-new ${r.isNew}s ` : ""}${r.words} = ${r.command}`;
const rules = ownList("rules", {
  title: "Rules",
  what: "rule",
  read,
  text: textOf,
  most: 200,
  usage: "Usage: /rules add WORDS = /COMMAND, such as /rules add *free coins* = /kick $nick",
  hint: "Words to wait for, then = and a command, such as *free coins* = /kick $nick No advertising. Before the words there can be -in #cats, -from ann, -new 5m, -join, or -off",
  problem: r => r.on ? whyNot(r) : null,
});
// Turns one off that can't run, and tells the user, who made it when it still could.
const stop = (rule, why, where) => {
  const number = rules.all.indexOf(rule) + 1;
  if (number === 0) return;
  if (rules.replace(rule, textOf({ ...rule, on: false }))) rules.remove(textOf(rule), where);
  where?.print(`Rule ${number} is off now: ${rule.words} = ${rule.command}. ${why}`, { speak: true });
};

// Rules from before that have other commands stay in the list. The user is told so once.
const tell = where => {
  if (!where || store.get("told", false)) return;
  store.set("told", true);
  const numbers = rules.all.flatMap((rule, at) => rule.on && whyNot(rule) ? [at + 1] : []);
  if (numbers.length > 0) {
    where.print(`${numbers.length === 1 ? "Rule" : "Rules"} ${join(numbers)} can't run any more. Only commands that say something or do something to someone can have $nick, $text or $channel in them, since others choose what these are. /rules shows your rules`, { speak: true });
  }
};
tell(applecat.current);
applecat.on("ready", ({ network }) => tell(applecat.current ?? network.server));

// When someone joined, for -new. Who was there before isn't new.
const joined = new Map();
const keyOf = (where, network, nick) => `${where.key} ${network.fold(nick)}`;
const often = applecat.limit(3, 30);
const contains = (words, text) => applecat.matches(words.includes("*") ? words : `*${words}*`, text);
// Someone else chose these, so nothing in them means anything: no variables, no second line, and no command of its own.
const safe = text => applecat.plain(text).replace(/[\r\n\0]+/g, " ").replace(/\$/g, "").trim();
// Someone behind a bridge can be called anything. A nick of IRC stays as it is, or it would be another person's.
const oneWord = nick => /[\s$\p{Cc}]/u.test(nick) ? safe(nick).replace(/\s+/g, "_") || "_" : nick;
const follow = (where, network, nick, text, isJoin) => {
  for (const rule of rules.all) {
    if (!rule.on || rule.join !== isJoin || (rule.in && !network.same(rule.in, where.name)) || (rule.from && !applecat.matches(rule.from, nick))
      || (rule.isNew && !(Date.now() - (joined.get(keyOf(where, network, nick)) ?? 0) < rule.isNew * 1000))
      || !(isJoin ? applecat.matches(rule.words, nick) : contains(rule.words, text)) || !often.allows(`${textOf(rule)} ${where.key}`)) {
      continue;
    }

    const values = { nick: oneWord(nick), text: safe(text), channel: where.name, network: network.name };
    const command = rule.command.replace(/\$(nick|text|channel|network)\b/gi, (_, name) => values[name.toLowerCase()]);
    // After what happened is in the list.
    applecat.after(0, () => {
      const why = whyNot(rule);
      if (why) {
        stop(rule, why, where);
      } else {
        where.run(command);
      }
    });
  }
};

applecat.on("message", ({ where, network, sender, text, isOwn, isHistory, isPrivateInChannel, onlyFor }) => {
  if (where && !isOwn && !isHistory && !isPrivateInChannel && !onlyFor && sender.name) {
    follow(where, network, sender.name, applecat.plain(text), false);
  }
});
applecat.on("joined", ({ where, network, user, isSelf, isHistory }) => {
  if (where && !isSelf && !isHistory) {
    joined.set(keyOf(where, network, user.nick), Date.now());
    if (joined.size > 5_000) {
      joined.delete(joined.keys().next().value);
    }

    follow(where, network, user.nick, "", true);
  }
});
applecat.on("nickChanged", ({ network, oldNick, newNick }) => {
  for (const where of network.conversations) {
    const at = joined.get(keyOf(where, network, oldNick));
    if (at !== undefined) {
      joined.delete(keyOf(where, network, oldNick));
      joined.set(keyOf(where, network, newNick), at);
    }
  }
});

const turn = (number, isOn, where) => {
  const rule = rules.all[number - 1];
  if (!rule) {
    return rules.length === 0 ? "You have no rules yet" : `You have ${count(rules.length, "rule")}. /rules shows them`;
  }

  const why = isOn ? whyNot(rule) : null;
  if (why) return why;
  rules.replace(rule, textOf({ ...rule, on: isOn }));
  where.print(`Rule ${number} is ${isOn ? "on" : "off"}: ${rule.words} = ${rule.command}`);
};
applecat.command("rules", {
  about: "Shows your rules, which run a command when someone says certain words or joins. add makes one, remove takes one out, and on and off turn one on and off",
  words: { NUMBER: { least: 1, most: 200 } },
  forms: {
    "": () => rules.show(),
    "add RULE": ({ rule }, where) => rules.add(rule, where),
    "remove NUMBER": ({ number }, where) => {
      const rule = rules.all[number - 1];
      return rule ? rules.remove(textOf(rule), where) : turn(number, true, where);
    },
    "on NUMBER": ({ number }, where) => turn(number, true, where),
    "off NUMBER": ({ number }, where) => turn(number, false, where),
  },
});
