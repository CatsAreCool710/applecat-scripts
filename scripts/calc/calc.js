// Work out sums with /calc 2 + 3 * 4
// @version 1.0.4
// @change 1.0.4 Says so when something is divided by zero, also inside brackets, instead of giving a wrong answer
// @change 1.0.4 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.3 Large numbers keep what is after the point, instead of becoming a wrong whole number
// @change 1.0.2 Says so when a number in between is too large to work with
// @change 1.0.1 Says so when a number in the sum is too large to work with
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
// @apps gui cli

// What can't be worked out, with what to say about it.
const wrong = said => Object.assign(new RangeError(said), { said });

// sum = product [+ product]..., product = value [* value]..., value = a number, (sum) or -value.
const work = text => {
  const parts = text.match(/\d+\.?\d*|\.\d+|[-+*/%()]/g) ?? [];
  if (parts.join("") !== text.replace(/\s+/g, "") || /[\d.]\s+[\d.]/.test(text)) {
    return NaN;
  }

  // Whole numbers past this one aren't exact any more, and an answer after them could be wrong.
  const checked = number => {
    if (Math.abs(number) > Number.MAX_SAFE_INTEGER) {
      throw wrong("That is too large to work out exactly");
    }

    return number;
  };
  let at = 0;
  const value = () => {
    const part = parts[at++];
    if (part === "-") {
      return -value();
    }

    if (part === "(") {
      const inside = sum();
      return parts[at++] === ")" ? inside : NaN;
    }

    return checked(Number(part));
  };
  const product = () => {
    let result = value();
    while (["*", "/", "%"].includes(parts[at])) {
      const sign = parts[at++], next = value();
      if (sign !== "*" && next === 0) {
        throw wrong("Nothing can be divided by zero");
      }

      result = checked(sign === "*" ? result * next : sign === "/" ? result / next : result % next);
    }

    return result;
  };
  const sum = () => {
    let result = product();
    while (parts[at] === "+" || parts[at] === "-") {
      result = checked(parts[at++] === "+" ? result + product() : result - product());
    }

    return result;
  };
  const answer = sum();
  return at === parts.length ? answer : NaN;
};

applecat.command("calc", {
  usage: "[-s] SUM",
  about: "Works out a sum with + - * / % and brackets, and shows it to you. With -s it says it here",
  run(text, where) {
    const [, says, asked] = /^(-s\s+)?([^]*)$/i.exec(text);
    let answer;
    try {
      answer = work(asked);
    } catch (mistake) {
      if (!(mistake instanceof RangeError)) {
        throw mistake;
      }

      return mistake.said ?? "That is too large to work out exactly";
    }

    if (!Number.isFinite(answer)) {
      return "Usage: /calc [-s] SUM, such as /calc (2 + 3) * 4";
    }

    // Without the last digits, 0.1 + 0.2 is 0.3. Whole numbers have none too many, and large ones
    // would lose what is after the point.
    const line = `${asked} = ${Number.isInteger(answer) || Math.abs(answer) >= 1e14 ? answer : Number(answer.toPrecision(15))}`;
    return says ? where.tell(line) : where.print(line);
  },
});
