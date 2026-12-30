// Make a long link short with /shorten, at is.gd
// @version 1.0.1
// @change 1.0.1 Takes the last link, with the brackets that belong to it
// @change 1.0.0 The first version
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @uses common_functions 1.0.0
// @group Writing and sending
// @apps gui cli
//
// The link is sent to is.gd, a website, which keeps it. Anyone can open a short link, and may guess one.

applecat.help(`
The link goes to is.gd, a website, which makes a short one of it that stays. Don't use it for a private link, such as one with a password or key in it.
Whoever gets a short link can't see where it leads. \`https://is.gd/abc-\`, with a - at the end, shows that first.
See: urls

## /shorten
- \`/shorten https://example.org/a/very/long/link\`: shows only you the short link
- \`/shorten -s https://example.org/a/very/long/link\`: says it here
- \`/shorten\`: takes the last link that was said here
`);

const { linkOf } = applecat.use("common_functions");
const why = mistake => mistake?.message ?? String(mistake);
const wholeLink = text => {
  let round = 0;
  let square = 0;
  for (const letter of text) {
    if (letter === "(") round++;
    if (letter === ")") round--;
    if (letter === "[") square++;
    if (letter === "]") square--;
  }

  let end = text.length;
  while (end > 0) {
    const last = text[end - 1];
    if (last === ")" && round < 0) {
      round++;
    } else if (last === "]" && square < 0) {
      square++;
    } else if (!".,;:!?".includes(last)) {
      break;
    }

    end--;
  }

  return text.slice(0, end);
};

const lastLink = where => {
  for (const line of [...where.lines(100)].reverse()) {
    const links = applecat.plain(line.text).matchAll(/https?:\/\/[^\s<>"]+/gi);
    for (const [text] of [...links].reverse()) {
      const found = wholeLink(text);
      if (!linkOf(found, "is.gd")) {
        return found;
      }
    }
  }

  return "";
};
// Words that a link has when it lets someone in.
const isPrivate = link => /[?&#;](?:[^=&]*[-_])?(?:key|token|secret|password|passwd|pwd|auth|signature|sig|session|code)=/i.test(link.href);

applecat.command("shorten", {
  about: "Makes a short link of a long one at is.gd, or of the last link that was said here. With -s it says it here",
  words: { LINK: { one: true } },
  forms: {
    "[-s] [LINK]": async ({ s: says, link }, where) => {
      const typed = link ?? lastLink(where);
      if (!typed) {
        return "Nobody said a link here lately. Usage: /shorten https://example.org/a/long/link";
      }

      const long = linkOf(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`);
      if (!long || !long.hostname.includes(".")) {
        return `${typed} isn't the link of a website`;
      }

      if (isPrivate(long) && !await applecat.confirm("Shorten this link?", "It seems to have a key or password in it. is.gd would keep the link, and anyone who has the short one can open it.")) {
        return "The link wasn't sent anywhere";
      }

      try {
        const answer = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(long.href)}`);
        const text = (await answer.text()).trim();
        const short = linkOf(text, "is.gd");
        if (!answer.ok || !short) {
          return `is.gd couldn't make a short link: ${text.replace(/^Error:\s*/i, "").replace(/\s+/g, " ").slice(0, 200) || `it answered ${answer.status}`}`;
        }

        return says ? await where.tell(short.href) : where.print(short.href);
      } catch (mistake) {
        return `is.gd couldn't be asked: ${why(mistake)}`;
      }
    },
  },
});
