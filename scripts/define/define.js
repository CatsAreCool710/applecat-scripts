// Look up what an English word means with /define
// @version 1.1.1
// @change 1.1.1 Explains when the site sends something else than an answer
// @change 1.1.0 /help script define tells how to use it, with examples
// @change 1.0.2 An alias or other command that uses it stops when the message couldn't be sent
// @change 1.0.1 Takes what was pasted from several lines
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Look things up
// @apps gui cli
//
// The word is sent to dictionaryapi.dev, which answers.

applecat.help(`
It sends nothing until you use its command.
- \`/alias meaning /define -s $*\`: makes /meaning, which always says the meaning here
See: translate, alias

## /define
The word is sent to dictionaryapi.dev, a website. You get the first meaning that it has.
- \`/define serendipity\`: shows only you what it means
- \`/define -s serendipity\`: says it here
`);

const why = mistake => mistake?.message ?? String(mistake);

applecat.command("define", {
  usage: "[-s] WORD",
  about: "Looks up an English word and shows you what it means. With -s it says it here",
  async run(text, where) {
    const [, says, word] = /^(-s\s+)?([^]*)$/i.exec(text);
    if (!/^[a-z][a-z' -]{0,40}$/i.test(word)) {
      return "Usage: /define [-s] WORD";
    }

    try {
      const answer = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`);
      if (answer.status === 404) {
        return `No meaning found for ${word}`;
      }

      if (!answer.ok) {
        return `The meaning couldn't be fetched: the site answered ${answer.status}`;
      }

      const { partOfSpeech, definitions } = (await answer.json().catch(() => null))?.[0]?.meanings?.[0] ?? {};
      if (typeof definitions?.[0]?.definition !== "string" || !definitions[0].definition.trim() || (partOfSpeech && typeof partOfSpeech !== "string")) {
        return "The site sent something else instead of a meaning";
      }

      const line = `${word}${partOfSpeech ? `, ${partOfSpeech}` : ""}: ${definitions[0].definition}`.replace(/\s+/g, " ");
      return says ? await where.tell(line) : where.print(line);
    } catch (mistake) {
      return `The meaning couldn't be fetched: ${why(mistake)}`;
    }
  },
});
