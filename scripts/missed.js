// Hear how much you missed before you read it, with /missed
// @version 1.0.0
// @author Apple
// @license GPL-3.0-or-later
// @group Useful
//
// It counts what came while you weren't looking at a conversation, and still knows it after you open
// it, until something new is missed there.

const count = (number, word) => `${number} ${word}${number === 1 ? "" : "s"}`;
// For each conversation: from when until when messages were missed, and how many were unread by then.
const missed = new Map();
const waiting = new Map();
const placeOf = where => `${where.network.name}/${where.name}`.toLowerCase();

const look = () => {
  for (const [place, { where, from, to }] of waiting) {
    let unread = 0;
    try {
      unread = where.unread;
    } catch {
      // It was closed in the meantime.
    }

    const before = missed.get(place);
    if (unread > 0) {
      const isMore = before && !before.isOver && unread > before.unread;
      missed.set(place, { from: isMore ? Math.min(before.from, from) : from, to: isMore ? Math.max(before.to, to) : to, unread, isOver: false });
    } else if (before) {
      before.isOver = true;
    }
  }

  waiting.clear();
};

applecat.on("showing", ({ where, line }) => {
  // Whether it is unread is only known when it is in the list.
  const place = placeOf(where);
  const at = line.time.getTime();
  const known = waiting.get(place);
  if (waiting.size === 0) {
    applecat.after(0, look);
  }

  waiting.set(place, { where, from: Math.min(known?.from ?? at, at), to: Math.max(known?.to ?? at, at) });
});
applecat.on("switched", ({ where }) => {
  const before = where && missed.get(placeOf(where));
  if (before) {
    before.isOver = true;
  }
});

const isToday = date => date.toDateString() === new Date().toDateString();
const timeOf = at => {
  const date = new Date(at);
  const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
  return isToday(date) ? time : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${time}`;
};

const summary = where => {
  look();
  const run = missed.get(placeOf(where));
  if (!run) {
    return null;
  }

  const lines = where.lines(5000).filter(l => ["message", "action", "notice"].includes(l.kind) && !l.isOwn && l.time.getTime() >= run.from && l.time.getTime() <= run.to);
  if (lines.length === 0) {
    // Encrypted conversations are kept from scripts, and /clear takes lines away.
    return `${count(run.unread, "message")}, and no more is known about ${run.unread === 1 ? "it" : "them"}`;
  }

  const people = new Map();
  lines.forEach(l => people.set(l.sender.toLowerCase(), { nick: l.sender, said: (people.get(l.sender.toLowerCase())?.said ?? 0) + 1 }));
  const [first, second] = [...people.values()].sort((a, b) => b.said - a.said);
  const links = lines.reduce((sum, l) => sum + (l.text.match(/\bhttps?:\/\/\S/gi)?.length ?? 0), 0);
  const mentions = where.kind === "channel" ? lines.filter(l => l.isMention).length : 0;
  const times = [timeOf(run.from), timeOf(run.to)];
  return [
    `${count(lines.length, "message")} from ${people.size === 1 ? first.nick : `${people.size} people`}`,
    second && first.said > second.said && `mostly ${first.nick}`,
    links > 0 && count(links, "link"),
    mentions > 0 && `${count(mentions, "mention")} of you`,
    times[0] === times[1] ? `at ${times[0]}` : `between ${times[0]} and ${times[1]}`,
  ].filter(part => part).join(", ");
};

applecat.command("missed", {
  usage: "[CHANNEL or NICK]",
  about: "Says how many messages you missed here or somewhere else, from whom, and how many links and mentions of you are in them",
  complete: (ws, where) => ws.length === 1 ? where.network.conversations.map(c => c.name) : null,
  run(text, where) {
    const about = text ? where.network.find(text) : where;
    if (!about) {
      return `${text} isn't open`;
    }

    const found = summary(about);
    if (!found) {
      return `You missed nothing in ${about.name}`;
    }

    where.print(text ? `${about.name}: ${found}` : found);
  },
});
