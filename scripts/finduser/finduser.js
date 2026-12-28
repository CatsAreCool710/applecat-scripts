// Find people by any part of their nick, host, account or real name, with /find_user
// @version 1.0.1
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For channels
// @needs 0.1.0, API 2
// @change 1.0.1 Says that it needs a newer AppleCat, in place of not loading in an older one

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
    const found = new Map();
    let unknown = 0;
    for (const channel of channels) {
      for (const person of channel.people) {
        const key = where.network.fold(person.nick);
        const known = found.get(key);
        if (known) {
          known.channels.push(channel.name);
        } else if (fits(person)) {
          found.set(key, { person, channels: [channel.name] });
        } else if (!person.host) {
          unknown++;
        }
      }
    }

    const place = isEverywhere ? "in your channels" : "here";
    // The server only tells the host of some people until /who asks for all of them.
    const rest = unknown > 0 ? `. The host of ${count(unknown, "other person", "others")} isn't known. /who asks for them` : "";
    where.print(found.size === 0 ? `Nobody ${place} fits ${wanted}${rest}` : `${count(found.size, "person", "people")} ${place} fit${found.size === 1 ? "s" : ""} ${wanted}${rest}`);
    for (const { person, channels: their } of found.values()) {
      const about = [person.host && addressOf(person).slice(person.nick.length + 1), person.account && `account ${person.account}`, person.realName, isEverywhere && `in ${their.join(", ")}`];
      where.print([person.nick, ...about.filter(a => a)].join(", "));
    }
  },
});
