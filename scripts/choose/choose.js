// Let AppleCat choose for you with /choose pizza, curry or noodles
// @version 1.1.0
// @change 1.1.0 /help script choose tells how to use it, with examples
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games for yourself
// @apps gui cli

applecat.help(`
Each thing has the same chance.
- \`/alias dinner /choose pizza, curry or noodles\`: makes /dinner, which chooses one of them each time
See: coin, dice, 8ball, alias

## /choose
Put commas or the word or between the things. Everyone here reads what was chosen, but not what there was to choose from.
- \`/choose pizza, curry or noodles\`: says, for example, I choose: curry
- \`/choose go out or stay in\`: a thing can have several words
`);

const pick = list => list[Math.floor(Math.random() * list.length)];

applecat.command("choose", {
  usage: "ONE, TWO or THREE",
  about: "Chooses one of several things",
  run(text, where) {
    const choices = text.split(/,|\s+or\s+/i).map(c => c.trim().replace(/^or\s+/i, "")).filter(c => c);
    return choices.length > 1 ? where.tell(`I choose: ${pick(choices)}`) : "Usage: /choose pizza, curry or noodles";
  },
});
