// Keep notes on people, and see them in /whois
// @version 1.0.2
// @change 1.0.2 Lists two notes for one nick, when they are on different accounts
// @change 1.0.1 Its name for keys has an underscore: edit_note
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
//
// Notes are kept on this computer only. When someone is logged in, the note goes with their account
// too, so you find it under another nick, and not under theirs when it is somebody else.

let notes = store.get("notes", []);
const save = () => store.set("notes", notes);
const isOf = (note, network, nick, account) => {
  if (note.network !== network.name) {
    return false;
  }

  // An account says for certain who someone is. Without one on either side, the nick has to do.
  return note.account && account ? note.account.toLowerCase() === account.toLowerCase() : network.same(note.nick, nick);
};
const accountOf = (network, nick) => network.conversations.map(c => c.person(nick)?.account).find(a => a) ?? null;
const find = (network, nick, account = accountOf(network, nick)) => notes.find(n => isOf(n, network, nick, account));

const keep = (network, nick, text) => {
  const old = find(network, nick);
  notes = notes.filter(n => n !== old);
  if (text) {
    notes.push({ network: network.name, nick, account: accountOf(network, nick) ?? old?.account ?? null, text, at: Date.now() });
  }

  save();
  show();
};

const rowOf = n => ({ key: `${n.network}/${n.nick}/${n.account ?? ""}`, text: `${n.nick}: ${n.text}, ${n.network}, ${new Date(n.at).toLocaleDateString()}`, note: n });
const list = applecat.list("Notes on people", {
  empty: "There are no notes. /note NICK TEXT makes one",
  filter: true,
  several: true,
  buttons: {
    "_Change": { async run([row]) {
      const answer = await applecat.ask(`Note on ${row.note.nick}`, { text: { about: "Note", default: row.note.text, lines: true } });
      if (answer) {
        row.note.text = answer.text.replace(/\s*\n\s*/g, " ").trim() || row.note.text;
        save();
        show();
      }
    } },
    "_Delete": { run(rows) {
      notes = notes.filter(n => !rows.some(r => r.note === n));
      save();
      show();
    } },
  },
});
const show = () => { list.rows = [...notes].sort((a, b) => a.nick.localeCompare(b.nick)).map(rowOf); };
show();

const onMessage = applecat.setting("on_message", { about: "Read my note when someone writes to me in private for the first time since AppleCat started", default: false });
const told = new Set();

// After other scripts, so that one that leaves out lines of a WHOIS doesn't leave out this.
applecat.on("whois", e => {
  const note = find(e.network, e.user.nick, e.user.account);
  if (note) {
    e.other = [...e.other, `Your note: ${note.text}`];
  }
}, -100);

applecat.on("line", ({ line, where }) => {
  if (!onMessage.value || where.kind !== "chat" || line.isOwn || line.isHistory || !line.sender) {
    return;
  }

  const key = `${where.network.name}/${line.sender}`.toLowerCase();
  const note = !told.has(key) && find(where.network, line.sender);
  told.add(key);
  if (note) {
    where.print(`Your note on ${line.sender}: ${note.text}`, { speak: true });
  }
});

applecat.command("note", {
  usage: "NICK [TEXT or -delete]",
  about: "Keeps a note on someone, which /whois shows too, or tells you the one there is",
  complete: (words, where) => words.length === 1 ? where.people.map(p => p.nick) : words.length === 2 ? ["-delete"] : null,
  run(text, where) {
    const [, nick, note] = /^(\S+)\s*([^]*)$/.exec(text) ?? [];
    if (!nick) {
      return "Usage: /note NICK TEXT";
    }

    const old = find(where.network, nick);
    if (!note) {
      if (!old) {
        return `There is no note on ${nick}`;
      }

      where.print(`${old.nick}: ${old.text}`);
    } else if (note.toLowerCase() === "-delete") {
      if (!old) {
        return `There is no note on ${nick}`;
      }

      keep(where.network, nick, "");
      where.print(`Deleted the note on ${nick}`);
    } else {
      keep(where.network, nick, note);
      where.print(`Kept a note on ${nick}`);
    }
  },
});
applecat.command("notes", { about: "Lists your notes on people", run: () => list.show() });
applecat.action("edit_note", {
  title: "Note…",
  menu: "nick",
  isFor: ({ nick, conversation }) => Boolean(nick && conversation),
  async run({ nick, conversation }) {
    const old = find(conversation.network, nick);
    const answer = await applecat.ask(`Note on ${nick}`, { text: { about: "Note (blank for none)", default: old?.text ?? "", lines: true } });
    if (answer) {
      keep(conversation.network, nick, answer.text.replace(/\s*\n\s*/g, " ").trim());
      applecat.speak(answer.text.trim() ? `Kept a note on ${nick}` : `No note on ${nick}`);
    }
  },
});
