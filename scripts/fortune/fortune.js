// Open a fortune cookie with /fortune
// @version 1.1.0
// @change 1.1.0 /help script fortune tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group For fun
// @apps gui cli

applecat.help(`
There are 20 of them.
- \`/bind Ctrl+Shift+F8 /fortune\`: opens one with a key
See: 8ball, coin, bind

## /fortune
Everyone here reads it, with your nick.
- \`/fortune\`: says, for example, ann's fortune cookie says: Good things come to those who idle.
`);

const pick = list => list[Math.floor(Math.random() * list.length)];

const fortunes = [
  "A message you've been waiting for is already in your scrollback.",
  "Today is a good day to read the topic before asking.",
  "Your patience will be rewarded, probably within the hour.",
  "Someone in this channel is about to agree with you.",
  "The bug you're looking for is in the line you're sure is fine.",
  "A pleasant surprise awaits you after the next netsplit.",
  "Good things come to those who idle.",
  "You will soon learn something you'll explain to everyone.",
  "An old friend will join a channel you're in.",
  "Your next idea will be your best one this week.",
  "Take a break: the conversation will still be here when you're back.",
  "A kind word in a channel goes further than you think.",
  "Luck favors those who keep their logs.",
  "You will find what you lost in the last place you look.",
  "Laughter is coming your way, possibly in capitals.",
  "Someone is still grateful for something you said long ago.",
  "Fortune favors the curious: ask the question.",
  "You are about to make someone's day.",
  "Tomorrow brings a fresh topic and new faces.",
  "Your typing will be swift and your typos few.",
];

applecat.command("fortune", {
  about: "Opens a fortune cookie",
  run: (text, where) => where.tell(`${where.network.nick}'s fortune cookie says: ${pick(fortunes)}`),
});
