// Read a reply with everything it answers, with /thread
// @version 1.2.0
// @change 1.2.0 /help script thread tells how to use it, with examples
// @change 1.1.2 Finds what a reply answers however far back it is, and not only among the newest 10,000 lines. This needs a newer AppleCat
// @change 1.1.1 Says so when a message is further back than it can look, and doesn't load older ones in vain then
// @change 1.1.0 Works for replies that came before the script was loaded, and gets older messages when the thread began further back
// @author Apple
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Writing and sending
// @apps gui cli
//
// It works on servers that pass on which message a reply is for. Read the thread, in the menu of a
// message, does it for that one.

applecat.help(`
Only you see what it reads. The server has to pass on which message a reply is for. When the thread began further back, older messages are loaded.
- \`/thread\`: reads the last reply with what it answers
- \`/read_thread 3\`: reads the thread of the third newest message, when that is a reply{desktop:. Read the thread, in the menu of a message, does the same}
See: reply

## /thread
Only you see what it reads. When a message is too far back, it says so, and reading the thread again looks further.
- \`/thread\`: reads the last reply with what it answers
- \`/thread 2\`: the reply before that
- \`/read_thread 3\`: the thread of the third newest message, when that is a reply
`);

// How often to look further back for what a reply answers.
const mostLoads = 5;
// The replies that can be asked for by number are among as many of the newest lines as a script gets.
const mostLines = 10_000;

// What is there of a thread, the oldest first, and whether the one before that is missing.
const threadOf = (where, id) => {
  const lines = [];
  let at = id;
  while (at && !lines.some(l => l.id === at)) {
    const line = where.line(at);
    if (!line) {
      return { lines, isCut: true };
    }

    lines.unshift(line);
    at = line.replyTo;
  }

  return { lines, isCut: false };
};

const read = async (where, id) => {
  let { lines, isCut } = threadOf(where, id);
  let hasMore = true;
  for (let i = 0; i < mostLoads && isCut && hasMore; i++) {
    hasMore = await where.loadOlder() > 0;
    ({ lines, isCut } = threadOf(where, id));
  }

  where.print(`Thread of ${lines.length + (isCut ? 1 : 0)} messages${!isCut ? "" : hasMore ? ", 1 of them further back. Read the thread again to look there" : ", 1 of them not here any more"}`);
  lines.forEach(l => where.print(l.kind === "action" ? `${l.sender} ${l.text}` : `${l.sender}: ${l.text}`));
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
