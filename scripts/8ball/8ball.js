// Ask the magic 8-ball a question with /8ball
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Games
// @apps gui cli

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
