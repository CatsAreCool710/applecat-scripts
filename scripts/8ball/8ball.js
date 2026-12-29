// Ask the magic 8-ball a question with /8ball
// @version 1.1.0
// @change 1.1.0 /help script 8ball tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games for yourself
// @apps gui cli

applecat.help(`
10 of its 20 answers mean yes, 5 mean no, and 5 are undecided.
- \`/alias ask /8ball $*\`: makes /ask, which does the same
See: choose, coin, fortune, alias

## /8ball
Everyone here reads your question and the answer.
- \`/8ball Will it rain?\`: says, for example, Will it rain? 8-ball says: Ask again later.
`);

const pick = list => list[Math.floor(Math.random() * list.length)];

const answers = [
  "It is certain.", "It is decidedly so.", "Without a doubt.", "Yes, definitely.", "You may rely on it.",
  "As I see it, yes.", "Most likely.", "Outlook good.", "Yes.", "Signs point to yes.",
  "Reply hazy, try again.", "Ask again later.", "Better not tell you now.", "Cannot predict now.", "Concentrate and ask again.",
  "Don't count on it.", "My reply is no.", "My sources say no.", "Outlook not so good.", "Very doubtful.",
];

applecat.command("8ball", {
  usage: "QUESTION",
  about: "Asks the magic 8-ball",
  run: (question, where) => question ? where.tell(`${question} 8-ball says: ${pick(answers)}`) : "Usage: /8ball QUESTION",
});
