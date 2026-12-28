// Keep the best lines of a channel, and bring them back with /quotes
// @version 1.0.2
// @change 1.0.2 Keeps networks apart by themselves and not by their names
// @change 1.0.1 Keeps a quote that was pasted from several lines
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 2
// @group Useful
// @apps gui cli

// Those of each channel, by the network itself. Until 1.0.2 it was by its name.
const oldKeyOf = where => `${where.network.name}/${where.name}`.toLowerCase();
const quotesOf = where => store.get(where.key, null) ?? store.get(oldKeyOf(where), []);
const keep = (where, quotes) => {
  store.set(where.key, quotes);
  store.remove(oldKeyOf(where));
};

applecat.command("quotes", {
  usage: "[NUMBER, add TEXT, find WORD or delete NUMBER]",
  about: "Says one of the quotes kept for this channel, or keeps, finds or deletes one",
  run(text, where) {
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
        return found.length > 0 || `No quote here has ${rest} in it`;
      }

      case "delete":
      case "del":
        if (!quotes[rest - 1]) {
          return `There is no quote ${rest} here`;
        }

        keep(where, quotes.filter((_, i) => i !== rest - 1));
        where.print(`Quote ${rest} is deleted`);
        return;
    }

    if (quotes.length === 0) {
      return "There are no quotes here yet. Keep one with /quotes add TEXT";
    }

    const number = word ? Number(word) : 1 + Math.floor(Math.random() * quotes.length);
    return quotes[number - 1] ? where.tell(`Quote ${number} of ${quotes.length}: ${quotes[number - 1]}`)
      : `Quotes here are 1 to ${quotes.length}`;
  },
});
