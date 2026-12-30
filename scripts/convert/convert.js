// Convert between units with /convert 5 miles km
// @version 1.2.1
// @change 1.2.1 1,000 miles are a thousand miles
// @change 1.2.0 /help script convert tells how to use it, with examples
// @change 1.1.1 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.1.0 Converts volumes and speeds too, such as /convert 3 cups ml and /convert 60 mph
// @change 1.1.0 Takes two units that you typed before one that they could be together, as in 1 m m
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Look things up
// @apps gui cli
//
// It knows distances, weights, temperatures, volumes and speeds. Without a second unit it chooses the
// usual other one.

applecat.help(`
It knows units from mm to miles and nautical miles, from mg to tonnes and stone, from ml to gallons, and km/h, mph, m/s and knots, by their usual names and short forms. Temperatures are c, f and k.
See: calc

## /convert
Without a second unit you get the usual other one, such as kilometers for miles. Cups, pints and gallons are those of the US. The British ones are ukpint and ukgallon.
Use a point or a comma for decimals, as in 1.5 or 1,5. A comma before each group of three digits marks thousands, as in 1,000 or 1,000,000. Write 1,000.5 for a thousand and a half. A leading zero keeps 0,500 at one half.
- \`/convert 5 miles\`: shows it in kilometers
- \`/convert 72 f\`: shows it in degrees Celsius
- \`/convert 3 cups ml\`: shows it in the unit that you want
- \`/convert 6 feet to cm\`: a to between the units is fine too
- \`/convert -s 180 cm ft\`: says it here
`);

const usage = "Usage: /convert 5 miles km, or /convert 72 f. It knows distances, weights, temperatures, volumes and speeds";

// "miles to km", "miles in km" and "miles km". An "in" can be inches too.
const understand = text => {
  const words = text.trim().split(/\s+/);
  const pairs = [];
  for (let at = words.length - 1; at > 0; at--) {
    const right = words.slice(at);
    const from = applecat.unit(words.slice(0, at).join(" "));
    const to = applecat.unit((right.length > 1 && /^(?:to|in|into|as|=)$/i.test(right[0]) ? right.slice(1) : right).join(" "));
    if (from && to) {
      pairs.push([from, to]);
    }
  }

  // Two units that were typed come before one that is only written apart, as "m m" is no millimeter.
  const alone = applecat.unit(words.join(" "));
  return pairs.find(([from, to]) => from.kind === to.kind) ?? (alone ? [alone, applecat.unit(alone.usual)] : pairs[0] ?? []);
};

applecat.command("convert", {
  usage: "[-s] NUMBER UNIT [UNIT]",
  about: "Converts distances, weights, temperatures, volumes and speeds, and shows you the answer. With -s it says it here",
  run(text, where) {
    const [, says, number, rest] = /^(-s\s+)?([+-]?(?:[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?|[.,]\d+))\s*(\D.*)$/i.exec(text) ?? [];
    const [from, to] = number ? understand(rest) : [];
    if (!from) {
      return usage;
    }

    if (from.kind !== to.kind) {
      return `${from.name} can't become ${to.name}`;
    }

    const grouped = /^[+-]?[1-9]\d{0,2},\d{3}(?:,|\.|$)/.test(number);
    const value = Number(grouped ? number.replaceAll(",", "") : number.replace(",", "."));
    const answer = applecat.convert(value, from.name, to.name);
    if (answer === null || (value < 0 && from.kind !== "temperature")) {
      return from.kind === "temperature" ? "Nothing is that cold" : `A ${from.kind} can't be less than 0`;
    }

    if (Math.abs(answer) >= 1e15 || (answer !== 0 && Math.abs(answer) < 1e-6)) {
      return "That is too large or too small";
    }

    const line = `${value} ${value === 1 ? from.one : from.name} is ${to.say(answer)}`;
    return says ? where.tell(line) : where.print(line);
  },
});
