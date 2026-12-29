// The weather somewhere, in one line, with /weather
// @version 1.1.0
// @change 1.1.0 /help script weather tells how to use it, with examples
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.2 Only says what the site answers when it is one ordinary line
// @change 1.0.1 Takes what was pasted from several lines
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Look things up
// @apps gui cli
//
// The place is sent to wttr.in, which answers.

applecat.help(`
The place is sent to the website wttr.in, which answers.
- \`/weather Paris\`: shows you the weather in Paris

## /weather
The place is sent to the website wttr.in, which answers.
- \`/weather Paris\`: shows you the weather in Paris
- \`/weather LHR\`: at an airport, by its code
- \`/weather -s Paris\`: says it here, for everyone
`);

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
      // It is said to others, so it has to be one line, and no action.
      if (!answer.ok || !line || line.length > 200 || /^\/|[\r\n]/.test(line)) {
        return `The weather couldn't be fetched: ${answer.ok ? "the site answered with something else" : `the site answered ${answer.status}`}`;
      }

      return says ? await where.tell(line) : where.print(line);
    } catch (mistake) {
      return `The weather couldn't be fetched: ${why(mistake)}`;
    }
  },
});
