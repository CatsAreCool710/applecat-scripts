// Welcome everyone who joins a channel of yours, with /greet
// @version 1.0.3
// @change 1.0.3 A greeting from an old version, kept by the name of its network, is never used on another network that gets that name later. /greet lists it as not used, and /greet #CHANNEL off deletes it
// @change 1.0.3 Tells that a channel gets one greeting in 3 seconds at most, and each person one in 10 minutes
// @change 1.0.2 Keeps networks apart by themselves and not by their names, and knows a channel however its name is written
// @change 1.0.1 Greets nobody who only comes back after a netsplit, and one channel no longer holds back another
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group For channels
// @apps gui cli
//
// So that nobody can make you flood, a channel gets one greeting in 3 seconds at most, and each person
// one in 10 minutes. Those who come back after a netsplit aren't greeted.

// By the network itself, whatever it is called, and with names as its server compares them.
const placeOf = (network, channel) => `${network.key}/${network.fold(channel)}`;
let greetings = store.get("greetings", {});
const isKnown = place => applecat.networks.some(n => place.startsWith(`${n.key}/`));

// Until 1.0.1 it was by the name of the network. That is looked at only once, since another network can get
// the same name later. What belongs to none that is here is kept and shown, and not used.
if (store.get("form", 1) < 2) {
  greetings = Object.fromEntries(Object.entries(greetings).map(([place, message]) => {
    const its = isKnown(place) ? [] : applecat.networks.filter(n => place.toLowerCase().startsWith(`${n.name.toLowerCase()}/`));
    return [its.length === 1 ? `${its[0].key}/${place.slice(its[0].name.length + 1)}` : place, message];
  }));
  store.set("greetings", greetings);
  store.set("form", 2);
}

const unused = () => Object.entries(greetings).filter(([place]) => !isKnown(place)).map(([place, message]) => {
  const at = place.indexOf("/");
  const name = place.slice(0, at);
  return { place, message, channel: place.slice(at + 1), from: /^[0-9a-f]{32}$/.test(name) ? "a network that isn't here any more" : `a network called ${name}` };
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
  usage: "[#CHANNEL MESSAGE, or #CHANNEL off]",
  about: "Sends a notice to people who join a channel, with {nick} for their nick. A channel gets one in 3 seconds at most, and each person one in 10 minutes. Alone, it lists your greetings",
  run(text, where) {
    const network = where.network;
    if (!text) {
      const here = Object.entries(greetings).filter(([place]) => place.startsWith(`${network.key}/`));
      here.forEach(([place, message]) => where.print(`${place.slice(network.key.length + 1)}: ${message}`));
      const others = unused();
      others.forEach(u => where.print(`Not used: ${u.channel} on ${u.from}: ${u.message}`));
      return here.length > 0 || others.length > 0 || "There are no greetings on this network. Set one with /greet #channel Welcome, {nick}!";
    }

    const [, channel, message] = /^(\S+)\s*([^]*)$/.exec(text);
    if (!network.isChannel(channel) || !message) {
      return "Usage: /greet #CHANNEL MESSAGE, or /greet #CHANNEL off";
    }

    const place = placeOf(network, channel);
    if (message.toLowerCase() === "off") {
      delete greetings[place];
      unused().filter(u => network.same(u.channel, channel)).forEach(u => delete greetings[u.place]);
      where.print(`Nobody is greeted in ${channel} any more`);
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

  greeted.set(who, now);
  last.set(place, now);
  network.notice(user.nick, greetings[place].replaceAll("{nick}", user.nick));
});
