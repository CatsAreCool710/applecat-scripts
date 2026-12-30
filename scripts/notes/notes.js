// Keep notes on people, and see them in /whois
// @version 1.1.1
// @change 1.1.1 A change of nick while you edit leaves the notes about others alone
// @change 1.1.1 Leaving a note in the list empty deletes it
// @change 1.1.1 Explains options in the wrong place and missing words
// @change 1.1.0 /help script notes tells how to use it, with examples of its commands and settings
// @change 1.0.4 The note on someone's account goes before one on a stranger who had the same nick, when you read, change or delete it, and it says when a note has no account
// @change 1.0.3 A note on someone with an account isn't shown as if it were on a stranger who has the nick now, and isn't overwritten by a note on them
// @change 1.0.3 Keeps networks apart by themselves and not by their names
// @change 1.0.2 Lists two notes for one nick, when they are on different accounts
// @change 1.0.1 Its name for keys has an underscore: edit_note
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Notes and reminders
// @apps gui cli
//
// Notes are kept on this computer only. When someone is logged in, the note goes with their account
// too, so you find it under another nick, and not under theirs when it is somebody else.

applecat.help(`
Nobody else sees them, and they are kept on this computer only.
When someone is logged in, the note goes with their account, so you find it under another nick too. When someone has the nick but isn't logged in, AppleCat says which account the note is on.
- \`/note ann Likes cats and chess\`: keeps a note on ann
- \`/edit_note ann\`: lets you change it{desktop:, as Note in the menu of a nick does}
- \`/notes\`: lists them all
- \`/set notes.on_message on\`: reads you the note on someone who writes to you in private
See: whois

## /note
Nobody else sees your notes.
- \`/note ann Likes cats and chess\`: keeps a note on ann, in place of the one before
- \`/note ann\`: tells you the note
- \`/note ann -delete\`: deletes it

## /notes
There you can search, change and delete them. Leaving the text blank when you change a note deletes it.
- \`/notes\`: lists them all
- \`/note ann Likes cats and chess\`: makes a new one
`);

let notes = store.get("notes", []).map(n => {
  const network = applecat.network(n.network);
  return network ? { ...n, network: network.key, title: network.name } : n;
});
const save = () => store.set("notes", notes);
const accountOf = (network, nick) => network.conversations.map(c => c.person(nick)?.account).find(a => a) ?? null;
// An account says for certain who someone is, so its note goes first. One without an account goes by the nick.
const find = (network, nick, account = accountOf(network, nick)) => {
  const here = notes.filter(n => n.network === network.key);
  return here.find(n => n.account && n.account.toLowerCase() === account?.toLowerCase()) ?? here.find(n => !n.account && network.same(n.nick, nick));
};

// One on whoever had this nick with an account, when we can't see that it is them.
const findUnsure = (network, nick, account = accountOf(network, nick)) => account ? undefined : notes.find(n => n.network === network.key && n.account && network.same(n.nick, nick));
const isHere = (network, nick) => network.conversations.some(c => c.person(nick));
// Someone who is here without that account may be somebody else, and gets a note of their own.
const findToChange = (network, nick) => find(network, nick) ?? (isHere(network, nick) ? undefined : findUnsure(network, nick));

const editing = (network, nick) => ({ old: findToChange(network, nick), account: accountOf(network, nick) });
// Another edit can finish while the question is open. Don't put two notes under one name.
const changed = (key, nick, account, old) => {
  const network = applecat.network(key);
  const taken = notes.some(n => n !== old && n.network === key && (account
    ? n.account?.toLowerCase() === account.toLowerCase()
    : !n.account && (network?.same(n.nick, nick) ?? n.nick === nick)));
  if (taken) {
    applecat.speak(`The note on ${nick} changed while you were writing. Your change wasn't saved`);
  }

  return taken;
};

const keep = (network, nick, text, { old, account } = editing(network, nick)) => {
  notes = notes.filter(n => n !== old);
  if (text) {
    notes.push({ network: network.key, title: network.name, nick, account: account ?? old?.account ?? null, text, at: Date.now() });
  }

  save();
  show();
};

const rowOf = n => ({ key: `${n.network}/${n.nick}/${n.account ?? ""}`, text: `${n.nick}: ${n.text}, ${applecat.network(n.network)?.name ?? n.title ?? n.network}, ${new Date(n.at).toLocaleDateString()}`, note: n });
const list = applecat.list("Notes on people", {
  empty: "There are no notes. /note NICK TEXT makes one",
  filter: true,
  several: true,
  buttons: {
    "_Change": { async run([row]) {
      const answer = await applecat.ask(`Note on ${row.note.nick}`, { text: { about: "Note (blank for none)", default: row.note.text, lines: true } });
      if (answer && !changed(row.note.network, row.note.nick, row.note.account, row.note)) {
        const text = answer.text.replace(/\s*\n\s*/g, " ").trim();
        notes = notes.filter(n => n !== row.note);
        if (text) {
          notes.push({ ...row.note, text, at: Date.now() });
        }

        save();
        show();
        applecat.speak(text ? `Kept a note on ${row.note.nick}` : `No note on ${row.note.nick}`);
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
  const other = note ? undefined : findUnsure(e.network, e.user.nick, e.user.account);
  if (note || other) {
    e.other = [...e.other, note ? `Your note: ${note.text}` : `Your note on ${other.nick} when logged in as ${other.account}: ${other.text}`];
  }
}, -100);

applecat.on("line", ({ line, where }) => {
  if (!onMessage.value || where.kind !== "chat" || line.isOwn || line.isHistory || !line.sender) {
    return;
  }

  const key = where.key;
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
    if (!nick || nick.startsWith("-")) {
      return "Usage: /note NICK TEXT";
    }

    const sure = find(where.network, nick);
    const old = sure ?? findUnsure(where.network, nick);
    const as = !old ? "" : !sure ? ` when logged in as ${old.account}` : !old.account && accountOf(where.network, nick) ? ", noted without an account" : "";
    if (!note) {
      if (!old) {
        return `There is no note on ${nick}`;
      }

      where.print(`${old.nick}${as}: ${old.text}`);
    } else if (note.toLowerCase() === "-delete") {
      if (!old) {
        return `There is no note on ${nick}`;
      }

      notes = notes.filter(n => n !== old);
      save();
      show();
      where.print(`Deleted the note on ${nick}${as}`);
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
    const note = editing(conversation.network, nick);
    const answer = await applecat.ask(`Note on ${nick}`, { text: { about: "Note (blank for none)", default: note.old?.text ?? "", lines: true } });
    if (answer && !changed(conversation.network.key, nick, note.account ?? note.old?.account, note.old)) {
      keep(conversation.network, nick, answer.text.replace(/\s*\n\s*/g, " ").trim(), note);
      applecat.speak(answer.text.trim() ? `Kept a note on ${nick}` : `No note on ${nick}`);
    }
  },
});
