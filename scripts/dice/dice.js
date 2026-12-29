// Roll dice with /roll 2d6
// @version 1.1.0
// @change 1.1.0 /help script dice tells how to use it, with examples
// @change 1.0.1 An alias or other command that uses it stops when the message couldn't be sent
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Games for yourself
// @apps gui cli

applecat.help(`
Everyone here sees what each die shows, and the sum when there are several.
- \`/roll 2d6\`: rolls two dice with six sides
- \`/alias d20 /roll 1d20\`: makes /d20, for the die you use most
See: coin, choose, alias

## /roll
Everyone here sees it. You can roll up to 20 dice at once, with 2 to 1000 sides.
- \`/roll\`: rolls one die with six sides
- \`/roll 2d6\`: rolls two, and adds them up
- \`/roll d20\`: rolls one with 20 sides
`);

applecat.command("roll", {
  usage: "[DICE]",
  about: "Rolls dice, such as 2d6 for two with six sides, or one when you say nothing",
  run(text, where) {
    const [, many, sides] = /^(\d*)d(\d+)$/i.exec(text || "1d6") ?? [];
    const dice = Number(many || 1);
    if (!(dice >= 1 && dice <= 20 && sides >= 2 && sides <= 1000)) {
      return "Usage: /roll 2d6, with up to 20 dice of 2 to 1000 sides";
    }

    const rolled = Array.from({ length: dice }, () => 1 + Math.floor(Math.random() * sides));
    return where.tell(`/me rolls ${dice}d${sides}: ${rolled.join(" + ")}${dice > 1 ? ` = ${rolled.reduce((a, b) => a + b)}` : ""}`);
  },
});
