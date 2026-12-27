// The weather somewhere, in one line, with /weather
// @version 1.0.1
// @change 1.0.1 Takes what was pasted from several lines
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
//
// The place is sent to wttr.in, which answers.

const why = mistake => mistake?.message ?? String(mistake);

applecat.command("weather", {
  usage: "[-s] PLACE",
  about: "Shows you the weather in a town, or at an airport such as LHR. With -s it says it here",
  async run(text, where) {
    const [, says, place] = /^(-s\s+)?([^]*)$/i.exec(text);
    if (!place || place === "-s") {
      return "Usage: /weather [-s] PLACE";
    }

    try {
      const answer = await fetch(`https://wttr.in/${encodeURIComponent(place)}?format=3`);
      const line = applecat.plain(await answer.text()).trim();
      if (!answer.ok || !line || line.length > 200) {
        return `The weather couldn't be fetched: ${answer.ok ? "the site answered with something else" : `the site answered ${answer.status}`}`;
      }

      says ? where.tell(line) : where.print(line);
    } catch (mistake) {
      return `The weather couldn't be fetched: ${why(mistake)}`;
    }
  },
});
