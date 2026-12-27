// Welcome everyone who joins a channel of yours, with /greet
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For channels

// Games and lists are kept for each channel of each network.
const placeOf = where => `${where.network.name}/${where.name}`.toLowerCase();
const greetings = store.get("greetings", {});
const greeted = new Map();
let last = 0;

applecat.command("greet", {
  usage: "[#CHANNEL MESSAGE, or #CHANNEL off]",
  about: "Sends a notice to everyone who joins a channel, with {nick} for their nick. Alone, it lists your greetings",
  run(text, where) {
    const network = where.network;
    if (!text) {
      const here = Object.entries(greetings).filter(([place]) => place.startsWith(`${network.name.toLowerCase()}/`));
      here.forEach(([place, message]) => where.print(`${place.slice(network.name.length + 1)}: ${message}`));
      return here.length > 0 || "There are no greetings on this network. Set one with /greet #channel Welcome, {nick}!";
    }

    const [, channel, message] = /^(\S+)\s*(.*)$/.exec(text);
    if (!network.isChannel(channel) || !message) {
      return "Usage: /greet #CHANNEL MESSAGE, or /greet #CHANNEL off";
    }

    const place = placeOf({ network, name: channel });
    if (message.toLowerCase() === "off") {
      delete greetings[place];
      where.print(`Nobody is greeted in ${channel} any more`);
    } else {
      greetings[place] = message;
      where.print(`Everyone who joins ${channel} gets this notice: ${message}`);
    }

    store.set("greetings", greetings);
  },
});

applecat.on("joined", ({ network, channel, user, isSelf, isHistory }) => {
  const place = placeOf({ network, name: channel });
  const who = `${place}/${user.nick.toLowerCase()}`;
  const now = Date.now();

  // Once in ten minutes for each, and never many at once, as when a netsplit ends.
  if (isSelf || isHistory || !greetings[place] || now - (greeted.get(who) ?? 0) < 600_000 || now - last < 3000) {
    return;
  }

  greeted.set(who, now);
  last = now;
  network.notice(user.nick, greetings[place].replaceAll("{nick}", user.nick));
});
