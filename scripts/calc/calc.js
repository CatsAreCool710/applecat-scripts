// Work out sums with /calc 2 + 3 * 4
// @version 1.1.1
// @change 1.1.1 Sums with decimals have the right digits
// @change 1.1.1 An unfinished remainder shows how to type it
// @change 1.1.0 /help script calc tells how to use it, with examples
// @change 1.0.5 The remainder with % is exact for numbers with a point too, so 0.3 % 0.1 is 0
// @change 1.0.4 Says so when something is divided by zero, also inside brackets, instead of giving a wrong answer
// @change 1.0.4 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.3 Large numbers keep what is after the point, instead of becoming a wrong whole number
// @change 1.0.2 Says so when a number in between is too large to work with
// @change 1.0.1 Says so when a number in the sum is too large to work with
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Look things up
// @apps gui cli

applecat.help(`
When a number is too large to be exact, it says so instead of giving a wrong answer.
- \`/alias sum /calc -s $*\`: makes /sum, which always says it here
See: convert, alias

## /calc
Write numbers with a point, as in 19.99, and without anything between the thousands.
- \`/calc (2 + 3) * 4\`: shows you that it is 20
- \`/calc -s 19.99 * 3\`: says it here, with the answer
- \`/calc 17 % 5\`: what is left after dividing 17 by 5, which is 2
`);

// What can't be worked out, with what to say about it.
const wrong = said => Object.assign(new RangeError(said), { said });

// Keep the digits together until the answer has its point. Otherwise 50 - 49.99 can be a little less than 0.01.
const decimal = number => {
  // A division can leave 2.9999999999999996 for 0.3 / 0.1.
  const near = Number(number.toPrecision(15));
  const isNear = !Number.isInteger(number) && Math.abs(number) < 1e14 && Math.abs(number - near) <= Math.abs(number) * 2 * Number.EPSILON;
  const [, sign, whole, part = "", power = 0] = /^(-?)(\d+)(?:\.(\d+))?(?:e(.+))?$/.exec(String(isNear ? near : number));
  return { digits: BigInt(sign + whole + part), places: part.length - Number(power) };
};

const calculate = (one, sign, other) => {
  if (!Number.isFinite(one) || !Number.isFinite(other) || (sign === "%" && other === 0)) {
    return NaN;
  }

  const a = decimal(one), b = decimal(other);
  if (sign === "*") {
    return Number(`${a.digits * b.digits}e${-a.places - b.places}`);
  }

  // Put both points in the same place for a sum, a difference or a remainder.
  const places = Math.max(a.places, b.places);
  const [left, right] = [a, b].map(n => n.digits * 10n ** BigInt(places - n.places));
  const answer = sign === "+" ? left + right : sign === "-" ? left - right : left % right;
  return Number(`${answer}e${-places}`);
};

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

      result = checked(sign === "/" ? result / next : calculate(result, sign, next));
    }

    return result;
  };
  const sum = () => {
    let result = product();
    while (parts[at] === "+" || parts[at] === "-") {
      result = checked(calculate(result, parts[at++], product()));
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

    // A division can leave extra digits. Large numbers would lose what is after the point.
    const line = `${asked} = ${Number.isInteger(answer) || Math.abs(answer) >= 1e14 ? answer : Number(answer.toPrecision(15))}`;
    return says ? where.tell(line) : where.print(line);
  },
});
