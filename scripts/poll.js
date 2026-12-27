// Hold a vote in a channel with /poll. People vote with !vote
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group For channels

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;
// Games and lists are kept for each channel of each network.
const placeOf = where => `${where.network.name}/${where.name}`.toLowerCase();
const polls = new Map();
const results = ({ choices, votes }) =>
  choices.map((choice, i) => `${choice}: ${count([...votes.values()].filter(v => v === i).length, "vote")}`).join(", ");

applecat.command("poll", {
  usage: "QUESTION | CHOICE | CHOICE..., results or end",
  about: "Starts a poll here, shows you the votes so far, or ends it and says the result",
  run(text, where) {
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
      } else {
        polls.delete(place);
        where.say(`Poll closed. ${poll.question} ${results(poll)}`);
      }

      return;
    }

    const [question, ...choices] = text.split("|").map(p => p.trim()).filter(p => p);
    if (choices.length < 2 || choices.length > 9) {
      return "Usage: /poll QUESTION | CHOICE | CHOICE, with 2 to 9 choices";
    }

    if (poll) {
      return "There is a poll here already. /poll end closes it";
    }

    polls.set(place, { question, choices, votes: new Map() });
    where.say(`Poll: ${question} Say !vote and a number: ${choices.map((c, i) => `${i + 1} ${c}`).join(", ")}.`);
  },
});

applecat.on("message", ({ where, sender, text, account, isOwn, isHistory }) => {
  const poll = !isHistory && where?.kind === "channel" && polls.get(placeOf(where));
  const vote = Number(/^!vote\s+([1-9])$/i.exec(applecat.plain(text).trim())?.[1]);

  // The last vote of each counts, whatever their nick is by then.
  if (poll && vote <= poll.choices.length) {
    poll.votes.set((isOwn ? "me" : account ? `account ${account}` : sender.host ? `${sender.user}@${sender.host}` : sender.name).toLowerCase(), vote - 1);
  }
});
