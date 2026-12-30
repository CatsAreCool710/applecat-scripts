// Show someone how to look something up, with /let_me and a link that does it for them
// @version 1.0.1
// @change 1.0.1 Explains options in the wrong place and missing words
// @change 1.0.0 The first version
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group Fun
// @apps gui cli
//
// It only makes the link, and asks no site itself.

applecat.help(`
For questions that a search would have answered. AppleCat only writes the link, and asks no site.
See: define

## /let_me
Whoever opens the link of letmegooglethat.com sees how the words are typed into a search, and then the answers.
- \`/let_me how to boil an egg\`: says the link here
- \`/let_me -to ann how to boil an egg\`: says it to ann, with her nick before it
- \`/let_me -plain how to boil an egg\`: says the link of an ordinary search, without the joke
`);

applecat.command("let_me", {
  about: "Says a link here that shows someone how to look something up. -to is for whom, and -plain makes the link of an ordinary search",
  words: { NICK: { one: true } },
  forms: {
    "[-to NICK] [-plain] WORDS": ({ nick, plain, words }, where) => {
      if (nick?.startsWith("-") || words.startsWith("-")) {
        return "Usage: /let_me [-to NICK] [-plain] WORDS";
      }

      const asked = encodeURIComponent(words.replace(/\s+/g, " ")).replace(/%20/g, "+");
      const link = plain ? `https://duckduckgo.com/?q=${asked}` : `https://letmegooglethat.com/?q=${asked}`;
      return where.tell(`${nick ? `${nick}: ` : ""}${link}`);
    },
  },
});
