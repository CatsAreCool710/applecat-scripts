// Let AppleCat choose for you with /choose pizza, curry or noodles
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Games
// @apps gui cli

const pick = list => list[Math.floor(Math.random() * list.length)];

applecat.command("choose", {
  usage: "ONE, TWO or THREE",
  about: "Chooses one of several things",
  run(text, where) {
    const choices = text.split(/,|\s+or\s+/i).map(c => c.trim().replace(/^or\s+/i, "")).filter(c => c);
    return choices.length > 1 ? where.tell(`I choose: ${pick(choices)}`) : "Usage: /choose pizza, curry or noodles";
  },
});
