// Open pages of a wiki by their names, such as [[Main Page]], with /wiki
// @version 1.0.1
// @change 1.0.1 Opens pages such as Address book
// @change 1.0.1 Links that nobody has to hear aren't read out
// @change 1.0.0 The first version
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 11
// @group Look things up
// @apps gui cli
//
// It only makes links, and asks no site itself.

applecat.help(`
In channels about a wiki, people write [[Main Page]] and mean the page with that name. This makes the link of it. Each channel can have its own wiki, and the English Wikipedia is the one that all begin with.
No site is asked until you open a link.
See: urls, onthisday

## /wiki
- \`/wiki\`: opens the last page that someone named here, such as [[Main Page]]
- \`/wiki Guide dog\`: opens the page with this name
- \`/wiki -s Guide dog\`: says its link here
- \`/wiki address\`: shows which wiki is used here
- \`/wiki address https://wiki.example.org/wiki/\`: this buffer is about that wiki. The name of a page goes to the end, or where a $1 is

## address
It is for each buffer by itself.
- \`/set wiki.address https://de.wikipedia.org/wiki/\`: the open channel is about the German Wikipedia
- \`/set -clear wiki.address\`: back to the English one

## links
- \`/set wiki.links on\`: a line with the link comes after each message with a [[Page name]]. That line isn't spoken
`);

const usual = "https://en.wikipedia.org/wiki/";
const address = applecat.conversationSetting("address", { about: "The wiki that [[Page name]] is about here", default: usual });
const links = applecat.setting("links", { about: "Show a line with the link after a message with [[Page name]]", default: false });
const isAddress = text => /^https?:\/\/[^\s/]+\.[^\s/]+\/?\S*$/i.test(text);
const wikiOf = where => isAddress(address.get(where)) ? address.get(where) : usual;
const linkOf = (page, where) => {
  // [[Page|other text]] shows the other text, and a # is a part of the page.
  const [name, part] = page.split("|")[0].trim().split("#", 2);
  const made = [name, part].map(t => t === undefined ? undefined : encodeURIComponent(t.trim().replace(/\s+/g, "_")).replace(/%(2F|3A|2C)/gi, c => decodeURIComponent(c)));
  const wiki = wikiOf(where);
  const whole = wiki.includes("$1") ? wiki.replaceAll("$1", () => made[0]) : wiki + (/[/=]$/.test(wiki) ? "" : "/") + made[0];
  return made[1] ? `${whole}#${made[1]}` : whole;
};
const pagesIn = text => [...applecat.plain(text).matchAll(/\[\[([^[\]\n]{1,200})\]\]/g)].map(m => m[1]).filter(p => /[\p{L}\p{N}]/u.test(p.split("|")[0]));

applecat.on("line", ({ line, where }) => {
  if (links.value && line.sender) {
    pagesIn(line.text).slice(0, 3).forEach(page => where.print(`${page.split("|")[0].trim()}: ${linkOf(page, where)}`, { speak: false }));
  }
});

applecat.command("wiki", {
  about: "Opens a page of the wiki that this buffer is about, or the last one that was named here with [[ ]]. -s says its link here, and address chooses the wiki",
  forms: {
    "[-s] [PAGE]": ({ s: says, page }, where) => {
      if (!says && page?.toLowerCase() === "address") {
        where.print(wikiOf(where));
        return;
      }

      const typed = /^address\s+(\S+)$/i.exec(page ?? "")?.[1];
      if (!says && typed && isAddress(typed)) {
        address.set(where, typed);
        where.print(`Pages named in ${where.name} are of ${typed} now`);
        return;
      }

      const named = page?.replace(/^\[\[|\]\]$/g, "").trim() || [...where.lines(200)].reverse().flatMap(l => pagesIn(l.text).reverse())[0];
      if (!named) {
        return "Nobody named a page here lately, such as [[Main Page]]. Usage: /wiki Guide dog";
      }

      const link = linkOf(named, where);
      if (says) {
        return where.tell(link);
      }

      where.print(link);
      applecat.openLink(link);
    },
  },
});
