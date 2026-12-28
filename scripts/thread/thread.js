// Read a reply with everything it answers, with /thread
// @version 1.1.1
// @change 1.1.1 Says so when a message is further back than it can look, and doesn't load older ones in vain then
// @change 1.1.0 Works for replies that came before the script was loaded, and gets older messages when the thread began further back
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 6
// @group Useful
// @apps gui cli
//
// It works on servers that pass on which message a reply is for. Read the thread, in the menu of a
// message, does it for that one.

// How often to look further back for what a reply answers.
const mostLoads = 5;
// As many of the newest lines as a script gets. Loading older ones doesn't help beyond them.
const mostLines = 10_000;

// What is there of a thread, the oldest first, with the lines by their ids.
const threadOf = (where, id) => {
  const all = where.lines(mostLines);
  const lines = new Map(all.filter(l => l.id).map(l => [l.id, l]));
  const ids = [];
  for (let at = id; at && !ids.includes(at); at = lines.get(at)?.replyTo) {
    ids.unshift(at);
  }

  return { lines, ids, isFull: all.length >= mostLines };
};

const read = async (where, id) => {
  let { lines, ids, isFull } = threadOf(where, id);
  for (let i = 0; i < mostLoads && !isFull && !lines.has(ids[0]) && await where.loadOlder() > 0; i++) {
    ({ lines, ids, isFull } = threadOf(where, id));
  }

  const known = ids.filter(i => lines.has(i));
  const missing = ids.length - known.length;
  where.print(`Thread of ${ids.length} messages${missing === 0 ? "" : isFull ? `, ${missing} of them not among the newest 10,000 lines here, which is as far back as /thread can look` : `, ${missing} of them not here any more`}`);
  known.map(i => lines.get(i)).forEach(l => where.print(l.kind === "action" ? `${l.sender} ${l.text}` : `${l.sender}: ${l.text}`));
};

applecat.command("thread", {
  usage: "[NUMBER]",
  about: "Reads the last reply here with the messages that it answers, oldest first. 2 is the reply before it",
  run(text, where) {
    if (text && !/^[1-9]\d{0,3}$/.test(text)) {
      return "Usage: /thread, or /thread 2 for the reply before the last";
    }

    const replies = where.lines(mostLines).filter(l => l.id && l.replyTo);
    const reply = replies.at(-(Number(text) || 1));
    if (!reply) {
      return replies.length === 0 ? "There are no replies here yet" : `There ${replies.length === 1 ? "is only 1 reply" : `are only ${replies.length} replies`} here`;
    }

    return read(where, reply.id);
  },
});

applecat.action("read_thread", {
  title: "Read the thread",
  menu: "message",
  isFor: ({ conversation, message }) => Boolean(conversation && message?.id && message.replyTo),
  run({ conversation, message }) {
    if (message?.id && message.replyTo) {
      return read(conversation, message.id);
    }

    applecat.speak("That message isn't a reply");
  },
});
