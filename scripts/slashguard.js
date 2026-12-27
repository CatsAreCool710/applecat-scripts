// Ask before a command without its slash goes to everyone. It works by itself
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @group Useful
//
// It works by itself in channels and private chats, on what you type, such as "msg ann hello" or
// "identify" with a password. It asks whether to run it as a command. If not, it is back in the
// message box, and Enter sends it as it is. It can't see what you type in encrypted conversations.

// Words that follow in a sentence, as in "msg me later".
const plain = new Set("me you u i he she they him her us them it this that these those who what the a an if when for from is was were are to and or on in at no not any my your anyone someone".split(" "));
const patterns = [
  /^(?:msg|query|whois|whowas|wii|ctcp)\s+(\S+)/i,
  /^(?:nickserv|ns|chanserv|cs|memoserv|ms|hostserv|hs)\s+(?:identify|register|ghost|release|recover|regain|group|access|set|drop|op|deop|invite|unban|send|read|on)\b/i,
  /^identify\s+\S+(?:\s+\S+)?$/i,
  /^oper\s+\S+\s+\S+$/i,
  /^(?:join|part|cycle)\s+[#&]\S+(?:\s+\S+)?$/i,
  /^(?:topic|mode|names|kick|ban|invite)\s+[#&]\S+/i,
  // The other slash. "\o/" and the like aren't commands.
  /^\\[a-z]{2,}(?:\s|$)/i,
];
const isCommand = text => patterns.some(p => {
  const found = p.exec(text);
  return found && !(found[1] && plain.has(found[1].toLowerCase().replace(/\W+$/, "")));
});

// What is back in the message box, and may be sent now.
let allowed = null;

const ask = async (where, text) => {
  const command = `/${text.replace(/^\\/, "")}`;
  if (await applecat.confirm("Is this a command?", `This looks like a command without its slash: ${text}\nNobody has seen it. Do you want to run it as a command?`, "Run it")) {
    where.run(command);
    return;
  }

  allowed = text;
  if (where.draft === "") {
    where.draft = text;
    applecat.speak("Not sent. It is back in the message box, and Enter sends it as it is");
  } else {
    applecat.speak("Not sent. The Up key brings it back, and Enter sends it as it is");
  }
};

// After other scripts, so that it asks about what would really be sent.
applecat.on("typed", ({ where, text }) => {
  const said = text.trim();
  const isAllowed = said === allowed;
  allowed = null;
  if (isAllowed || !["channel", "chat"].includes(where.kind) || said.includes("\n") || !isCommand(said)) {
    return true;
  }

  ask(where, said);
  return false;
}, -10);
