// Welcome everyone who joins a channel of yours, with /greet
// @version 1.2.0
// @change 1.2.0 /greet drop deletes what was kept for a network that you don't have any more
// @change 1.2.0 Says when nobody was being greeted
// @change 1.1.0 /help script greet tells how to use it, with examples
// @change 1.0.4 A greeting from the first versions, kept by the name of its network, is never used by itself any more, since another network can have that name. /greet lists it as not used, and /greet take uses it on this network
// @change 1.0.4 /greet #CHANNEL off deletes only the greeting of this network, and what is listed as not used only when there is no other for that channel
// @change 1.0.4 Forgets whom it greeted after 10 minutes, instead of keeping everyone until AppleCat is closed
// @change 1.0.3 A greeting from an old version, kept by the name of its network, is never used on another network that gets that name later. /greet lists it as not used, and /greet #CHANNEL off deletes it
// @change 1.0.3 Tells that a channel gets one greeting in 3 seconds at most, and each person one in 10 minutes
// @change 1.0.2 Keeps networks apart by themselves and not by their names, and knows a channel however its name is written
// @change 1.0.1 Greets nobody who only comes back after a netsplit, and one channel no longer holds back another
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Channel tools
// @apps gui cli
//
// So that nobody can make you flood, a channel gets one greeting in 3 seconds at most, and each person
// one in 10 minutes. Those who come back after a netsplit aren't greeted.

applecat.help(`
When two people join at once, only the first is greeted. Those who come back after a netsplit aren't.
See: notice, topic

## /greet
Only the person who joins gets the notice, from you, while you are in the channel. A channel has one greeting, for the network where you typed it.
- \`/greet #cats Welcome, {nick}!\`: ann gets Welcome, ann! when they join #cats. The same again with another text changes it
- \`/greet #cats off\`: ends that
- \`/greet\`: lists your greetings on this network, and those that aren't used
- \`/greet drop Work\`: asks before deleting the unused greetings kept under that name
- \`/greet take Work\`: uses greetings here that the first versions of greet kept for a network called Work. Only those that are listed as not used need this
`);

const { count, join } = applecat.phrases;

// By the network itself, whatever it is called, and with names as its server compares them.
const placeOf = (network, channel) => `${network.key}/${network.fold(channel)}`;
let greetings = store.get("greetings", {});
const isKnown = place => applecat.networks.some(n => place.startsWith(`${n.key}/`));

// Until 1.0.1 it was by the name of the network. Another one can have that name now, so only the user can tell
// whether it is the same. Until then those are kept and shown, and not used, as those of networks that are gone.
const unused = () => Object.entries(greetings).filter(([place]) => !isKnown(place)).map(([place, message]) => {
  // A name can have a / in it too.
  const at = Math.max(place.indexOf("/"), place.search(/\/[#&+!]/));
  const name = place.slice(0, at);
  return { place, message, channel: place.slice(at + 1), name: /^[0-9a-f]{32}$/.test(name) ? null : name };
});
const upgrade = () => {
  const known = Object.entries(greetings).filter(([place]) => isKnown(place));
  greetings = { ...applecat.rekey(Object.fromEntries(known)), ...Object.fromEntries(unused().map(u => [u.place, u.message])) };
};
upgrade();
applecat.on("ready", upgrade);
const greeted = new Map();
const last = new Map();

applecat.command("greet", {
  usage: "[#CHANNEL MESSAGE, #CHANNEL off, take NETWORK or drop NETWORK]",
  about: "Sends a notice to people who join a channel, with {nick} for their nick. A channel gets one in 3 seconds at most, and each person one in 10 minutes. Alone, it lists your greetings. take uses those here that the first versions kept for a network of that name",
  async run(text, where) {
    const network = where.network;
    if (!text) {
      const here = Object.entries(greetings).filter(([place]) => place.startsWith(`${network.key}/`));
      here.forEach(([place, message]) => where.print(`${place.slice(network.key.length + 1)}: ${message}`));
      const others = unused();
      others.forEach(u => where.print(`Not used: ${u.channel} on ${u.name === null ? "a network that isn't here any more" : `a network called ${u.name}`}: ${u.message}`));
      new Set(others.map(u => u.name).filter(name => name !== null)).forEach(name => where.print(`Is ${name} this network? Then type /greet take ${name}. To delete the old greetings, type /greet drop ${name}`));
      return here.length > 0 || others.length > 0 || "There are no greetings on this network. Set one with /greet #channel Welcome, {nick}!";
    }

    const [, drop] = /^drop(?:\s+(.+))?$/i.exec(text) ?? [];
    if (text.toLowerCase() === "drop") return "Usage: /greet drop NETWORK";
    if (drop) {
      const old = () => unused().filter(u => u.name?.toLowerCase() === drop.toLowerCase());
      const found = old();
      if (!found.length) return `No greetings are kept for a network called ${drop}`;
      const amount = count(found.length, "greeting");
      if (!await applecat.confirm("Delete old greetings", `Delete ${amount} kept for a network called ${drop}? This can't be undone.`, "Delete")) {
        where.print("No greetings deleted");
        return;
      }

      if (JSON.stringify(old()) !== JSON.stringify(found)) return "The greetings changed. Nothing was deleted";
      found.forEach(u => delete greetings[u.place]);
      store.set("greetings", greetings);
      where.print(`Deleted ${amount} kept for a network called ${drop}`);
      return;
    }

    const [isTaking, asked] = /^take(?:\s+(.+))?$/i.exec(text) ?? [];
    if (isTaking) {
      const name = asked ?? network.name;
      const its = unused().filter(u => u.name?.toLowerCase() === name.toLowerCase());
      // One that was set here since is what the user wants now.
      const taken = [];
      const left = [];
      const inUse = new Set(Object.keys(greetings));
      for (const old of its) {
        const place = placeOf(network, old.channel);
        (inUse.has(place) ? left : taken).push(old);
        inUse.add(place);
      }

      const reason = `${join(left.map(u => u.channel))} ${left.length === 1 ? "has a greeting" : "have greetings"} on this network already`;
      if (taken.length === 0) {
        return its.length === 0 ? `No greetings are kept for a network called ${name}` : reason;
      }

      for (const { place, channel, message } of taken) {
        delete greetings[place];
        greetings[placeOf(network, channel)] = message;
      }

      store.set("greetings", greetings);
      where.print(`Those who join ${join(taken.map(u => u.channel))} on this network are greeted now`);
      if (left.length) where.print(reason);
      return;
    }

    const [, channel, message] = /^(\S+)\s*([^]*)$/.exec(text);
    if (!network.isChannel(channel) || !message) {
      return "Usage: /greet #CHANNEL MESSAGE, or /greet #CHANNEL off";
    }

    const place = placeOf(network, channel);
    if (message.toLowerCase() === "off") {
      const gone = greetings[place] ? [] : unused().filter(u => network.same(u.channel, channel));
      if (!greetings[place] && gone.length === 0) {
        where.print(`Nobody was greeted in ${channel}`);
        return;
      }

      delete greetings[place];
      gone.forEach(u => delete greetings[u.place]);
      where.print(gone.length === 0 ? `Nobody is greeted in ${channel} any more`
        : `${channel} has no greeting on this network, so ${count(gone.length, "greeting")} listed as not used ${gone.length === 1 ? "was" : "were"} deleted`);
    } else {
      greetings[place] = message;
      where.print(`Those who join ${channel} get this notice: ${message}`);
    }

    store.set("greetings", greetings);
  },
});

applecat.on("joined", ({ network, channel, user, isSelf, isHistory, isNetjoin }) => {
  const place = placeOf(network, channel);
  const who = `${place}/${network.fold(user.nick)}`;
  const now = Date.now();

  // Once in ten minutes for each, and never many at once. After a netsplit they only come back.
  if (isSelf || isHistory || isNetjoin || !greetings[place] || now - (greeted.get(who) ?? 0) < 600_000 || now - (last.get(place) ?? 0) < 3000) {
    return;
  }

  // The oldest are first.
  for (const [old, at] of greeted) {
    if (now - at < 600_000) {
      break;
    }

    greeted.delete(old);
  }

  greeted.set(who, now);
  last.set(place, now);
  network.notice(user.nick, greetings[place].replaceAll("{nick}", user.nick));
});
