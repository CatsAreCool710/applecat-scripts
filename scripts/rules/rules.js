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
A rule has words to wait for, and a command for when someone says them. It only counts public messages from other people, never old ones, notices or messages from bots. The same rule runs at most 3 times in half a minute in each channel. After 5 answers in a row to one person it waits a minute before answering them again.
To only hide messages, use /filter. To only hear about them, use /hilight.
See: filter, hilight, ignore

## /rules
- \`/rules\`: shows your rules, where you can add, change, turn off and remove them
- \`/rules add *free coins* = /kick $nick No advertising\`: whoever says something with free coins is kicked. Without a * the words can be anywhere in a message
- \`/rules add -in #cats -new 5m *http* = /echo A link from someone new: $nick\`: only in #cats, and only of people who joined less than 5 minutes ago
- \`/rules add -from ann lunch? = /msg ann yes!\`: only when ann says it. Names can have a *, as in guest*
- \`/rules add -join -in #cats guest* = /notice $nick Welcome! /nick gives you a name\`: when someone with such a nick joins. Coming back after a split doesn't count as joining. The words are for the nick here
- \`/rules add release = /msg me $nick in $channel: $text\`: sends it on. $text is the whole message, and $network the network
- \`/rules remove 2\`: takes the second one out. \`/rules off 2\` and \`/rules on 2\` turn it off and on. If both forms are there, only the one you chose stays
`);

const { ownList } = applecat.use("common_functions");
const { count } = applecat.phrases;
// What a rule never puts words of others into, since these would do what the words say.
const never = /^\/\^?(exec|eval|script|plugin|set|alias|bind|quote|raw|js|run|on|timer|source)\b/i;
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
  problem: r => never.test(r.command) && /\$(text|nick)\b/i.test(r.command) ? "This command can't have $nick or $text in it, since others choose what these are" : null,
});

// When someone joined, for -new. Who was there before isn't new.
const joined = new Map();
const keyOf = (where, network, nick) => `${where.key} ${network.fold(nick)}`;
const often = applecat.limit(3, 30);
const resting = applecat.limit(1, 60);
const runs = new Map();
const mayRun = (rule, where, network, nick) => {
  const key = `${textOf(rule)} ${where.key}`;
  const person = `${key} ${network.fold(nick)}`;
  if (resting.left(person) || !often.allows(key)) return false;
  const last = runs.get(key);
  const now = Date.now();
  const times = last?.person === person && now - last.at < 60_000 ? last.times + 1 : 1;
  if (times === 5) {
    resting.allows(person);
    runs.delete(key);
  } else {
    runs.set(key, { person, times, at: now });
    if (runs.size > 1000) runs.delete(runs.keys().next().value);
  }

  return true;
};
const contains = (words, text) => applecat.matches(words.includes("*") ? words : `*${words}*`, text);
// Someone else chose these, so nothing in them means anything: no variables, no second line, and no command of its own.
const safe = text => applecat.plain(text).replace(/[\r\n\0]+/g, " ").replace(/\$/g, "").trim();
const follow = (where, network, nick, text, isJoin) => {
  for (const rule of rules.all) {
    if (!rule.on || rule.join !== isJoin || (rule.in && !network.same(rule.in, where.name)) || (rule.from && !applecat.matches(rule.from, nick))
      || (rule.isNew && !(Date.now() - (joined.get(keyOf(where, network, nick)) ?? 0) < rule.isNew * 1000))
      || !(isJoin ? applecat.matches(rule.words, nick) : contains(rule.words, text)) || !mayRun(rule, where, network, nick)) {
      continue;
    }

    const values = { nick, text: safe(text), channel: where.name, network: network.name };
    const command = rule.command.replace(/\$(nick|text|channel|network)\b/gi, (_, name) => values[name.toLowerCase()]);
    // After what happened is in the list.
    applecat.after(0, () => where.run(command));
  }
};

applecat.on("message", ({ where, network, sender, text, isOwn, isTalk }) => {
  if (where && !isOwn && isTalk && sender.name) {
    follow(where, network, sender.name, applecat.plain(text), false);
  }
});
applecat.on("joined", ({ where, network, user, isSelf, isHistory, isNetjoin }) => {
  if (where && !isSelf && !isHistory && !isNetjoin) {
    joined.set(keyOf(where, network, user.nick), Date.now());
    if (joined.size > 5_000) {
      joined.delete(joined.keys().next().value);
    }

    follow(where, network, user.nick, "", true);
  }
});
applecat.on("nickChanged", ({ network, oldNick, newNick, isHistory }) => {
  if (isHistory) return;
  for (const where of network.conversations) {
    const at = joined.get(keyOf(where, network, oldNick));
    if (at !== undefined) {
      joined.delete(keyOf(where, network, oldNick));
      joined.set(keyOf(where, network, newNick), at);
    }
  }
});

const turn = (number, isOn, where) => {
  let rule = rules.all[number - 1];
  if (!rule) {
    return rules.length === 0 ? "You have no rules yet" : `You have ${count(rules.length, "rule")}. /rules shows them`;
  }

  const next = textOf({ ...rule, on: isOn });
  const wrong = rules.replace(rule, next);
  if (wrong) {
    const other = rules.all.find(one => one !== rule && textOf(one) === next);
    if (!other) return wrong;
    const problem = rules.remove(textOf(rule), { print() {} });
    if (problem) return problem;
    rule = other;
    number = rules.all.indexOf(other) + 1;
  }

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
