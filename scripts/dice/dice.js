// Roll dice with /roll 2d6
// @version 1.0.1
// @change 1.0.1 An alias or other command that uses it stops when the message couldn't be sent
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Games
// @apps gui cli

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
