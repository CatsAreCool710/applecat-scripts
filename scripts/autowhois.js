// Look someone up when they write to you for the first time
// @version 1.0.0
// @author Jeremiah Ticket
// @license GPL-3.0-or-later
// @group Useful
//
// Someone counts as new when you have no messages with them on this computer. They can't tell that you
// looked, except where a server tells its operators.

const every = applecat.setting("again_after", { about: "Look the same person up again after (hours)", default: 24, least: 1, most: 720 });
const known = applecat.setting("known", { about: "Look up people I have talked to before too", default: false });
const most = 5;
const asked = new Map();
let latest = [];

// Services answer a login, and names with a sign in front belong to a bouncer.
const isService = nick => /serv$/i.test(nick) || /^[^a-z0-9\[\]\\`_^{|}]/i.test(nick) || nick.includes(".");

applecat.on("line", async ({ line, where }) => {
  const nick = line.sender;
  if (where.kind !== "chat" || !nick || line.isOwn || line.isHistory || line.relayedBy || !line.levels.includes("MSGS") || isService(nick)) {
    return;
  }

  const key = `${where.network.name}/${nick}`.toLowerCase();
  const now = Date.now();
  if (now - (asked.get(key) ?? 0) < every.value * 3_600_000) {
    return;
  }

  asked.set(key, now);
  if (!known.value && (await applecat.search("", { conversation: where.name, network: where.network, count: 2 })).length > 1) {
    return;
  }

  // Many at once are spam, and the server would cut us off for asking about all of them.
  latest = latest.filter(at => now - at < 60_000);
  if (latest.length < most) {
    latest.push(now);
    where.network.send("WHOIS", nick);
  }
});
