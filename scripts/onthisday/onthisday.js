// Hear what happened on this day in history, with /on_this_day
// @version 1.0.1
// @change 1.0.1 Knows February 29 in every year
// @change 1.0.1 Asks for a day when you type only a time
// @change 1.0.0 The first version
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.1.0
// @group Look things up
// @apps gui cli
//
// It asks en.wikipedia.org only for the day, and only when you use its command.

applecat.help(`
What happened comes from the English Wikipedia, which is asked only for the day.
See: define, wiki

## /on_this_day
It tries to give you something different by remembering recent answers.
- \`/on_this_day\`: tells only you something that happened today in some year
- \`/on_this_day july 20\`: on another day. \`tomorrow\` works too
- \`/on_this_day -s\`: says it here
- \`/on_this_day -all\`: shows everything of the day in a window
- \`/on_this_day -births july 20\`: who was born then. \`-deaths\` tells who died
`);

const { when, fresh } = applecat.use("common_functions");
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const known = new Map();
const yearOf = year => year < 0 ? `${-year} BC` : String(year);
const textOf = ({ year, text }, kind) => `${yearOf(year)}: ${text}${kind === "births" ? " was born" : kind === "deaths" ? " died" : ""}`;
const get = async (kind, month, day) => {
  const place = `${kind}/${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
  if (!known.has(place)) {
    const answer = await fetch(`https://en.wikipedia.org/api/rest_v1/feed/onthisday/${place}`);
    if (!answer.ok) {
      throw new Error(`Wikipedia answered ${answer.status}`);
    }

    const all = (await answer.json())[kind] ?? [];
    known.set(place, all.filter(e => Number.isInteger(e.year) && typeof e.text === "string").map(e => ({ year: e.year, text: e.text.replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "") })).sort((a, b) => a.year - b.year));
  }

  return known.get(place);
};

applecat.command("on_this_day", {
  about: "Tells something that happened today in some year, or on another day. -s says it here, -all shows everything, and -births and -deaths tell of people",
  forms: {
    "[-s] [-all] [-births] [-deaths] [DAY]": async ({ s: says, all, births, deaths, day }, where) => {
      const found = day ? when(day, { onlyDay: true }) : { at: new Date(), rest: "" };
      if (!found || found.rest) {
        return "Usage: /on_this_day july 20";
      }

      if (births && deaths) {
        return "Choose either -births or -deaths";
      }

      const kind = births ? "births" : deaths ? "deaths" : "events";
      const [month, date] = [found.at.getMonth() + 1, found.at.getDate()];
      const name = `${months[month - 1]} ${date}`;
      let list;
      try {
        list = await get(kind, month, date);
      } catch (mistake) {
        return `The day couldn't be looked up: ${mistake?.message ?? mistake}`;
      }

      if (list.length === 0) {
        return `Wikipedia has nothing for ${name}`;
      }

      if (all) {
        return applecat.page(`On ${name}`, `# ${births ? "Born on" : deaths ? "Died on" : "What happened on"} ${name}\n\n${list.map(e => `- ${yearOf(e.year)}: ${e.text.replace(/([\\`*_[\]<>])/g, "\\$1")}`).join("\n")}\n\nFrom the English Wikipedia.\n`);
      }

      const line = `${name}, ${textOf(fresh(`${kind} ${month}/${date}`, list, { by: e => `${e.year} ${e.text.slice(0, 40)}` }), kind)}.`;
      return says ? await where.tell(line) : where.print(line);
    },
  },
});
