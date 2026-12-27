// Read a reply with everything it answers, with /thread
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @group Useful
//
// It works on servers that pass on which message a reply is for, and for replies that came while this
// script was loaded. Read the thread, in the menu of a message, does it for that one.

const most = 3000;
// Which message each reply answers. What they say is taken from the list.
const answers = new Map();

applecat.on("message", ({ messageId, replyTo }) => {
  if (messageId && replyTo) {
    answers.set(messageId, replyTo);
    if (answers.size > most) {
      answers.delete(answers.keys().next().value);
    }
  }
});

const read = (where, id) => {
  const lines = new Map(where.lines(5000).filter(l => l.id).map(l => [l.id, l]));
  const ids = [];
  for (let at = id; at && !ids.includes(at); at = answers.get(at)) {
    ids.unshift(at);
  }

  const known = ids.filter(i => lines.has(i));
  where.print(`Thread of ${ids.length} messages${known.length < ids.length ? `, ${ids.length - known.length} of them not here any more` : ""}`);
  known.map(i => lines.get(i)).forEach(l => where.print(l.kind === "action" ? `${l.sender} ${l.text}` : `${l.sender}: ${l.text}`));
};

applecat.command("thread", {
  usage: "[NUMBER]",
  about: "Reads the last reply here with the messages that it answers, oldest first. 2 is the reply before it",
  run(text, where) {
    if (text && !/^[1-9]\d{0,3}$/.test(text)) {
      return "Usage: /thread, or /thread 2 for the reply before the last";
    }

    const replies = where.lines(5000).filter(l => l.id && answers.has(l.id));
    const reply = replies.at(-(Number(text) || 1));
    if (!reply) {
      return replies.length === 0 ? "There are no replies here yet" : `There ${replies.length === 1 ? "is only 1 reply" : `are only ${replies.length} replies`} here`;
    }

    read(where, reply.id);
  },
});

applecat.action("read_thread", {
  title: "Read the thread",
  menu: "message",
  isFor: ({ message }) => Boolean(message?.id && answers.has(message.id)),
  run({ conversation, message }) {
    if (message?.id && answers.has(message.id)) {
      read(conversation, message.id);
    } else {
      applecat.speak("That message isn't a reply");
    }
  },
});
