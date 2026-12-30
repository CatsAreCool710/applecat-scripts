// Hold a vote in a channel with /poll. People vote with !vote
// @version 1.1.2
// @change 1.1.2 Someone who comes back under another nick has one vote, and people behind one bridge have one each
// @change 1.1.1 Counts only what people say, and no bots, actions or notices
// @change 1.1.0 /help script poll tells how to use it, with examples
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Counts only votes that everyone in the channel could read
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group Channel tools
// @apps gui cli

applecat.help(`
People vote by saying !vote and a number in the channel. You can vote too. Everyone has one vote, and can change it until the end.
A poll goes on until you end it, and is gone when you close AppleCat. Each channel can have one at a time.
- \`/poll Pizza or curry? | pizza | curry\`: asks the channel
- \`/poll end\`: ends it and tells the channel the result
See: rather

## /poll
People vote by saying !vote and a number in the channel, and you can too. It goes on until you end it.
- \`/poll Pizza or curry? | pizza | curry\`: asks the channel, with !vote 1 for pizza and !vote 2 for curry. There can be 2 to 9 choices
- \`/poll results\`: shows only you the votes so far
- \`/poll end\`: ends it and tells the channel the result
`);

const { count } = applecat.phrases;
// Games and lists are kept for each channel of each network.
const placeOf = where => where.key;
const polls = new Map();
const results = ({ choices, votes }) =>
  choices.map((choice, i) => `${choice}: ${count([...votes.values()].filter(v => v.choice === i).length, "vote")}`).join(", ");

applecat.command("poll", {
  usage: "QUESTION | CHOICE | CHOICE..., results or end",
  about: "Starts a poll here, shows you the votes so far, or ends it and says the result",
  async run(text, where) {
    if (where.kind !== "channel") {
      return "A poll is held in a channel";
    }

    const place = placeOf(where);
    const poll = polls.get(place);
    const word = text.toLowerCase();
    if (word === "results" || word === "end") {
      if (!poll) {
        return "There is no poll here";
      }

      if (word === "results") {
        where.print(`${poll.question} ${results(poll)}`);
        return;
      }

      // The votes stay until everyone was told, so that it can be ended again.
      const isTold = await where.say(`Poll closed. ${poll.question} ${results(poll)}`);
      if (isTold) {
        polls.delete(place);
      }

      return isTold;
    }

    const [question, ...choices] = text.split("|").map(p => p.trim()).filter(p => p);
    if (choices.length < 2 || choices.length > 9) {
      return "Usage: /poll QUESTION | CHOICE | CHOICE, with 2 to 9 choices";
    }

    if (poll) {
      return "There is a poll here already. /poll end closes it";
    }

    polls.set(place, { question, choices, network: where.network.key, votes: new Set() });
    const isSent = await where.say(`Poll: ${question} Say !vote and a number: ${choices.map((c, i) => `${i + 1} ${c}`).join(", ")}.`);
    if (!isSent) {
      polls.delete(place);
    }

    return isSent;
  },
});

applecat.on("nickChanged", ({ network, oldNick, newNick, isHistory }) => {
  if (isHistory) return;
  for (const poll of polls.values()) {
    if (poll.network !== network.key) continue;
    for (const one of poll.votes.values()) {
      if (!one.bridge && network.same(one.nick, oldNick)) one.nick = newNick;
    }
  }
});

applecat.on("message", ({ where, network, sender, text, account, isOwn, isTalk, relayedBy }) => {
  const poll = isTalk && polls.get(placeOf(where));
  const vote = Number(/^!vote\s+([1-9])$/i.exec(applecat.plain(text).trim())?.[1]);
  if (!poll || !vote || vote > poll.choices.length) return;

  const nick = isOwn ? network.nick : sender.name;
  const bridge = relayedBy ? network.fold(relayedBy) : null;
  const address = sender.host ? `${sender.user}@${sender.host}`.toLowerCase() : null;
  // A login can come between votes. A bridge can speak for several people at the same address.
  for (const one of poll.votes) {
    if (bridge !== one.bridge) continue;
    if (network.same(one.nick, nick) || (!bridge && (account && one.account ? network.same(one.account, account)
      : !account && !one.account && address && one.address === address))) {
      poll.votes.delete(one);
    }
  }

  poll.votes.add({ nick, account, address, bridge, choice: vote - 1 });
});
