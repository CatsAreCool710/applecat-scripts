// Hear only the people you choose in a busy channel, with /follow
// @version 1.1.1
// @change 1.1.1 What the history sends again doesn't change whom you follow
// @change 1.1.1 Explains options in the wrong place and missing words
// @change 1.1.0 /help script follow tells how to use it, with examples
// @change 1.0.1 Keeps networks apart by themselves and not by their names
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group People
// @apps gui cli
//
// Messages of the others are shown, but not spoken. Mentions of you still are. It ends when you type
// /follow off, or when AppleCat closes, so that no channel stays silent because of something forgotten.

applecat.help(`
It changes only what is spoken for you, and nobody is told. Someone who changes nick is still followed.
See: speech, speechignore, hilight, ftts

## /follow
What the others say is still shown. It is for each channel by itself, and lasts until /follow off or until AppleCat closes.
- \`/follow ann\`: speaks only ann here, and mentions of you
- \`/follow bob\`: adds bob. The same once more leaves bob out again
- \`/follow\`: says who is followed here
- \`/follow off\`: speaks everyone again
`);

// The nicks for each channel of each network.
const followed = new Map();
const placeOf = where => where.key;
const listed = applecat.phrases.join;

applecat.on("showing", e => {
  const nicks = e.where.kind === "channel" && !e.line.isMention && followed.get(placeOf(e.where));
  if (nicks && !nicks.some(n => e.where.network.same(n, e.line.sender))) {
    e.dontSpeak = true;
  }
});

applecat.on("nickChanged", ({ network, oldNick, newNick, isHistory }) => {
  if (isHistory) return;
  const start = `${network.key}/`;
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
      const asked = text.split(/[\s,]+/).filter(n => n);
      if (!asked.length || asked.some(n => n.startsWith("-"))) {
        return "Usage: /follow NICK, or /follow off";
      }

      for (const nick of asked) {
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
