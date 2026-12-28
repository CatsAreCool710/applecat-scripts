// Hold a vote in a channel with /poll. People vote with !vote
// @version 1.0.2
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Counts only votes that everyone in the channel could read
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group For channels
// @apps gui cli

const { count } = applecat.phrases;
// Games and lists are kept for each channel of each network.
const placeOf = where => where.key;
const polls = new Map();
const results = ({ choices, votes }) =>
  choices.map((choice, i) => `${choice}: ${count([...votes.values()].filter(v => v === i).length, "vote")}`).join(", ");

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

    polls.set(place, { question, choices, votes: new Map() });
    const isSent = await where.say(`Poll: ${question} Say !vote and a number: ${choices.map((c, i) => `${i + 1} ${c}`).join(", ")}.`);
    if (!isSent) {
      polls.delete(place);
    }

    return isSent;
  },
});

applecat.on("message", ({ where, sender, text, account, isOwn, isHistory, isPublic }) => {
  const poll = !isHistory && isPublic && polls.get(placeOf(where));
  const vote = Number(/^!vote\s+([1-9])$/i.exec(applecat.plain(text).trim())?.[1]);

  // The last vote of each counts, whatever their nick is by then.
  if (poll && vote <= poll.choices.length) {
    poll.votes.set((isOwn ? "me" : account ? `account ${account}` : sender.host ? `${sender.user}@${sender.host}` : sender.name).toLowerCase(), vote - 1);
  }
});
