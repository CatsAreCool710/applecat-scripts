// Type short words and send long ones, such as brb for be right back
// @version 1.1.0
// @change 1.1.0 /help script replace tells how to use it, with examples
// @change 1.0.1 A text that begins with a slash is sent as a message, and never run as a command
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Writing and sending
// @apps gui cli
//
// Words are replaced when you press Enter, so what you type and hear in the message box stays as it
// is. Links and commands are left alone, except for what you say with /me and /say. What it sends is
// always a message, also when it begins with a slash.

applecat.help(`
Others get the long text. It is put in when you press Enter, so the message box shows what you typed. Capitals and signs around the word don't matter: Brb! becomes Be right back!
Links and commands stay as they are, except for what you say with /me and /say. For a command of your own, use /alias.
- \`/replace brb = be right back\`: sends be right back when you type brb
- \`/replace\`: lists the words
See: alias

## /replace
The word is replaced when you press Enter, so the message box shows what you typed.
- \`/replace brb = be right back\`: sends be right back when you type brb
- \`/replace brb\`: sends brb as it is again
- \`/replace\`: lists the words, to add, change and remove them
`);

let words = store.get("words", {});
const save = () => {
  store.set("words", words);
  show();
};
const list = applecat.list("Words to replace", {
  empty: "There are none. /replace brb = be right back adds one",
  filter: true,
  several: true,
  buttons: {
    "_Change": { async run([row]) {
      const answer = await applecat.ask(`Replace ${row.key}`, { text: { about: "What is sent", default: words[row.key] } });
      const problem = answer && add(row.key, answer.text);
      if (problem) {
        applecat.speak(problem);
      }
    } },
    "_Add": { needsRow: false, async run() {
      const answer = await applecat.ask("Replace a word", { word: { about: "Word that you type", default: "" }, text: { about: "What is sent", default: "" } });
      const problem = answer && add(answer.word, answer.text);
      if (problem) {
        applecat.speak(problem);
      }
    } },
    "_Remove": { run(rows) {
      rows.forEach(r => delete words[r.key]);
      save();
    } },
  },
});
const show = () => { list.rows = Object.keys(words).sort().map(w => ({ key: w, text: `${w}: ${words[w]}` })); };
const add = (word, text) => {
  word = word.trim().toLowerCase();
  text = text.trim();
  if (!word || /[\s\/]/.test(word)) {
    return "It has to be one word, without a slash";
  }

  if (!text) {
    return `There is nothing to send for ${word}`;
  }

  words[word] = text;
  save();
};
show();

const replaced = text => text.split(/(\s+)/).map(part => {
  if (part.includes("://") || !part.trim()) {
    return part;
  }

  // Signs around it stay, as in "(brb)" and "brb!", unless they are part of the word.
  const at = [part, part.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")].find(w => w && Object.hasOwn(words, w.toLowerCase()));
  if (!at) {
    return part;
  }

  const long = words[at.toLowerCase()];
  const isCapital = at[0] !== at[0].toLowerCase() && long[0] !== long[0].toUpperCase();
  return part.replace(at, () => isCapital ? long[0].toUpperCase() + long.slice(1) : long);
}).join("");

applecat.on("typed", e => {
  const [, command, text] = /^(\/(?:me|say)\s+|(?!\/))([^]*)$/i.exec(e.text) ?? [];
  if (!text) {
    return;
  }

  // A message stays one, whatever its words become: with // it is said, and not run as a command.
  const made = replaced(text);
  e.text = !command && made !== text && made.trimStart().startsWith("/") ? `/${made.trimStart()}` : command + made;
});

applecat.command("replace", {
  usage: "[WORD = TEXT, or WORD to remove it]",
  about: "Sends a longer text for a word that you type. Alone, it lists the words",
  complete: ws => ws.length === 1 ? Object.keys(words) : null,
  run(text, where) {
    if (!text) {
      return list.show();
    }

    const [, word, long] = /^(\S+?)\s*=\s*([^]+)$/.exec(text) ?? [];
    if (word) {
      const problem = add(word, long);
      if (problem) {
        return problem;
      }

      where.print(`${word} is sent as: ${long.trim()}`);
      return;
    }

    const old = text.toLowerCase();
    if (!Object.hasOwn(words, old)) {
      return "Usage: /replace brb = be right back";
    }

    delete words[old];
    save();
    where.print(`${old} is sent as it is`);
  },
});
