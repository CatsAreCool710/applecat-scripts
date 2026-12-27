// Convert between units with /convert 5 miles km
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @group Useful
//
// It knows distances, weights and temperatures. Without a second unit it chooses the usual other one.

// How many meters or grams each one is, its other names, and what it becomes when nothing is said.
const units = [
  ["millimeters", 0.001, "mm millimeter millimetre millimetres", "inches"],
  ["centimeters", 0.01, "cm centimeter centimetre centimetres", "inches"],
  ["meters", 1, "m meter metre metres", "feet"],
  ["kilometers", 1000, "km kms kilometer kilometre kilometres", "miles"],
  ["inches", 0.0254, "in inch \"", "centimeters"],
  ["feet", 0.3048, "ft foot '", "meters"],
  ["yards", 0.9144, "yd yds yard", "meters"],
  ["miles", 1609.344, "mi mile", "kilometers"],
  ["nautical miles", 1852, "nmi nauticalmile nauticalmiles", "kilometers"],
  ["milligrams", 0.001, "mg milligram", "grams", true],
  ["grams", 1, "g gram gramme grammes", "ounces", true],
  ["kilograms", 1000, "kg kgs kilo kilos kilogram", "pounds", true],
  ["tonnes", 1_000_000, "t tonne", "pounds", true],
  ["ounces", 28.349523125, "oz ounce", "grams", true],
  ["pounds", 453.59237, "lb lbs pound", "kilograms", true],
  ["stone", 6350.29318, "st stones", "kilograms", true],
].map(([name, size, others, usual, isWeight]) => ({ name, size, others: [name.replace(" ", ""), ...others.split(" ")], usual, kind: isWeight ? "weight" : "distance" }));
units.push(
  { name: "degrees Celsius", others: ["c", "celsius", "centigrade"], usual: "degrees Fahrenheit", kind: "temperature", to: v => v + 273.15, from: v => v - 273.15, zero: -273.15 },
  { name: "degrees Fahrenheit", others: ["f", "fahrenheit"], usual: "degrees Celsius", kind: "temperature", to: v => (v + 459.67) / 1.8, from: v => v * 1.8 - 459.67, zero: -459.67 },
  { name: "kelvin", others: ["k", "kelvin", "kelvins"], usual: "degrees Celsius", kind: "temperature", to: v => v, from: v => v, zero: 0 },
);
const find = text => {
  const name = text.toLowerCase().replace(/^°|^degrees?\s*/, "").replace(/\s+/g, "").replace(/\.$/, "");
  return units.find(u => u.others.includes(name));
};

// Two decimals are enough, but something small keeps its first three digits.
const shown = value => {
  const number = value !== 0 && Math.abs(value) < 1 ? Number(value.toPrecision(3)) : Math.round(value * 100) / 100;
  return Math.abs(number) >= 1e15 || (number !== 0 && Math.abs(number) < 1e-6) ? null : String(number);
};
const one = { feet: "foot", inches: "inch", kelvin: "kelvin", stone: "stone", "degrees Celsius": "degree Celsius", "degrees Fahrenheit": "degree Fahrenheit" };
const named = (number, unit) => `${number} ${number === "1" ? one[unit.name] ?? unit.name.replace(/s$/, "") : unit.name}`;

const usage = "Usage: /convert 5 miles km, or /convert 72 f. It knows distances, weights and temperatures";
applecat.command("convert", {
  usage: "[-s] NUMBER UNIT [UNIT]",
  about: "Converts distances, weights and temperatures, and shows you the answer. With -s it says it here",
  run(text, where) {
    const [, says, number, rest] = /^(-s\s+)?([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+))\s*(\D.*)$/i.exec(text) ?? [];
    if (!number) {
      return usage;
    }

    // "miles to km", "miles in km" and "miles km". An "in" can be inches too.
    const words = rest.trim().split(/\s+/);
    let from, to;
    for (let at = words.length; at > 0 && !from; at--) {
      const left = find(words.slice(0, at).join(" "));
      const right = words.slice(at);
      const other = right.length > 1 && /^(?:to|in|into|as|=)$/i.test(right[0]) ? right.slice(1) : right;
      const unit = other.length > 0 ? find(other.join(" ")) : left && units.find(u => u.name === left.usual);
      if (left && unit) {
        [from, to] = [left, unit];
      }
    }

    if (!from) {
      return usage;
    }

    if (from.kind !== to.kind) {
      return `${from.name} can't become ${to.name}`;
    }

    const value = Number(number.replace(",", "."));
    if (from.kind === "temperature" ? value < from.zero : value < 0) {
      return from.kind === "temperature" ? "Nothing is that cold" : `A ${from.kind} can't be less than 0`;
    }

    const answer = shown(from.to ? to.from(from.to(value)) : value * from.size / to.size);
    if (answer === null) {
      return "That is too large or too small";
    }

    const line = `${named(String(value), from)} is ${named(answer, to)}`;
    if (says) {
      where.tell(line);
    } else {
      where.print(line);
    }
  },
});
