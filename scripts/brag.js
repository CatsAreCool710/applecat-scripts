// Tell how many channels you are in and what you are there with /brag
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For fun

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;

applecat.command("brag", {
  about: "Says how many channels you are in, and what you are there",
  run(text, where) {
    const channels = applecat.conversations.filter(c => c.kind === "channel" && c.person(c.network.nick));
    const have = { ops: 0, halfops: 0, voices: 0 };
    const under = new Set();
    for (const channel of channels) {
      const status = channel.person(channel.network.nick).status;
      if (!status) {
        continue;
      }

      have[/[~&@!]/.test(status) ? "ops" : status.includes("%") ? "halfops" : "voices"]++;
      for (const { nick } of channel.people) {
        if (!channel.network.same(nick, channel.network.nick)) {
          under.add(`${channel.network.name}/${nick.toLowerCase()}`);
        }
      }
    }

    const { ops, halfops, voices } = have;
    const networks = applecat.networks.filter(n => n.isConnected).length;
    where.tell(`I am in ${count(channels.length, "channel")} while connected to ${count(networks, "network")}. `
      + (ops + halfops + voices === 0 ? "I have no power whatsoever."
        : `I have ${count(ops, "op")}, ${count(halfops, "halfop")} and ${count(voices, "voice")}, with power over ${count(under.size, "unique user")}.`));
  },
});
