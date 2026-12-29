// Look someone up when they write to you for the first time
// @version 1.1.0
// @change 1.1.0 /help script autowhois tells how to use it, with examples of its settings
// @change 1.1.0 With known on, someone who wrote while too many others did is looked up at their next message
// @change 1.0.3 Forgets whom it looked up once it may look them up again, instead of keeping everyone until AppleCat is closed
// @change 1.0.2 Keeps networks apart by themselves and not by their names
// @change 1.0.1 Knows whom you talked to before in that chat, and looks up nicks that begin with a letter of any language
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @needs 0.1.0, API 10
// @group Useful
// @apps gui cli
//
// Someone counts as new when you have no messages with them on this computer. They can't tell that you
// looked, except where a server tells its operators.

applecat.help(`
It sends the server the same question as /whois. Someone counts as new when you have no messages with them on this computer. They can't tell that you looked, except where a server tells its operators.
Services such as NickServ are left out, and no more than 5 people are looked up in a minute.
- \`/set autowhois.known on\`: looks up everyone who writes to you, also people you know
- \`/set autowhois.again_after 48\`: with known on, looks the same person up at most once in two days
See: whois, wii, requests
`);

const every = applecat.setting("again_after", { about: "Look the same person up again after (hours)", default: 24, least: 1, most: 720 });
const known = applecat.setting("known", { about: "Look up people I have talked to before too", default: false });
const most = 5;
const asked = new Map();
let latest = [];

// Services answer a login, and names with a sign in front belong to a bouncer.
const isService = nick => /serv$/i.test(nick) || /^[^\p{L}\p{N}\[\]\\`_^{|}]/u.test(nick) || nick.includes(".");

applecat.on("line", async ({ line, where }) => {
  const nick = line.sender;
  if (where.kind !== "chat" || !nick || line.isOwn || line.isHistory || line.relayedBy || !line.levels.includes("MSGS") || isService(nick)) {
    return;
  }

  const key = where.key;
  const now = Date.now();
  // The oldest are first.
  for (const [old, at] of asked) {
    if (now - at < every.value * 3_600_000) {
      break;
    }

    asked.delete(old);
  }

  if (asked.has(key)) {
    return;
  }

  asked.set(key, now);
  if (!known.value && (await applecat.search("", { conversation: where, count: 5 })).some(l => l.time < line.time)) {
    return;
  }

  // Many at once are spam, and the server would cut us off for asking about all of them.
  latest = latest.filter(at => now - at < 60_000);
  if (latest.length < most) {
    latest.push(now);
    where.network.send("WHOIS", nick);
  } else {
    // Nobody was asked, so a later message of theirs can be the one.
    asked.delete(key);
  }
});
