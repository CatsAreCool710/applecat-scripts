// Work out sums with /calc 2 + 3 * 4
// @version 1.0.1
// @change 1.0.1 Says so when a number in the sum is too large to work with
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful

// sum = product [+ product]..., product = value [* value]..., value = a number, (sum) or -value.
const work = text => {
  const parts = text.match(/\d+\.?\d*|\.\d+|[-+*/%()]/g) ?? [];
  if (parts.join("") !== text.replace(/\s+/g, "") || /[\d.]\s+[\d.]/.test(text)) {
    return NaN;
  }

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

    return Number(part);
  };
  const product = () => {
    let result = value();
    while (["*", "/", "%"].includes(parts[at])) {
      const sign = parts[at++], next = value();
      result = sign === "*" ? result * next : sign === "/" ? result / next : result % next;
    }

    return result;
  };
  const sum = () => {
    let result = product();
    while (parts[at] === "+" || parts[at] === "-") {
      result = parts[at++] === "+" ? result + product() : result - product();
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
    const answer = work(asked);
    if (!Number.isFinite(answer)) {
      return "Usage: /calc [-s] SUM, such as /calc (2 + 3) * 4";
    }

    if (Math.abs(answer) > Number.MAX_SAFE_INTEGER || (asked.match(/\d+\.?\d*/g) ?? []).some(n => Number(n) > Number.MAX_SAFE_INTEGER)) {
      return "That is too large to work out exactly";
    }

    // Without the last digits, 0.1 + 0.2 is 0.3. Whole numbers have none too many.
    const line = `${asked} = ${Number.isInteger(answer) ? answer : Number(answer.toPrecision(12))}`;
    says ? where.tell(line) : where.print(line);
  },
});
