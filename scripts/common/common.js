// See which channels you share with someone, with /common
// @version 1.1.0
// @change 1.1.0 /help script common tells how to use it, with examples
// @change 1.0.1 Its name for keys has an underscore: shared_channels
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Useful
// @apps gui cli

applecat.help(`
It only knows channels that you are in yourself.{desktop: It is also in the menu of a nick, as Channels you share.}
See: whois, names, finduser

## /common
It looks through the nick lists of your own channels on this network. The server isn't asked, and only you see the answer.
- \`/common ann\`: lists the channels where both of you are
- \`/common\`: does that for the person you are talking to, in a private chat
`);

const shared = (network, nick) => network.conversations.filter(c => c.kind === "channel" && c.person(nick)).map(c => c.name);
const tell = (network, nick) => {
  const channels = shared(network, nick);
  return channels.length === 0 ? `You share no channels with ${nick}`
    : `You share ${channels.length} channel${channels.length === 1 ? "" : "s"} with ${nick}: ${channels.join(", ")}`;
};

applecat.command("common", {
  usage: "[NICK]",
  about: "Lists the channels that you share with someone, or with whom you talk in this private chat",
  complete: (words, where) => words.length === 1 ? where.people.map(p => p.nick) : null,
  run(text, where) {
    const nick = text.split(/\s+/)[0] || (where.kind === "chat" ? where.name : "");
    if (!nick) {
      return "Usage: /common NICK";
    }

    if (where.network.same(nick, where.network.nick)) {
      return "That's you";
    }

    where.print(tell(where.network, nick));
  },
});
applecat.action("shared_channels", {
  title: "Channels you share",
  menu: "nick",
  isFor: ({ nick, conversation }) => Boolean(nick && conversation) && !conversation.network.same(nick, conversation.network.nick),
  run: ({ nick, conversation }) => conversation.print(tell(conversation.network, nick), { speak: true }),
});
