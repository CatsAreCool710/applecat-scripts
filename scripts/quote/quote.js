// Keep the best lines of a channel, and bring them back with /quotes
// @version 1.2.0
// @change 1.2.0 /quotes drop deletes what was kept for a network that you don't have any more
// @change 1.2.0 Explains options in the wrong place and missing words
// @change 1.1.0 /help script quote tells how to use it, with examples
// @change 1.0.3 Quotes from the first versions, kept by the name of their network, are never said by themselves any more, since another network can have that name. /quotes tells of them, /quotes find shows them to you, and /quotes take makes them quotes of this network
// @change 1.0.2 Keeps networks apart by themselves and not by their names
// @change 1.0.1 Keeps a quote that was pasted from several lines
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Notes and reminders
// @apps gui cli

applecat.help(`
Each channel and private chat has quotes of its own, kept on this computer only. Others only see a quote when you have it said. What you add, find and delete is only shown to you.
- \`/quotes add <ann> cats are liquid\`: keeps a quote
- \`/quotes\`: says one of them, chosen at random
See: bookmark

## /quotes
Each channel and private chat has quotes of its own. What you add, find and delete is only shown to you.
- \`/quotes\`: says one of them, chosen at random
- \`/quotes 3\`: says the third
- \`/quotes add <ann> cats are liquid\`: keeps one
- \`/quotes find liquid\`: shows you those with that word, and their numbers. Without a word, it shows all of them
- \`/quotes delete 3\`: deletes the third. Those after it move up by one
- \`/quotes drop Work\`: asks before deleting the old quotes kept under that name in all buffers
- \`/quotes take Work\`: takes over what the first versions kept for a network called Work. Until then, /quotes find shows those to you
`);

const { count } = applecat.phrases;

// Those of each channel, by the network itself.
const quotesOf = where => store.get(where.key, []);
const keep = (where, quotes) => store.set(where.key, quotes);

// Until 1.0.2 it was by the name of the network, in small letters. Another one can have that name now, so only the
// user can tell whether it is the same. Until then they are only shown to the user.
const oldKeys = () => store.keys().filter(key => !/^[0-9a-f]{32}\//.test(key));
const oldOf = where => {
  const end = `/${where.name.toLowerCase()}`;
  return oldKeys().filter(key => key.endsWith(end)).map(key => ({ name: key.slice(0, -end.length), quotes: store.get(key, []) }));
};
const tellOf = old => old.map(({ name, quotes }) => `${count(quotes.length, "quote")} from a network called ${name} ${quotes.length === 1 ? "is" : "are"} kept. Is ${name} this network? Then type /quotes take ${name}. To delete the old quotes, type /quotes drop ${name}`);

applecat.command("quotes", {
  usage: "[NUMBER, add TEXT, find WORD, delete NUMBER, take NETWORK or drop NETWORK]",
  about: "Says one of the quotes kept for this channel, or keeps, finds or deletes one. take makes those quotes of this network that the first versions kept for a network of that name",
  async run(text, where) {
    const quotes = quotesOf(where);
    const [, word, rest] = /^(\S*)\s*([^]*)$/.exec(text.replace(/\s*\n\s*/g, " "));
    switch (word.toLowerCase()) {
      case "add":
        if (!rest) {
          return "Usage: /quotes add TEXT";
        }

        keep(where, [...quotes, rest]);
        where.print(`Kept as quote ${quotes.length + 1}`);
        return;
      case "find": {
        const found = quotes.map((quote, i) => `${i + 1}: ${quote}`).filter((q, i) => quotes[i].toLowerCase().includes(rest.toLowerCase()));
        found.forEach(quote => where.print(quote));
        const old = oldOf(where).map(o => ({ ...o, quotes: o.quotes.filter(q => q.toLowerCase().includes(rest.toLowerCase())) })).filter(o => o.quotes.length > 0);
        old.forEach(o => o.quotes.forEach(quote => where.print(`From a network called ${o.name}: ${quote}`)));
        tellOf(old).forEach(line => where.print(line));
        return found.length > 0 || old.length > 0 || `No quote here has ${rest} in it`;
      }

      case "drop":
      case "take": {
        const drop = word.toLowerCase() === "drop";
        if (drop && !rest) return "Usage: /quotes drop NETWORK";
        const network = where.network;
        const name = rest || network.name;
        const start = `${name.toLowerCase()}/`;
        // A name can have a / in it too, and then the rest isn't a channel or nick.
        const old = () => oldKeys().filter(key => key.startsWith(start)).map(key => ({ key, place: key.slice(start.length) })).filter(({ place }) => network.isChannel(place) || !place.includes("/"));
        const taken = old();
        if (taken.length === 0) {
          return `No quotes are kept for a network called ${name}`;
        }

        if (drop) {
          const before = taken.map(({ key }) => store.get(key, []));
          const amount = count(before.reduce((n, lines) => n + lines.length, 0), "quote");
          if (!await applecat.confirm("Delete old quotes", `Delete ${amount} kept for a network called ${name}, in all buffers? This can't be undone.`, "Delete")) {
            where.print("No quotes deleted");
            return;
          }

          if (JSON.stringify(old()) !== JSON.stringify(taken) || JSON.stringify(taken.map(({ key }) => store.get(key, []))) !== JSON.stringify(before)) {
            return "The quotes changed. Nothing was deleted";
          }

          taken.forEach(({ key }) => store.remove(key));
          where.print(`Deleted ${amount} kept for a network called ${name}`);
          return;
        }

        let many = 0;
        for (const { key, place } of taken) {
          const its = `${network.key}/${network.fold(place)}`;
          const quotes = store.get(key, []);
          store.set(its, [...store.get(its, []), ...quotes]);
          store.remove(key);
          many += quotes.length;
        }

        where.print(`Took over ${count(many, "quote")} for this network`);
        return;
      }

      case "delete":
      case "del":
        if (!rest) {
          return "Usage: /quotes delete NUMBER";
        }

        if (!quotes[rest - 1]) {
          return `There is no quote ${rest} here`;
        }

        keep(where, quotes.filter((_, i) => i !== rest - 1));
        where.print(`Quote ${rest} is deleted`);
        return;
    }

    if (quotes.length === 0) {
      const old = oldOf(where);
      return old.length > 0 ? `${tellOf(old).join(". ")}. /quotes find shows them` : "There are no quotes here yet. Keep one with /quotes add TEXT";
    }

    const number = word ? Number(word) : 1 + Math.floor(Math.random() * quotes.length);
    return quotes[number - 1] ? where.tell(`Quote ${number} of ${quotes.length}: ${quotes[number - 1]}`)
      : `Quotes here are 1 to ${quotes.length}`;
  },
});
