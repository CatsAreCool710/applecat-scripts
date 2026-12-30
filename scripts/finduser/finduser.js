// Find people by any part of their nick, host, account or real name, with /find_user, and those who are here twice, with /clones
// @version 1.3.0
// @change 1.3.0 /user_clones does the same as /clones, for when another command has that name
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group People
// @apps gui cli
// @needs 0.1.0, API 10
// @change 1.2.0 /help script finduser tells how to use it, with examples of its commands
// @change 1.1.0 /clones lists the nicks here that share a host or an account
// @change 1.0.2 With -all, counts everyone once, and tells all the channels that you share with someone, also when only one of them knows their host
// @change 1.0.1 Says that it needs a newer AppleCat, in place of not loading in an older one

applecat.help(`
Only you see what is found, and nobody is told. It looks in the nick lists that AppleCat has. The host of some people isn't in there until you type /who in the channel, which asks the server for all.
- \`/find_user example.org\`: lists the people here from that host
- \`/clones -all\`: lists who could be the same person, in all your channels of this network
See: who, whois, masks, common

## /find_user
- \`/find_user ann\`: lists the people here with ann in their nick, host, account or real name
- \`/find_user ann*\`: a mask without ! or @ is for the nick, so this lists the nicks that begin with ann
- \`/find_user *!*@192.0.2.* -all\`: looks for a host in all your channels, and says which ones they are in

## /clones
Sharing a host can also mean the same web chat, bouncer or school.
- \`/clones\`: lists the nicks here with the same host or account
- \`/clones -all\`: in all your channels of this network

## /user_clones
Another name for /clones. Use this one when ChannelGuard has /clones.
- \`/user_clones -all\`: lists the nicks that share a host or account in all your channels of this network
`);

const { count } = applecat.phrases;
const addressOf = p => p.host ? `${p.nick}!${p.user ?? "*"}@${p.host}` : p.nick;

applecat.command("find_user", {
  usage: "TEXT [-all]",
  about: "Lists the people here whose nick, host, account or real name has a text in it, or fits a mask such as *!*@*.example.org. -all looks in all your channels of this network",
  complete: (words, where) => words.length === 1 ? where.people.map(p => p.nick) : ["-all"],
  run(text, where) {
    const words = text.split(/\s+/).filter(w => w);
    const isEverywhere = words.some(w => w.toLowerCase() === "-all");
    const wanted = words.filter(w => w.toLowerCase() !== "-all").join(" ");
    if (!wanted) {
      return "Usage: /find_user TEXT, such as /find_user example.org";
    }

    const channels = isEverywhere ? where.network.conversations.filter(c => c.kind === "channel") : [where];
    if (channels.every(c => c.kind !== "channel")) {
      return "Use this in a channel, or add -all to look in all of them";
    }

    const small = wanted.toLowerCase();
    const isMask = /[*?]/.test(wanted);
    const fits = p => isMask ? applecat.matches(wanted.includes("!") || wanted.includes("@") ? wanted : `${wanted}!*`, addressOf(p).includes("!") ? addressOf(p) : `${p.nick}!*@*`)
      : [p.nick, addressOf(p), p.account, p.realName].some(t => t?.toLowerCase().includes(small));
    // Everyone once, with what any of the channels knows of them.
    const all = new Map();
    for (const channel of channels) {
      for (const person of channel.people) {
        const key = where.network.fold(person.nick);
        const known = all.get(key) ?? { person: {}, channels: [] };
        all.set(key, known);
        known.channels.push(channel.name);
        for (const part of ["nick", "user", "host", "account", "realName"]) {
          known.person[part] ||= person[part];
        }
      }
    }

    const found = [...all.values()].filter(({ person }) => fits(person));
    const unknown = [...all.values()].filter(({ person }) => !person.host && !fits(person)).length;

    const place = isEverywhere ? "in your channels" : "here";
    // The server only tells the host of some people until /who asks for all of them.
    const rest = unknown > 0 ? `. The host of ${count(unknown, "other person", "others")} isn't known. /who asks for them` : "";
    where.print(found.length === 0 ? `Nobody ${place} fits ${wanted}${rest}` : `${count(found.length, "person", "people")} ${place} fit${found.length === 1 ? "s" : ""} ${wanted}${rest}`);
    for (const { person, channels: their } of found) {
      const about = [person.host && addressOf(person).slice(person.nick.length + 1), person.account && `account ${person.account}`, person.realName, isEverywhere && `in ${their.join(", ")}`];
      where.print([person.nick, ...about.filter(a => a)].join(", "));
    }
  },
});

const clones = name => ({
  usage: "[-all]",
  about: "Lists the nicks here that share a host or an account, which can be one person who is here twice. -all looks in all your channels of this network",
  complete: words => words.length === 1 ? ["-all"] : [],
  run(text, where) {
    const isEverywhere = text.trim().toLowerCase() === "-all";
    if (text.trim() && !isEverywhere) {
      return `Usage: /${name} [-all]`;
    }

    const channels = (isEverywhere ? where.network.conversations : [where]).filter(c => c.kind === "channel");
    if (channels.length === 0) {
      return "Use this in a channel, or add -all to look in all of them";
    }

    // Everyone once, with what any of the channels knows of them.
    const all = new Map();
    for (const person of channels.flatMap(c => c.people)) {
      const known = all.get(where.network.fold(person.nick)) ?? {};
      for (const part of ["nick", "host", "account"]) {
        known[part] ||= person[part];
      }

      all.set(where.network.fold(person.nick), known);
    }

    const groups = new Map();
    for (const person of all.values()) {
      for (const [by, value] of [["account", person.account], ["host", person.host]]) {
        if (value) {
          const key = `${by} ${value.toLowerCase()}`;
          groups.set(key, { by, value: groups.get(key)?.value ?? value, nicks: [...groups.get(key)?.nicks ?? [], person.nick] });
        }
      }
    }

    // The same people by account and by host are told once.
    const told = new Set();
    const found = [...groups.values()].filter(g => g.nicks.length > 1).filter(g => {
      const key = [...g.nicks].sort().join(" ");
      return !told.has(key) && told.add(key);
    }).sort((a, b) => b.nicks.length - a.nicks.length);
    const unknown = [...all.values()].filter(p => !p.host).length;
    const rest = unknown > 0 ? `. The host of ${count(unknown, "person", "people")} isn't known. /who asks for them` : "";
    where.print(found.length === 0 ? `Nobody ${isEverywhere ? "in your channels" : "here"} shares a host or an account${rest}`
      : `${count(found.length, "host or account is", "hosts and accounts are")} shared${rest}`);
    for (const { by, value, nicks } of found) {
      where.print(`${nicks.join(", ")}: ${by} ${value}`);
    }
  },
});

applecat.command("clones", clones("clones"));
applecat.command("user_clones", clones("user_clones"));
