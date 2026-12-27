// Hear only the people you choose in a busy channel, with /follow
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @group Useful
//
// Messages of the others are shown, but not spoken. Mentions of you still are. It ends when you type
// /follow off, or when AppleCat closes, so that no channel stays silent because of something forgotten.

// The nicks for each channel of each network.
const followed = new Map();
const placeOf = where => `${where.network.name}/${where.name}`.toLowerCase();
const listed = nicks => nicks.length < 2 ? nicks.join("") : `${nicks.slice(0, -1).join(", ")} and ${nicks.at(-1)}`;

applecat.on("showing", e => {
  const nicks = e.where.kind === "channel" && !e.line.isMention && followed.get(placeOf(e.where));
  if (nicks && !nicks.some(n => e.where.network.same(n, e.line.sender))) {
    e.dontSpeak = true;
  }
});

applecat.on("nickChanged", ({ network, oldNick, newNick }) => {
  const start = `${network.name}/`.toLowerCase();
  for (const [place, nicks] of followed) {
    if (place.startsWith(start)) {
      followed.set(place, nicks.map(n => network.same(n, oldNick) ? newNick : n));
    }
  }
});

applecat.command("follow", {
  usage: "[NICK]... or off",
  about: "Speaks only what these people say in the open channel, and mentions of you. The same nick again stops following them. Alone, it says who is followed",
  complete: (ws, where) => [...where.people.map(p => p.nick), "off"],
  run(text, where) {
    if (where.kind !== "channel") {
      return "/follow works in a channel";
    }

    const place = placeOf(where);
    let nicks = followed.get(place) ?? [];
    if (!text) {
      return nicks.length > 0 ? void where.print(`Only ${listed(nicks)} and mentions of you are spoken in ${where.name}. /follow off ends that`)
        : "Everyone is spoken here. /follow NICK speaks only one person";
    }

    if (text.toLowerCase() === "off") {
      if (nicks.length === 0) {
        return "Nobody is followed here";
      }

      nicks = [];
    } else {
      for (const nick of text.split(/[\s,]+/).filter(n => n)) {
        nicks = nicks.some(n => where.network.same(n, nick)) ? nicks.filter(n => !where.network.same(n, nick)) : [...nicks, where.person(nick)?.nick ?? nick];
      }
    }

    if (nicks.length === 0) {
      followed.delete(place);
      where.print(`Everyone is spoken in ${where.name} again`);
      return;
    }

    followed.set(place, nicks);
    const missing = nicks.filter(n => !where.person(n));
    where.print(`Only ${listed(nicks)} and mentions of you are spoken in ${where.name} now${missing.length > 0 ? `. Not here at the moment: ${listed(missing)}` : ""}`);
  },
});
