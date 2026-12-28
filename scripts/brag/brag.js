// Tell how many channels you are in and what you are there with /brag
// @version 1.0.2
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Counts nobody twice whose nick is written in two ways
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group For fun
// @apps gui cli

const { count } = applecat.phrases;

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
          under.add(`${channel.network.key}/${channel.network.fold(nick)}`);
        }
      }
    }

    const { ops, halfops, voices } = have;
    const networks = applecat.networks.filter(n => n.isConnected).length;
    return where.tell(`I am in ${count(channels.length, "channel")} while connected to ${count(networks, "network")}. `
      + (ops + halfops + voices === 0 ? "I have no power whatsoever."
        : `I have ${count(ops, "op")}, ${count(halfops, "halfop")} and ${count(voices, "voice")}, with power over ${count(under.size, "unique user")}.`));
  },
});
